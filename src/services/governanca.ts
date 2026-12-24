/**
 * Governança do ADM Master (PROMPT 14, seções 5 a 9 e 25): administradores, funções, permissões
 * individuais e simulador. Tudo exige o módulo `governanca`, que não é delegável: só o ADM Master
 * cria administradores e funções, concede e revoga. Ninguém altera as próprias permissões e
 * nenhuma função recebe módulo exclusivo do ADM Master. Toda mudança pede motivo e fica no
 * histórico (somente inserção) e no registro de operações. Isto não é segurança: na Fase 2 o
 * servidor repete cada verificação.
 */
import { repositorios } from '@/adapters';
import { clienteConsulta } from '@/lib/consulta';
import { MODULOS, NOME_ACAO } from '@/config/modulos';
import type { AcaoConta, AcaoGovernanca, Administrador, AlvoGovernanca, DataISO, FichaAdministrador, Funcao, HistoricoGovernanca, Id, ModuloChave, NovoAdministrador, Permissao, PermissaoIndividual, RegistroAdministrativo, SituacaoAssinatura } from '@/types';
import { ErroAcesso, ErroEditorial } from '@/types/erros';
import { AREAS_MODULOS, conflitosDoAdministrador, ehCritica, normalizarPermissoes, resolverPermissao, validarFuncao, validarPermissaoIndividual, type RascunhoFuncao } from '@/utils/permissoes';
import { simularPermissoes } from '@/utils/simuladorPermissoes';
import { exigir, registrarOperacao, type Operador } from './gestao';
import { operacaoDaPessoa } from '@/utils/operacoesAdministrativas';
import { criarAdministradorNoServidor, governancaNoServidor } from '@/adapters/supabase/governancaRemota';

const MOTIVO_MINIMO = 10;
const exigirMotivo = (motivo: string) => {
  if (motivo.trim().length < MOTIVO_MINIMO) throw new ErroEditorial('Explique o motivo.', [{ campo: 'motivo', texto: `Explique o motivo em pelo menos ${MOTIVO_MINIMO} caracteres.` }]);
};

async function registrar(op: Operador, acao: AcaoGovernanca, alvo: AlvoGovernanca, motivo: string, detalhe: string, operacao: { acao: string; tipo: RegistroAdministrativo['alvo']['tipo'] }) {
  await repositorios.governanca.registrarHistorico({ por: { id: op.autor.id, nome: op.autor.nome }, acao, alvo, motivo: motivo.trim(), detalhe });
  await registrarOperacao(op, 'governanca', operacao.acao, { tipo: operacao.tipo, id: alvo.id, rotulo: alvo.rotulo }, detalhe);
}

/* ---------- Módulos da plataforma (C08) ---------- */

/** Módulos inteiros desligados para a Administração 365. Só o ADM Master altera (PD-168). */
export async function listarModulosDesativados(op: Operador | null): Promise<ModuloChave[]> {
  exigir(op, 'governanca', 'visualizar');
  return repositorios.governanca.obterModulosDesativados();
}

export async function salvarModulosDesativados(op: Operador | null, desativados: ModuloChave[], motivo: string): Promise<void> {
  exigir(op, 'governanca', 'gerenciar');
  exigirMotivo(motivo);
  await repositorios.governanca.salvarModulosDesativados({ desativados, motivo: motivo.trim(), por: op.autor });
  await registrarOperacao(op, 'governanca', 'modulos_alterados', { tipo: 'configuracao', id: 'modulos', rotulo: 'Módulos da plataforma' }, desativados.length ? `Desativados: ${desativados.join(', ')}` : 'Todos os módulos ativos');
}

/* ---------- Administradores (seção 5) ---------- */

export type SituacaoFicha = 'ativo' | 'suspenso' | 'arquivado';
export const situacaoDaFicha = (f: FichaAdministrador): SituacaoFicha => (f.arquivado ? 'arquivado' : f.administrador.situacao === 'ativo' ? 'ativo' : 'suspenso');
export const ROTULO_SITUACAO_FICHA: Record<SituacaoFicha, string> = { ativo: 'Ativo', suspenso: 'Suspenso', arquivado: 'Arquivado' };
export const TOM_SITUACAO_FICHA: Record<SituacaoFicha, 'sucesso' | 'atencao' | 'neutro'> = { ativo: 'sucesso', suspenso: 'atencao', arquivado: 'neutro' };

export interface LinhaAdministrador {
  ficha: FichaAdministrador;
  situacao: SituacaoFicha;
  master: boolean;
  funcoes: Funcao[];
  ultimoAcesso: DataISO | null;
  permitidas: number;
  conflitos: number;
}

export interface FiltroAdministradores {
  busca?: string;
  situacao?: SituacaoFicha | null;
  funcaoId?: string | null;
  departamento?: string | null;
}

const ehMaster = (f: FichaAdministrador, usuariosMaster: Set<string>) => usuariosMaster.has(f.administrador.usuarioId);

async function carregar() {
  // Uma leitura por ciclo para todas as telas da governança: elas pedem a mesma base.
  return clienteConsulta.fetchQuery({
    queryKey: ['base', 'governanca'],
    queryFn: async () => {
      const [fichas, funcoes, ultimos, usuarios] = await Promise.all([repositorios.governanca.listarFichas(), repositorios.governanca.listarFuncoes(), repositorios.governanca.listarUltimosAcessos(), repositorios.administracao.listarAdministradores()]);
      const masters = new Set(usuarios.filter((u) => u.usuario.tipo === 'master').map((u) => u.usuario.id));
      const acessos = new Map<string, string | null>(Object.entries(ultimos));
      return { fichas, funcoes, masters, acessos };
    },
  });
}

function linhaDe(f: FichaAdministrador, funcoes: Funcao[], masters: Set<string>, acessos: Map<string, string | null>): LinhaAdministrador {
  const master = ehMaster(f, masters);
  const sim = master ? null : simularPermissoes(f.administrador, funcoes);
  return {
    ficha: f,
    situacao: situacaoDaFicha(f),
    master,
    funcoes: funcoes.filter((x) => f.administrador.funcaoIds.includes(x.id)),
    ultimoAcesso: acessos.get(f.administrador.usuarioId) ?? null,
    permitidas: sim ? sim.permitidas : Object.values(MODULOS).reduce((t, m) => t + m.acoes.length, 0),
    conflitos: sim ? sim.conflitos.length : 0,
  };
}

const normalizar = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

export async function listarAdministradores(op: Operador | null, f: FiltroAdministradores = {}): Promise<LinhaAdministrador[]> {
  exigir(op, 'governanca', 'visualizar');
  const { fichas, funcoes, masters, acessos } = await carregar();
  const busca = f.busca ? normalizar(f.busca) : '';
  return fichas
    .map((x) => linhaDe(x, funcoes, masters, acessos))
    .filter((l) => (f.situacao ? l.situacao === f.situacao : l.situacao !== 'arquivado'))
    .filter((l) => !f.funcaoId || l.ficha.administrador.funcaoIds.includes(f.funcaoId))
    .filter((l) => !f.departamento || l.ficha.departamento === f.departamento)
    .filter((l) => !busca || normalizar(`${l.ficha.nome} ${l.ficha.email} ${l.ficha.departamento}`).includes(busca))
    .sort((a, b) => Number(b.master) - Number(a.master) || a.ficha.nome.localeCompare(b.ficha.nome, 'pt-BR'));
}

export async function obterAdministrador(op: Operador | null, id: Id) {
  exigir(op, 'governanca', 'visualizar');
  const { fichas, funcoes, masters, acessos } = await carregar();
  const ficha = fichas.find((x) => x.administrador.id === id);
  if (!ficha) return null;
  const [historico, operacoes] = await Promise.all([repositorios.governanca.listarHistorico(), repositorios.administracao.listarOperacoes()]);
  const linha = linhaDe(ficha, funcoes, masters, acessos);
  return {
    ...linha,
    todasFuncoes: funcoes,
    simulacao: linha.master ? null : simularPermissoes(ficha.administrador, funcoes),
    conflitosDetalhe: linha.master ? [] : conflitosDoAdministrador(ficha.administrador, funcoes),
    historico: historico.filter((h) => h.alvo.tipo === 'administrador' && h.alvo.id === id),
    operacoesRecentes: operacoes.filter((o) => operacaoDaPessoa(o, ficha.administrador.usuarioId, ficha.email)).slice(0, 10),
    proprio: op?.autor.id === ficha.administrador.usuarioId,
  };
}

const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
const telefoneValido = (t: string) => /^\d{10,11}$/.test(t.replace(/\D/g, ''));

function validarDados(n: Pick<NovoAdministrador, 'nome' | 'email' | 'telefone' | 'departamento'>, fichas: FichaAdministrador[], usuariosEmails: string[], id?: Id) {
  const faltas: Array<{ campo: string; texto: string }> = [];
  if (n.nome.trim().length < 3) faltas.push({ campo: 'nome', texto: 'Informe o nome completo.' });
  if (!emailValido(n.email)) faltas.push({ campo: 'email', texto: 'Informe um e-mail válido.' });
  else if (fichas.some((f) => f.administrador.id !== id && f.email.toLowerCase() === n.email.trim().toLowerCase()) || (!id && usuariosEmails.includes(n.email.trim().toLowerCase())))
    faltas.push({ campo: 'email', texto: 'Este e-mail já está em uso por outra conta.' });
  if (n.telefone.trim() && !telefoneValido(n.telefone)) faltas.push({ campo: 'telefone', texto: 'Use DDD e número, com 10 ou 11 dígitos.' });
  if (n.departamento.trim().length < 2) faltas.push({ campo: 'departamento', texto: 'Informe o departamento.' });
  return faltas;
}

/** Cadastro demonstrativo: vira um convite. A pessoa não entra com senha na Fase 1. */
export async function criarAdministrador(op: Operador | null, n: NovoAdministrador, motivo: string, agora: Date = new Date()): Promise<FichaAdministrador & { senhaTemporaria?: string }> {
  exigir(op, 'governanca', 'criar');

  if (governancaNoServidor()) {
    const { ficha, senhaTemporaria } = await criarAdministradorNoServidor({
      nome: n.nome, email: n.email, telefone: n.telefone, departamento: n.departamento,
      funcaoIds: n.funcaoIds, motivo,
    });
    await registrar(op, 'administrador_criado', { tipo: 'administrador', id: ficha.administrador.id, rotulo: ficha.nome }, motivo, 'Administrador criado no servidor.', { acao: 'criar', tipo: 'administrador' });
    return { ...ficha, senhaTemporaria };
  }

  const { fichas, funcoes } = await carregar();
  const base = await repositorios.administracao.carregarBase();
  const faltas = validarDados(n, fichas, base.registros.map((r) => r.email.toLowerCase()));
  const invalidas = n.funcaoIds.filter((id) => !funcoes.some((f) => f.id === id && f.ativa));
  if (invalidas.length) faltas.push({ campo: 'funcoes', texto: 'Escolha apenas funções ativas.' });
  if (motivo.trim().length < MOTIVO_MINIMO) faltas.push({ campo: 'motivo', texto: `Explique o motivo em pelo menos ${MOTIVO_MINIMO} caracteres.` });
  if (faltas.length) throw new ErroEditorial('Revise os campos indicados.', faltas);
  const id = `adm-${crypto.randomUUID()}`;
  const ficha: FichaAdministrador = {
    administrador: { id, usuarioId: `usuario-${crypto.randomUUID()}`, situacao: 'ativo', funcaoIds: [...new Set(n.funcaoIds)], permissoesIndividuais: [] },
    nome: n.nome.trim(),
    email: n.email.trim().toLowerCase(),
    telefone: n.telefone.replace(/\D/g, ''),
    departamento: n.departamento.trim(),
    fotoUrl: null,
    criadoEm: agora.toISOString(),
    arquivado: false,
    convite: true,
  };
  await repositorios.governanca.salvarFicha(ficha);
  const nomesFuncoes = funcoes.filter((f) => ficha.administrador.funcaoIds.includes(f.id)).map((f) => f.nome);
  await registrar(op, 'administrador_criado', { tipo: 'administrador', id, rotulo: ficha.nome }, motivo, `Convite criado com ${nomesFuncoes.length ? nomesFuncoes.join(', ') : 'nenhuma função'}`, { acao: 'criar', tipo: 'administrador' });
  return ficha;
}

/** Alvo editável: existe, não é o próprio operador e não é conta ADM Master. */
async function alvoEditavel(op: Operador, id: Id) {
  const { fichas, funcoes, masters } = await carregar();
  const ficha = fichas.find((x) => x.administrador.id === id);
  if (!ficha) throw new ErroAcesso('dados_invalidos');
  if (ficha.administrador.usuarioId === op.autor.id) throw new ErroEditorial('Ninguém altera a própria conta administrativa por aqui.', [{ campo: 'geral', texto: 'Ninguém altera as próprias permissões.' }]);
  if (ehMaster(ficha, masters)) throw new ErroEditorial('A conta ADM Master não é alterada pela governança.', [{ campo: 'geral', texto: 'A conta ADM Master já tem acesso integral.' }]);
  return { ficha, funcoes, fichas };
}

export async function editarAdministrador(op: Operador | null, id: Id, dados: Pick<NovoAdministrador, 'nome' | 'email' | 'telefone' | 'departamento'>, motivo: string): Promise<FichaAdministrador> {
  exigir(op, 'governanca', 'editar');
  const { ficha, fichas } = await alvoEditavel(op, id);
  const faltas = validarDados(dados, fichas, [], id);
  if (motivo.trim().length < MOTIVO_MINIMO) faltas.push({ campo: 'motivo', texto: `Explique o motivo em pelo menos ${MOTIVO_MINIMO} caracteres.` });
  if (faltas.length) throw new ErroEditorial('Revise os campos indicados.', faltas);
  const novo: FichaAdministrador = { ...ficha, nome: dados.nome.trim(), email: dados.email.trim().toLowerCase(), telefone: dados.telefone.replace(/\D/g, ''), departamento: dados.departamento.trim() };
  const mudou = (['nome', 'email', 'telefone', 'departamento'] as const).filter((k) => novo[k] !== ficha[k]);
  if (!mudou.length) throw new ErroEditorial('Nada foi alterado.', [{ campo: 'nome', texto: 'Altere pelo menos um campo.' }]);
  await repositorios.governanca.salvarFicha(novo);
  await registrar(op, 'administrador_editado', { tipo: 'administrador', id, rotulo: novo.nome }, motivo, `Alterado: ${mudou.join(', ')}`, { acao: 'editar', tipo: 'administrador' });
  return novo;
}

export async function atribuirFuncoes(op: Operador | null, id: Id, funcaoIds: string[], motivo: string): Promise<FichaAdministrador> {
  exigir(op, 'governanca', 'gerenciar');
  exigirMotivo(motivo);
  const { ficha, funcoes } = await alvoEditavel(op, id);
  const ids = [...new Set(funcaoIds)];
  if (ids.some((x) => !funcoes.some((f) => f.id === x && f.ativa))) throw new ErroEditorial('Escolha apenas funções ativas.', [{ campo: 'funcoes', texto: 'Escolha apenas funções ativas.' }]);
  const nome = (x: string) => funcoes.find((f) => f.id === x)?.nome ?? x;
  const entram = ids.filter((x) => !ficha.administrador.funcaoIds.includes(x)).map(nome);
  const saem = ficha.administrador.funcaoIds.filter((x) => !ids.includes(x)).map(nome);
  if (!entram.length && !saem.length) throw new ErroEditorial('Nada foi alterado.', [{ campo: 'funcoes', texto: 'Mude pelo menos uma função.' }]);
  const novo = { ...ficha, administrador: { ...ficha.administrador, funcaoIds: ids } };
  await repositorios.governanca.salvarFicha(novo);
  await registrar(op, 'funcoes_atribuidas', { tipo: 'administrador', id, rotulo: ficha.nome }, motivo, [entram.length ? `Entram: ${entram.join(', ')}` : '', saem.length ? `Saem: ${saem.join(', ')}` : ''].filter(Boolean).join('. '), { acao: 'gerenciar', tipo: 'administrador' });
  return novo;
}

const rotuloPermissao = (p: Permissao) => `${MODULOS[p.modulo].nome}: ${NOME_ACAO[p.acao]}`;

/** Concede ou nega individualmente. Substitui a individual anterior do mesmo módulo e ação. */
export async function definirPermissaoIndividual(op: Operador | null, id: Id, p: PermissaoIndividual): Promise<FichaAdministrador> {
  exigir(op, 'governanca', 'gerenciar');
  const { fichas, masters } = await carregar();
  const atual = fichas.find((x) => x.administrador.id === id);
  if (!atual) throw new ErroAcesso('dados_invalidos');
  const problema = validarPermissaoIndividual(p, { usuarioId: atual.administrador.usuarioId, perfil: ehMaster(atual, masters) ? 'master' : 'administrador' }, op.autor.id);
  if (problema) throw new ErroEditorial(problema.texto, [{ campo: problema.problema === 'motivo' ? 'motivo' : 'permissao', texto: problema.texto }]);
  const { ficha } = await alvoEditavel(op, id);
  const resto = ficha.administrador.permissoesIndividuais.filter((x) => !(x.modulo === p.modulo && x.acao === p.acao));
  const novo = { ...ficha, administrador: { ...ficha.administrador, permissoesIndividuais: [...resto, { ...p, motivo: p.motivo.trim() }] } };
  await repositorios.governanca.salvarFicha(novo);
  await registrar(op, p.tipo === 'concessao' ? 'permissao_concedida' : 'permissao_negada', { tipo: 'administrador', id, rotulo: ficha.nome }, p.motivo, `${p.tipo === 'concessao' ? 'Concedido' : 'Negado'}: ${rotuloPermissao(p)}${ehCritica(p.modulo, p.acao) ? ' (operação crítica)' : ''}`, { acao: 'gerenciar', tipo: 'administrador' });
  return novo;
}

export async function revogarPermissaoIndividual(op: Operador | null, id: Id, alvo: { modulo: ModuloChave; acao: Permissao['acao'] }, motivo: string): Promise<FichaAdministrador> {
  exigir(op, 'governanca', 'gerenciar');
  exigirMotivo(motivo);
  const { ficha } = await alvoEditavel(op, id);
  const existente = ficha.administrador.permissoesIndividuais.find((x) => x.modulo === alvo.modulo && x.acao === alvo.acao);
  if (!existente) throw new ErroEditorial('Esta permissão individual não existe.', [{ campo: 'permissao', texto: 'Esta permissão individual não existe.' }]);
  const novo = { ...ficha, administrador: { ...ficha.administrador, permissoesIndividuais: ficha.administrador.permissoesIndividuais.filter((x) => x !== existente) } };
  await repositorios.governanca.salvarFicha(novo);
  await registrar(op, 'permissao_revogada', { tipo: 'administrador', id, rotulo: ficha.nome }, motivo, `Revogada a ${existente.tipo === 'concessao' ? 'concessão' : 'negação'}: ${rotuloPermissao(existente)}`, { acao: 'gerenciar', tipo: 'administrador' });
  return novo;
}

export type MudancaSituacao = 'suspender' | 'reativar' | 'arquivar' | 'restaurar';

/** Suspender e arquivar tiram o acesso na hora; arquivar também tira das listas. Nada é apagado. */
export async function mudarSituacao(op: Operador | null, id: Id, mudanca: MudancaSituacao, motivo: string): Promise<FichaAdministrador> {
  exigir(op, 'governanca', 'gerenciar');
  exigirMotivo(motivo);
  const { ficha } = await alvoEditavel(op, id);
  const situacao = situacaoDaFicha(ficha);
  const permitido: Record<MudancaSituacao, SituacaoFicha[]> = { suspender: ['ativo'], reativar: ['suspenso'], arquivar: ['suspenso'], restaurar: ['arquivado'] };
  if (!permitido[mudanca].includes(situacao))
    throw new ErroEditorial(mudanca === 'arquivar' ? 'Suspenda antes de arquivar.' : 'Esta mudança não vale para a situação atual.', [{ campo: 'geral', texto: 'Esta mudança não vale para a situação atual.' }]);
  const adm: Administrador = { ...ficha.administrador, situacao: mudanca === 'reativar' ? 'ativo' : 'suspenso' };
  const novo: FichaAdministrador = { ...ficha, administrador: adm, arquivado: mudanca === 'arquivar' ? true : mudanca === 'restaurar' ? false : ficha.arquivado };
  await repositorios.governanca.salvarFicha(novo);
  const acao: Record<MudancaSituacao, AcaoGovernanca> = { suspender: 'administrador_suspenso', reativar: 'administrador_reativado', arquivar: 'administrador_arquivado', restaurar: 'administrador_reativado' };
  const texto: Record<MudancaSituacao, string> = { suspender: 'Suspenso: sem acesso aos painéis', reativar: 'Reativado', arquivar: 'Arquivado: fora das listas e sem acesso', restaurar: 'Restaurado do arquivo, continua suspenso' };
  await registrar(op, acao[mudanca], { tipo: 'administrador', id, rotulo: ficha.nome }, motivo, texto[mudanca], { acao: 'gerenciar', tipo: 'administrador' });
  return novo;
}

/* ---------- Funções (seção 6) ---------- */

export interface LinhaFuncao {
  funcao: Funcao;
  administradores: FichaAdministrador[];
  modulos: number;
  criticas: number;
}

export async function listarFuncoes(op: Operador | null, incluirArquivadas = false): Promise<LinhaFuncao[]> {
  exigir(op, 'governanca', 'visualizar');
  const { fichas, funcoes } = await carregar();
  return funcoes
    .filter((f) => incluirArquivadas || f.ativa)
    .map((funcao) => ({
      funcao,
      administradores: fichas.filter((x) => !x.arquivado && x.administrador.funcaoIds.includes(funcao.id)),
      modulos: new Set(funcao.permissoes.map((p) => p.modulo)).size,
      criticas: funcao.permissoes.filter((p) => ehCritica(p.modulo, p.acao)).length,
    }))
    .sort((a, b) => Number(b.funcao.ativa) - Number(a.funcao.ativa) || a.funcao.nome.localeCompare(b.funcao.nome, 'pt-BR'));
}

export async function obterFuncao(op: Operador | null, id: Id) {
  exigir(op, 'governanca', 'visualizar');
  const { fichas, funcoes } = await carregar();
  const funcao = funcoes.find((f) => f.id === id);
  if (!funcao) return null;
  const historico = (await repositorios.governanca.listarHistorico()).filter((h) => h.alvo.tipo === 'funcao' && h.alvo.id === id);
  return { funcao, administradores: fichas.filter((x) => !x.arquivado && x.administrador.funcaoIds.includes(id)), historico, todas: funcoes };
}

function diferenca(antes: Permissao[], depois: Permissao[]) {
  const k = (p: Permissao) => `${p.modulo}:${p.acao}:${p.escopo}`;
  const a = new Set(antes.map(k));
  const d = new Set(depois.map(k));
  return { entram: depois.filter((p) => !a.has(k(p))), saem: antes.filter((p) => !d.has(k(p))) };
}

/** Cria ou edita. Módulos exclusivos do ADM Master nunca entram (sem elevação de privilégio). */
export async function salvarFuncao(op: Operador | null, r: RascunhoFuncao, motivo: string): Promise<Funcao> {
  exigir(op, 'governanca', r.id ? 'editar' : 'criar');
  const { funcoes } = await carregar();
  const atual = r.id ? funcoes.find((f) => f.id === r.id) : undefined;
  if (r.id && !atual) throw new ErroAcesso('dados_invalidos');
  const permissoes = normalizarPermissoes(r.permissoes);
  const faltas: Array<{ campo: string; texto: string }> = validarFuncao({ ...r, permissoes }, funcoes);
  if (motivo.trim().length < MOTIVO_MINIMO) faltas.push({ campo: 'motivo', texto: `Explique o motivo em pelo menos ${MOTIVO_MINIMO} caracteres.` });
  if (faltas.length) throw new ErroEditorial('Revise os campos indicados.', faltas);
  const funcao: Funcao = { id: atual?.id ?? `funcao-${crypto.randomUUID()}`, nome: r.nome.trim(), descricao: r.descricao.trim(), ativa: atual?.ativa ?? true, permissoes };
  const { entram, saem } = diferenca(atual?.permissoes ?? [], permissoes);
  if (atual && !entram.length && !saem.length && atual.nome === funcao.nome && atual.descricao === funcao.descricao) throw new ErroEditorial('Nada foi alterado.', [{ campo: 'nome', texto: 'Altere pelo menos um campo.' }]);
  await repositorios.governanca.salvarFuncao(funcao);
  const detalhe = atual
    ? [entram.length ? `Entram: ${entram.map(rotuloPermissao).join('; ')}` : '', saem.length ? `Saem: ${saem.map(rotuloPermissao).join('; ')}` : '', atual.nome !== funcao.nome ? `Nome: ${atual.nome} para ${funcao.nome}` : ''].filter(Boolean).join('. ') || 'Descrição alterada'
    : `${permissoes.length} permissões em ${new Set(permissoes.map((p) => p.modulo)).size} módulos`;
  await registrar(op, atual ? 'funcao_editada' : 'funcao_criada', { tipo: 'funcao', id: funcao.id, rotulo: funcao.nome }, motivo, detalhe, { acao: atual ? 'editar' : 'criar', tipo: 'configuracao' });
  return funcao;
}

export async function duplicarFuncao(op: Operador | null, id: Id, motivo: string): Promise<Funcao> {
  exigir(op, 'governanca', 'criar');
  exigirMotivo(motivo);
  const { funcoes } = await carregar();
  const origem = funcoes.find((f) => f.id === id);
  if (!origem) throw new ErroAcesso('dados_invalidos');
  let nome = `Cópia de ${origem.nome}`.slice(0, 60);
  for (let n = 2; funcoes.some((f) => f.nome.toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR')); n += 1) nome = `Cópia ${n} de ${origem.nome}`.slice(0, 60);
  const copia: Funcao = { id: `funcao-${crypto.randomUUID()}`, nome, descricao: origem.descricao, ativa: true, permissoes: normalizarPermissoes(origem.permissoes.filter((p) => MODULOS[p.modulo].delegavel)) };
  await repositorios.governanca.salvarFuncao(copia);
  await registrar(op, 'funcao_duplicada', { tipo: 'funcao', id: copia.id, rotulo: copia.nome }, motivo, `Duplicada de ${origem.nome}`, { acao: 'criar', tipo: 'configuracao' });
  return copia;
}

/** Arquivar tira o que a função concede de todos que a têm, na hora. Reativar devolve. */
export async function mudarSituacaoFuncao(op: Operador | null, id: Id, ativa: boolean, motivo: string): Promise<Funcao> {
  exigir(op, 'governanca', 'gerenciar');
  exigirMotivo(motivo);
  const { funcoes } = await carregar();
  const atual = funcoes.find((f) => f.id === id);
  if (!atual) throw new ErroAcesso('dados_invalidos');
  if (atual.ativa === ativa) throw new ErroEditorial('A função já está nesta situação.', [{ campo: 'geral', texto: 'A função já está nesta situação.' }]);
  const nova = { ...atual, ativa };
  await repositorios.governanca.salvarFuncao(nova);
  await registrar(op, ativa ? 'funcao_reativada' : 'funcao_arquivada', { tipo: 'funcao', id, rotulo: atual.nome }, motivo, ativa ? 'Reativada' : 'Arquivada: deixa de conceder permissões', { acao: 'gerenciar', tipo: 'configuracao' });
  return nova;
}

/* ---------- Matriz e simulador (seções 7 e 9) ---------- */

export async function obterMatriz(op: Operador | null) {
  exigir(op, 'governanca', 'visualizar');
  const { funcoes } = await carregar();
  const ativas = funcoes.filter((f) => f.ativa);
  return {
    funcoes: ativas,
    areas: AREAS_MODULOS.map((a) => ({
      ...a,
      modulos: a.modulos.map((m) => ({
        modulo: m,
        nome: MODULOS[m].nome,
        delegavel: MODULOS[m].delegavel,
        acoes: MODULOS[m].acoes.map((acao) => ({
          acao,
          nome: NOME_ACAO[acao],
          critica: ehCritica(m, acao),
          porFuncao: ativas.map((f) => f.permissoes.find((p) => p.modulo === m && p.acao === acao)?.escopo ?? null),
        })),
      })),
    })),
  };
}

export interface PedidoSimulacao {
  funcaoIds: string[];
  individuais: PermissaoIndividual[];
}

/** Não grava nada e não muda permissões reais. */
export async function simular(op: Operador | null, pedido: PedidoSimulacao) {
  exigir(op, 'governanca', 'visualizar');
  const { funcoes } = await carregar();
  const adm: Administrador = { id: 'simulacao', usuarioId: 'simulacao', situacao: 'ativo', funcaoIds: pedido.funcaoIds, permissoesIndividuais: pedido.individuais };
  return simularPermissoes(adm, funcoes);
}

/** Explicação de uma decisão para a tela (por que pode ou não pode). */
export async function explicar(op: Operador | null, administradorId: Id, modulo: ModuloChave, acao: Permissao['acao']) {
  exigir(op, 'governanca', 'visualizar');
  const { fichas, funcoes } = await carregar();
  const ficha = fichas.find((x) => x.administrador.id === administradorId);
  if (!ficha) return null;
  return resolverPermissao({ perfil: 'administrador', administrador: ficha.administrador, funcoes }, modulo, acao);
}

export async function listarHistoricoGovernanca(op: Operador | null): Promise<HistoricoGovernanca[]> {
  exigir(op, 'governanca', 'visualizar');
  return repositorios.governanca.listarHistorico();
}

/* ---------- Usuários da plataforma (C09) ---------- */

export type SituacaoConta = 'ativa' | 'suspensa';

export interface ContaPlataforma {
  tipo: 'assinante' | 'administrador' | 'master';
  id: Id;
  usuarioId: Id;
  nome: string;
  email: string;
  telefone: string;
  identificacao: string;
  /** Plano do assinante ou funções da equipe. */
  papel: string;
  situacao: SituacaoConta;
  ultimoAcesso: DataISO | null;
  /** Ficha correspondente: CRM do assinante ou ficha administrativa. */
  para: string;
  /** Onde se muda o plano liberado (assinante) ou a função (equipe). */
  acesso: { para: string; texto: string } | null;
  /** Contas que podem ser vistas numa sessão de suporte. */
  suporte: string | null;
  /** Suspender, liberar e excluir: nunca na conta Master nem na própria. */
  alteravel: boolean;
}

export interface FiltroContas {
  busca?: string;
  tipo?: ContaPlataforma['tipo'] | null;
  situacao?: SituacaoConta | null;
}

/** Conta liberada não quer dizer plano pago: a situação do plano aparece junto dele. */
const PLANO_FORA_DO_NORMAL: Record<Exclude<SituacaoAssinatura, 'ativa'>, string> = { pendente: 'aguardando pagamento', em_atraso: 'em atraso', cancelada: 'cancelado', expirada: 'vencido', suspensa: 'conteúdos suspensos' };

/** Visão global das contas, sem diário, humor ou dados de pagamento. Cada pessoa aparece uma vez. */
export async function listarContas(op: Operador | null, f: FiltroContas = {}): Promise<ContaPlataforma[]> {
  exigir(op, 'governanca', 'visualizar');
  const [base, linhas] = await Promise.all([repositorios.administracao.carregarBase(), listarAdministradores(op, {})]);
  const busca = f.busca ? normalizar(f.busca) : '';
  const equipe = new Set(linhas.map((l) => l.ficha.administrador.usuarioId));
  const contas: ContaPlataforma[] = [
    ...linhas.map((l) => ({
      tipo: l.master ? ('master' as const) : ('administrador' as const),
      id: l.ficha.administrador.id,
      usuarioId: l.ficha.administrador.usuarioId,
      nome: l.ficha.nome,
      email: l.ficha.email,
      telefone: l.ficha.telefone,
      identificacao: l.ficha.departamento,
      papel: l.master ? 'Acesso total' : l.funcoes.map((x) => x.nome).join(', ') || 'Sem função',
      situacao: l.situacao === 'ativo' ? ('ativa' as const) : ('suspensa' as const),
      ultimoAcesso: l.ultimoAcesso,
      para: `/master/administradores/${l.ficha.administrador.id}`,
      acesso: l.master ? null : { para: `/master/administradores/${l.ficha.administrador.id}`, texto: 'Mudar função' },
      suporte: l.master ? null : `/master/suporte?administrador=${l.ficha.administrador.id}`,
      alteravel: !l.master && l.ficha.administrador.usuarioId !== op.autor.id,
    })),
    // Quem é da equipe também pode ter cadastro no aplicativo: vale a linha da equipe.
    ...base.registros
      .filter((r) => !equipe.has(r.assinante.usuarioId))
      .map((r) => ({
        tipo: 'assinante' as const,
        id: r.assinante.id,
        usuarioId: r.assinante.usuarioId,
        nome: r.assinante.nome,
        email: r.email,
        telefone: r.telefone,
        identificacao: r.assinante.numeroPublico,
        papel: r.plano ? `${r.plano.nome}${r.assinatura && r.assinatura.situacao !== 'ativa' ? ` (${PLANO_FORA_DO_NORMAL[r.assinatura.situacao]})` : ''}` : 'Sem plano',
        situacao: r.situacaoConta === 'ativo' ? ('ativa' as const) : ('suspensa' as const),
        ultimoAcesso: r.ultimoAcessoEm,
        para: `/admin/assinantes/${r.assinante.id}`,
        acesso: { para: `/admin/acessos/${r.assinante.id}`, texto: 'Mudar plano ou prazo' },
        suporte: `/master/suporte?assinante=${r.assinante.id}`,
        alteravel: r.assinante.usuarioId !== op.autor.id,
      })),
  ];
  return contas.filter((c) => (!f.tipo || c.tipo === f.tipo) && (!f.situacao || c.situacao === f.situacao) && (!busca || normalizar(`${c.nome} ${c.email} ${c.identificacao}`).includes(busca)));
}

/**
 * Suspende, libera ou exclui a conta inteira. Excluir não tem volta: apaga os dados pessoais e
 * mantém só pagamentos e auditoria. O servidor repete todas as verificações.
 */
export async function mudarConta(op: Operador | null, conta: Pick<ContaPlataforma, 'usuarioId'>, acao: AcaoConta, motivo: string, confirmacao = ''): Promise<void> {
  exigir(op, 'governanca', 'gerenciar');
  exigirMotivo(motivo);
  const atual = (await listarContas(op)).find((c) => c.usuarioId === conta.usuarioId);
  if (!atual) throw new ErroEditorial('Esta conta não existe mais.');
  if (!atual.alteravel) throw new ErroEditorial('Esta conta não é alterada por aqui.');
  if (acao === 'excluir' && confirmacao.trim().toLowerCase() !== atual.email.trim().toLowerCase())
    throw new ErroEditorial('Digite o e-mail da conta exatamente como aparece na tela.', [{ campo: 'confirmacao', texto: 'O e-mail não confere.' }]);
  await repositorios.governanca.mudarConta({ usuarioId: atual.usuarioId, acao, motivo: motivo.trim(), confirmacao: confirmacao.trim() });
  clienteConsulta.removeQueries({ queryKey: ['base'] });
  // Na exclusão o registro não leva o nome: os dados pessoais acabaram de ser apagados.
  const rotulo = acao === 'excluir' ? 'Conta excluída' : atual.nome;
  const texto = { suspender: 'Conta suspensa: sem acesso ao aplicativo e aos painéis', liberar: 'Conta liberada', excluir: 'Conta excluída: dados pessoais apagados' }[acao];
  await registrarOperacao(op, 'governanca', `conta_${acao}`, { tipo: atual.tipo === 'assinante' ? 'assinante' : 'administrador', id: atual.id, rotulo }, texto);
}

/** Corrige nome e telefone de uma conta. O e-mail de entrada só a própria pessoa troca, com a senha dela. */
export async function editarConta(op: Operador | null, conta: Pick<ContaPlataforma, 'usuarioId'>, dados: { nome: string; telefone: string }): Promise<void> {
  exigir(op, 'governanca', 'gerenciar');
  const atual = (await listarContas(op)).find((c) => c.usuarioId === conta.usuarioId);
  if (!atual) throw new ErroEditorial('Esta conta não existe mais.');
  if (!atual.alteravel) throw new ErroEditorial('Esta conta não é alterada por aqui.');
  const nome = dados.nome.trim().replace(/\s+/g, ' ');
  const telefone = dados.telefone.replace(/\D/g, '');
  if (nome.length < 3) throw new ErroEditorial('Informe o nome completo.');
  if (telefone && !telefoneValido(telefone)) throw new ErroEditorial('Use DDD e número, com 10 ou 11 dígitos.');
  if (atual.tipo === 'administrador') {
    await editarAdministrador(op, atual.id, { nome, telefone, email: atual.email, departamento: atual.identificacao }, 'Dados corrigidos na tela Usuários');
  } else {
    await repositorios.assinantes.atualizarDados(atual.usuarioId, { nome, telefone, email: atual.email });
    await registrarOperacao(op, 'governanca', 'conta_editada', { tipo: 'assinante', id: atual.id, rotulo: nome }, 'Nome ou telefone corrigido');
  }
  clienteConsulta.removeQueries({ queryKey: ['base'] });
}
