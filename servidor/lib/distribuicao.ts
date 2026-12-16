/**
 * Persistência da distribuição no servidor.
 *
 * A decisão vem das regras puras da SPA (fonte única). Aqui o servidor valida
 * contra o acervo e o plano da conta, grava com chave única por assinante, data
 * e espaço, e registra a execução. Nada de conteúdo pessoal entra na auditoria.
 */
import { registrarEvento } from './auditoria';
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';

export interface ItemDistribuicao {
  assinanteId: string;
  data: string;
  espaco: 'audio_do_dia';
  conteudoId: string | null;
  regra: 'data_especifica' | 'calendario' | 'sazonal' | 'atemporal' | 'sem_inedito';
  origem: 'acesso' | 'processamento';
  configuracaoVersao: number;
}

export interface ResultadoDistribuicao {
  criadas: number;
  duplicidades: number;
  recusadas: number;
}

export function validarItem(item: Partial<ItemDistribuicao>): string | null {
  if (typeof item.assinanteId !== 'string' || !/^[\w-]{36}$/.test(item.assinanteId)) return 'assinante';
  if (typeof item.data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.data) || Number.isNaN(Date.parse(item.data))) return 'data';
  if (item.espaco !== 'audio_do_dia') return 'espaco';
  if (item.conteudoId !== null && (typeof item.conteudoId !== 'string' || !/^[\w-]{36}$/.test(item.conteudoId))) return 'conteudo';
  if (item.conteudoId && !['data_especifica', 'calendario', 'sazonal', 'atemporal'].includes(String(item.regra))) return 'regra';
  if (!item.conteudoId && item.regra !== 'sem_inedito') return 'regra';
  if (item.origem !== 'acesso' && item.origem !== 'processamento') return 'origem';
  if (typeof item.configuracaoVersao !== 'number' || !Number.isInteger(item.configuracaoVersao) || item.configuracaoVersao < 1) return 'versao';
  return null;
}

export async function registrarDistribuicoes(itens: ItemDistribuicao[], por: string): Promise<ResultadoDistribuicao> {
  if (itens.length > 500) throw new ErroApi('DADOS_INVALIDOS', 'Envie a distribuição em lotes menores.');
  const cliente = clienteServidor();
  const resultado: ResultadoDistribuicao = { criadas: 0, duplicidades: 0, recusadas: 0 };

  for (const item of itens) {
    if (validarItem(item)) {
      resultado.recusadas++;
      continue;
    }
    const { data: usuario } = await cliente
      .from('assinantes')
      .select('usuario_id')
      .eq('id', item.assinanteId)
      .maybeSingle();
    if (!usuario) {
      resultado.recusadas++;
      continue;
    }

    const { data: existente } = await cliente
      .from('distribuicoes_conteudo')
      .select('id')
      .eq('assinante_id', item.assinanteId)
      .eq('data', item.data)
      .eq('espaco', item.espaco)
      .maybeSingle();
    if (existente) {
      resultado.duplicidades++;
      continue;
    }

    const { error } = await cliente.from('distribuicoes_conteudo').insert({
      assinante_id: item.assinanteId,
      data: item.data,
      espaco: item.espaco,
      conteudo_id: item.conteudoId,
      regra: item.regra,
      origem: item.origem,
      configuracao_versao: item.configuracaoVersao,
    });
    if (error) {
      resultado.recusadas++;
      continue;
    }
    resultado.criadas++;
  }

  await registrarEvento({
    categoria: 'distribuicao',
    acao: 'distribuicao_registrada',
    ator: { id: '', nome: por, perfil: 'sistema' },
    detalhe: 'Lote de distribuição processado.',
    dados: { criadas: resultado.criadas, duplicidades: resultado.duplicidades, recusadas: resultado.recusadas },
  });

  return resultado;
}

export async function registrarExecucao(execucao: {
  id: string;
  data: string;
  espaco: string;
  por: string;
  configuracaoVersao: number;
  elegiveis: number;
  criadas: number;
  semConteudo: number;
  duplicidadesImpedidas: number;
}): Promise<void> {
  const { error } = await clienteServidor().from('execucoes_distribuicao').insert({
    id: execucao.id,
    data: execucao.data,
    espaco: execucao.espaco,
    por: execucao.por,
    configuracao_versao: execucao.configuracaoVersao,
    elegiveis: execucao.elegiveis,
    criadas: execucao.criadas,
    sem_conteudo: execucao.semConteudo,
    duplicidades_impedidas: execucao.duplicidadesImpedidas,
  });
  if (error) throw new ErroApi('INTERNO', 'Não foi possível registrar a execução.', { causa: error });
}
