/**
 * Chamados de suporte gravados no servidor (PD-186).
 *
 * O navegador nunca escreve em `dados_administrativos` como assinante: envia a
 * intenção e o servidor confere quem é, aplica as regras do fluxo e grava com
 * service_role. A regra de fluxo é a mesma de `src/utils/suporte.ts`; a cópia
 * existe porque o servidor Next não importa o código da SPA.
 */
import { exigirPermissaoNoServidor } from './autorizacaoAdministrativa';
import { clienteServidor } from './clienteServidor';
import type { ContaAutenticada } from './conta';
import { ErroApi } from './erros';

type Dados = Record<string, unknown>;

const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

export type PapelAutor = 'assinante' | 'equipe_365' | 'floxhub';
export interface AutorChamado {
  papel: PapelAutor;
  id: string;
  nome: string;
}

const STATUS = ['aberto', 'em_atendimento', 'aguardando_informacoes', 'encaminhado_floxhub', 'em_analise_tecnica', 'resolvido', 'encerrado', 'reaberto'] as const;

/** Espelho de TRANSICOES em src/utils/suporte.ts. Nada volta a "aberto". */
const TRANSICOES: Record<string, string[]> = {
  aberto: ['em_atendimento', 'aguardando_informacoes', 'resolvido', 'encerrado'],
  em_atendimento: ['aguardando_informacoes', 'resolvido', 'encerrado'],
  aguardando_informacoes: ['em_atendimento', 'resolvido', 'encerrado'],
  encaminhado_floxhub: ['em_analise_tecnica', 'em_atendimento', 'resolvido'],
  em_analise_tecnica: ['em_atendimento', 'aguardando_informacoes', 'resolvido'],
  resolvido: ['encerrado', 'reaberto'],
  encerrado: ['reaberto'],
  reaberto: ['em_atendimento', 'aguardando_informacoes', 'resolvido', 'encerrado'],
};

const SO_FLOXHUB = ['em_analise_tecnica'];

function transicaoPermitida(de: string, para: string, ehFloxhub: boolean): boolean {
  if (!(TRANSICOES[de] ?? []).includes(para)) return false;
  return ehFloxhub || !SO_FLOXHUB.includes(para);
}

function interacao(autor: AutorChamado, em: string, extra: Dados): Dados {
  return { id: crypto.randomUUID(), em, tipo: 'mensagem', autor, texto: null, publica: true, ...extra };
}

/**
 * Aplica uma mudança ao chamado. Pura e exportada para teste.
 * Só o servidor a usa para gravar: o que o navegador manda é a intenção, nunca o chamado final.
 */
export function aplicarMudancaChamado(chamado: Dados, mudanca: Dados, autor: AutorChamado, em: string): Dados {
  const statusAtual = String(chamado.status);
  const ehEquipe = autor.papel !== 'assinante';
  const ehFloxhub = autor.papel === 'floxhub';
  const historico = Array.isArray(chamado.historico) ? (chamado.historico as Dados[]) : [];
  const mudarStatus = (para: string, textoMudanca: string | null, publica = true): Dados => ({
    ...chamado,
    status: para,
    resolvidoEm: para === 'resolvido' ? em : para === 'reaberto' ? null : (chamado.resolvidoEm ?? null),
    encerradoEm: para === 'encerrado' ? em : para === 'reaberto' ? null : (chamado.encerradoEm ?? null),
    historico: [...historico, interacao(autor, em, { tipo: 'status', statusDe: statusAtual, statusPara: para, texto: textoMudanca, publica })],
  });

  switch (String(mudanca.tipo)) {
    case 'mensagem': {
      const mensagem = texto(mudanca.texto);
      if (!mensagem) throw new ErroApi('DADOS_INVALIDOS', 'Escreva a mensagem.');
      const comMensagem = { ...chamado, historico: [...historico, interacao(autor, em, { tipo: 'mensagem', texto: mensagem })] };
      // A resposta do assinante devolve o pedido para a fila de atendimento.
      if (!ehEquipe && statusAtual === 'aguardando_informacoes') {
        return {
          ...mudarStatus('em_atendimento', null),
          historico: [...(comMensagem.historico as Dados[]), interacao(autor, em, { tipo: 'status', statusDe: statusAtual, statusPara: 'em_atendimento' })],
        };
      }
      return comMensagem;
    }
    case 'nota_interna': {
      const nota = texto(mudanca.texto);
      if (!ehEquipe || !nota) throw new ErroApi('SEM_PERMISSAO', 'Esta ação não está liberada para o seu perfil.');
      return { ...chamado, historico: [...historico, interacao(autor, em, { tipo: 'nota_interna', texto: nota, publica: false })] };
    }
    case 'status': {
      const para = String(mudanca.para);
      if (!STATUS.includes(para as (typeof STATUS)[number])) throw new ErroApi('DADOS_INVALIDOS', 'Situação desconhecida.');
      if (!ehEquipe) {
        if (para !== 'reaberto' || !['resolvido', 'encerrado'].includes(statusAtual)) {
          throw new ErroApi('SEM_PERMISSAO', 'Você só pode reabrir um pedido já resolvido ou encerrado.');
        }
        return mudarStatus('reaberto', texto(mudanca.texto));
      }
      if (!transicaoPermitida(statusAtual, para, ehFloxhub)) throw new ErroApi('DADOS_INVALIDOS', 'Esta mudança de situação não é permitida.');
      return mudarStatus(para, texto(mudanca.texto));
    }
    case 'atribuicao': {
      if (!ehEquipe) throw new ErroApi('SEM_PERMISSAO', 'Esta ação não está liberada para o seu perfil.');
      const responsavel = mudanca.responsavel && typeof mudanca.responsavel === 'object' ? (mudanca.responsavel as Dados) : null;
      const nome = responsavel ? texto(responsavel.nome) : null;
      return {
        ...chamado,
        responsavel,
        historico: [...historico, interacao(autor, em, { tipo: 'atribuicao', texto: nome ? `Responsável: ${nome}` : 'Sem responsável', publica: false })],
      };
    }
    case 'encaminhamento': {
      const motivo = texto(mudanca.texto);
      const ativo = chamado.nivel === 'primeiro_nivel' && !['resolvido', 'encerrado'].includes(statusAtual);
      if (!ehEquipe || !ativo || !motivo || motivo.length < 10) throw new ErroApi('DADOS_INVALIDOS', 'Explique o encaminhamento em pelo menos 10 caracteres.');
      return {
        ...chamado,
        status: 'encaminhado_floxhub',
        nivel: 'floxhub',
        historico: [...historico, interacao(autor, em, { tipo: 'encaminhamento', texto: motivo, statusDe: statusAtual, statusPara: 'encaminhado_floxhub', publica: false })],
      };
    }
    case 'prioridade': {
      const prioridade = texto(mudanca.prioridade);
      if (!ehEquipe || !prioridade) throw new ErroApi('SEM_PERMISSAO', 'Esta ação não está liberada para o seu perfil.');
      return { ...chamado, prioridade, historico: [...historico, interacao(autor, em, { tipo: 'nota_interna', texto: `Prioridade alterada para ${prioridade}`, publica: false })] };
    }
    case 'registro_tecnico': {
      const registro = texto(mudanca.texto);
      const categoria = texto(mudanca.categoria) ?? 'analise';
      if (!ehFloxhub || !registro || registro.length < 5) throw new ErroApi('SEM_PERMISSAO', 'Só o ADM Master registra análise técnica.');
      const nomes: Record<string, string> = { classificacao: 'Classificação', analise: 'Análise', evento: 'Evento técnico relacionado', correcao: 'Correção' };
      return { ...chamado, historico: [...historico, interacao(autor, em, { tipo: 'registro_tecnico', texto: `${nomes[categoria] ?? 'Análise'}: ${registro}`, publica: false })] };
    }
    case 'modulo': {
      if (!ehEquipe) throw new ErroApi('SEM_PERMISSAO', 'Esta ação não está liberada para o seu perfil.');
      const modulo = texto(mudanca.modulo);
      if (modulo && !/^[a-z_]{2,40}$/.test(modulo)) throw new ErroApi('DADOS_INVALIDOS', 'Módulo afetado inválido.');
      return {
        ...chamado,
        moduloAfetado: modulo,
        historico: [...historico, interacao(autor, em, { tipo: 'nota_interna', texto: modulo ? `Módulo afetado: ${modulo}` : 'Módulo afetado removido', publica: false })],
      };
    }
    default:
      throw new ErroApi('DADOS_INVALIDOS', 'Mudança desconhecida.');
  }
}

async function assinanteDaConta(conta: ContaAutenticada): Promise<string | null> {
  const { data, error } = await clienteServidor().from('assinantes').select('id').eq('usuario_id', conta.usuario.id).maybeSingle();
  if (error) throw new ErroApi('INTERNO', 'Não foi possível confirmar sua conta agora.', { causa: error });
  return data ? String(data.id) : null;
}

async function lerChamado(id: string): Promise<Dados | null> {
  const { data, error } = await clienteServidor()
    .from('dados_administrativos')
    .select('dados')
    .eq('modulo', 'suporte')
    .eq('colecao', 'chamados')
    .eq('registro_id', id)
    .maybeSingle();
  if (error) throw new ErroApi('INTERNO', 'Não foi possível abrir o chamado agora.', { causa: error });
  return data ? (data.dados as Dados) : null;
}

async function gravar(chamado: Dados): Promise<void> {
  const { error } = await clienteServidor().from('dados_administrativos').upsert(
    { modulo: 'suporte', colecao: 'chamados', registro_id: String(chamado.id), dados: chamado },
    { onConflict: 'modulo,colecao,registro_id' },
  );
  if (error) throw new ErroApi('INTERNO', 'Não foi possível salvar o chamado agora.', { causa: error });
}

async function todosOsChamados(): Promise<Dados[]> {
  const { data, error } = await clienteServidor().from('dados_administrativos').select('dados').eq('modulo', 'suporte').eq('colecao', 'chamados');
  if (error) throw new ErroApi('INTERNO', 'Não foi possível consultar os chamados agora.', { causa: error });
  return (data ?? []).map((l) => l.dados as Dados);
}

/** Abre um chamado. O assinante só abre para si; a equipe precisa de suporte:criar. */
export async function abrirChamado(conta: ContaAutenticada, pedido: Dados): Promise<Dados> {
  let assinanteId = texto(pedido.assinanteId);
  let autor: AutorChamado;
  const ehAssinante = conta.tipo === 'assinante';
  if (ehAssinante) {
    assinanteId = await assinanteDaConta(conta);
    if (!assinanteId) throw new ErroApi('SEM_PERMISSAO', 'Sua conta não tem cadastro de assinante.');
    autor = { papel: 'assinante', id: conta.usuario.id, nome: conta.nome };
  } else {
    await exigirPermissaoNoServidor(conta, 'suporte', 'criar');
    if (!assinanteId) throw new ErroApi('DADOS_INVALIDOS', 'Informe a pessoa atendida.');
    autor = { papel: conta.tipo === 'master' ? 'floxhub' : 'equipe_365', id: conta.usuario.id, nome: conta.nome };
  }

  const assunto = texto(pedido.assunto);
  const descricao = texto(pedido.descricao);
  if (!assunto || assunto.length < 3 || assunto.length > 120) throw new ErroApi('DADOS_INVALIDOS', 'O assunto precisa ter de 3 a 120 caracteres.');
  if (!descricao || descricao.length < 10 || descricao.length > 2000) throw new ErroApi('DADOS_INVALIDOS', 'A descrição precisa ter de 10 a 2000 caracteres.');

  const todos = await todosOsChamados();
  const ultimo = Math.max(100, ...todos.map((c) => Number(String(c.numero ?? '').replace(/\D/g, '')) || 0));
  const agora = new Date().toISOString();
  const chamado: Dados = {
    id: crypto.randomUUID(),
    numero: `CH-${String(ultimo + 1).padStart(6, '0')}`,
    assinanteId,
    assunto,
    descricao,
    categoria: texto(pedido.categoria) ?? 'outros',
    canal: ehAssinante ? 'aplicativo' : (texto(pedido.canal) ?? 'equipe'),
    prioridade: texto(pedido.prioridade) ?? 'normal',
    status: 'aberto',
    nivel: 'primeiro_nivel',
    responsavel: null,
    abertoEm: agora,
    atualizadoEm: agora,
    resolvidoEm: null,
    encerradoEm: null,
    historico: [{ id: crypto.randomUUID(), em: agora, tipo: 'abertura', autor, texto: descricao, statusPara: 'aberto', publica: true }],
    contextoTecnico: pedido.contextoTecnico ?? null,
    moduloAfetado: texto(pedido.moduloAfetado) ?? null,
    abertoPor: ehAssinante ? null : { id: conta.usuario.id, nome: conta.nome },
  };
  await gravar(chamado);
  return chamado;
}

/** Aplica uma mudança no chamado. O assinante só mexe no próprio pedido. */
export async function atualizarChamado(conta: ContaAutenticada, id: string, mudanca: Dados): Promise<Dados> {
  const chamado = await lerChamado(id);
  if (!chamado) throw new ErroApi('NAO_ENCONTRADO', 'Chamado não encontrado.');

  let autor: AutorChamado;
  if (conta.tipo === 'assinante') {
    const meu = await assinanteDaConta(conta);
    if (!meu || String(chamado.assinanteId) !== meu) throw new ErroApi('SEM_PERMISSAO', 'Este chamado não é da sua conta.');
    const tipo = String(mudanca.tipo);
    if (!(tipo === 'mensagem' || (tipo === 'status' && String(mudanca.para) === 'reaberto'))) {
      throw new ErroApi('SEM_PERMISSAO', 'Esta ação não está liberada para o seu perfil.');
    }
    autor = { papel: 'assinante', id: conta.usuario.id, nome: conta.nome };
  } else {
    const tipo = String(mudanca.tipo);
    await exigirPermissaoNoServidor(conta, 'suporte', tipo === 'encaminhamento' ? 'encaminhar' : 'editar');
    if (tipo === 'registro_tecnico' && conta.tipo !== 'master') throw new ErroApi('SEM_PERMISSAO', 'Só o ADM Master registra análise técnica.');
    autor = { papel: conta.tipo === 'master' ? 'floxhub' : 'equipe_365', id: conta.usuario.id, nome: conta.nome };
  }

  const em = new Date().toISOString();
  const novo = { ...aplicarMudancaChamado(chamado, mudanca, autor, em), atualizadoEm: em };
  await gravar(novo);
  return novo;
}
