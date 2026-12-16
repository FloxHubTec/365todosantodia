/**
 * Escritas administrativas em tabelas de conta, planos, assinaturas, pagamentos,
 * notificações e fila. Hoje essas tabelas só dão leitura ao navegador: a operação
 * legítima passa pelo servidor, que confere a permissão e usa a chave de serviço.
 */
import { clienteServidor } from './clienteServidor';
import { ErroApi } from './erros';

type Dados = Record<string, unknown>;

const txt = (v: unknown): string => (typeof v === 'string' ? v : '');
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const objetos = (v: unknown): Dados[] => (Array.isArray(v) ? v.filter((x): x is Dados => !!x && typeof x === 'object' && !Array.isArray(x)) : []);

function conferir(error: unknown): void {
  if (error) throw new ErroApi('INTERNO', 'Não foi possível concluir a operação agora.', { causa: error });
}

export interface OperacaoConta {
  modulo: string;
  acoes: string[];
}

/** Operações aceitas e a permissão que cada uma exige, igual ao serviço da SPA. */
export const OPERACOES_CONTA: Record<string, OperacaoConta> = {
  perfil_dados: { modulo: 'assinantes', acoes: ['editar'] },
  perfil_foto: { modulo: 'assinantes', acoes: ['editar'] },
  plano_salvar: { modulo: 'planos', acoes: ['editar'] },
  planos_item: { modulo: 'planos', acoes: ['gerenciar'] },
  assinatura_cancelar: { modulo: 'assinaturas', acoes: ['visualizar'] },
  assinatura_renovacao: { modulo: 'assinaturas', acoes: ['visualizar'] },
  pagamento_atualizar: { modulo: 'transacoes', acoes: ['gerenciar'] },
  pagamento_reembolso: { modulo: 'reembolsos', acoes: ['criar'] },
  notificacao_registrar: { modulo: 'notificacoes', acoes: ['criar'] },
  fila_salvar: { modulo: 'automacoes', acoes: ['gerenciar'] },
};

async function assinaturaAtual(assinanteId: string): Promise<Dados | null> {
  const { data, error } = await clienteServidor().from('assinaturas').select('*').eq('assinante_id', assinanteId).order('criado_em', { ascending: false }).limit(1).maybeSingle();
  conferir(error);
  return (data as Dados | null) ?? null;
}

export async function executarOperacaoConta(operacao: string, dados: Dados): Promise<unknown> {
  const cliente = clienteServidor();
  switch (operacao) {
    case 'perfil_dados': {
      const usuarioId = txt(dados.usuarioId);
      if (!usuarioId) throw new ErroApi('DADOS_INVALIDOS', 'Informe a conta.');
      const { error } = await cliente.from('usuarios').update({ email: txt(dados.email), telefone: txt(dados.telefone) || null }).eq('id', usuarioId);
      conferir(error);
      const { error: erroNome } = await cliente.from('assinantes').update({ nome: txt(dados.nome) }).eq('usuario_id', usuarioId);
      conferir(erroNome);
      return null;
    }
    case 'perfil_foto': {
      const { error } = await cliente.from('assinantes').update({ foto_url: txt(dados.fotoUrl) || null }).eq('id', txt(dados.assinanteId));
      conferir(error);
      return null;
    }
    case 'plano_salvar': {
      const p = (dados.plano ?? {}) as Dados;
      const { error } = await cliente.from('planos').upsert({
        id: txt(p.id),
        nome: txt(p.nome),
        descricao: txt(p.descricao),
        meses: num(p.meses) ?? 1,
        preco_centavos: num(p.precoCentavos) ?? 0,
        beneficios: p.beneficios ?? [],
        ativo: p.ativo !== false,
        versao: num(p.versao) ?? 1,
        cobranca: txt(p.cobranca),
        metodos: p.metodos ?? [],
        parcelas_maximas: num(p.parcelasMaximas),
        renovacao: p.renovacao ?? null,
      });
      conferir(error);
      return null;
    }
    case 'planos_item': {
      const item = (dados.item ?? {}) as Dados;
      const tipo = txt(item.tipo);
      if (tipo !== 'conteudo' && tipo !== 'jornada') throw new ErroApi('DADOS_INVALIDOS', 'Tipo de item inválido.');
      const tabela = tipo === 'conteudo' ? 'conteudo_planos' : 'jornada_planos';
      const coluna = tipo === 'conteudo' ? 'conteudo_id' : 'jornada_id';
      const id = txt(item.id);
      const { error } = await cliente.from(tabela).delete().eq(coluna, id);
      conferir(error);
      const planoIds = Array.isArray(dados.planoIds) ? dados.planoIds.filter((x): x is string => typeof x === 'string') : [];
      if (planoIds.length) {
        const { error: erroInsercao } = await cliente.from(tabela).insert(planoIds.map((planoId) => ({ [coluna]: id, plano_id: planoId })));
        conferir(erroInsercao);
      }
      return null;
    }
    case 'assinatura_cancelar': {
      const atual = await assinaturaAtual(txt(dados.assinanteId));
      if (!atual) throw new ErroApi('NAO_ENCONTRADO', 'Assinatura não encontrada.');
      const { error } = await cliente.from('assinaturas').update({ situacao: 'cancelada', cancelada_em: new Date().toISOString() }).eq('id', String(atual.id));
      conferir(error);
      const { error: erroHistorico } = await cliente.from('historico_assinaturas').insert({ assinante_id: txt(dados.assinanteId), tipo: 'cancelamento', motivo: txt(dados.motivo) });
      conferir(erroHistorico);
      return null;
    }
    case 'assinatura_renovacao': {
      const atual = await assinaturaAtual(txt(dados.assinanteId));
      if (!atual) throw new ErroApi('NAO_ENCONTRADO', 'Assinatura não encontrada.');
      const { error } = await cliente.from('assinaturas').update({ recorrente: dados.ligada === true }).eq('id', String(atual.id));
      conferir(error);
      return null;
    }
    case 'pagamento_atualizar': {
      const mudanca = (dados.mudanca ?? {}) as Dados;
      const { error } = await cliente.from('pagamentos').update({ situacao: mudanca.situacao, reembolso: mudanca.reembolso }).eq('id', txt(dados.id));
      conferir(error);
      return null;
    }
    case 'pagamento_reembolso': {
      const { error } = await cliente.from('pagamentos').update({ reembolso: dados.reembolso }).eq('id', txt(dados.id));
      conferir(error);
      return null;
    }
    case 'notificacao_registrar': {
      const n = (dados.notificacao ?? {}) as Dados;
      const { error } = await cliente.from('notificacoes').upsert({
        id: txt(n.id),
        usuario_id: txt(n.usuarioId),
        titulo: txt(n.titulo),
        texto: txt(n.corpo),
        destino: txt(n.destino) || null,
        criada_em: txt(n.criadaEm) || new Date().toISOString(),
        lida_em: n.lidaEm ?? null,
      }, { onConflict: 'id' });
      conferir(error);
      return null;
    }
    case 'fila_salvar': {
      const itens = objetos(dados.itens);
      if (itens.length) {
        const { error } = await cliente.from('execucoes_automacao').upsert(itens, { onConflict: 'id' });
        conferir(error);
      }
      return null;
    }
    default:
      throw new ErroApi('DADOS_INVALIDOS', 'Operação desconhecida.');
  }
}
