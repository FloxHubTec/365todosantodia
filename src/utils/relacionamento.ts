/**
 * Regras puras das automações (PROMPT 11, seções 12 a 21; RN-16). Detectam eventos na base,
 * planejam a fila com idempotência e decidem cada item: preferências, canal, horário, limite
 * diário, variáveis e tentativas. Nada aqui envia mensagem: a Fase 1 só simula.
 */
import { origemAplicativo } from '@/config/ambiente';
import { GATILHO, IDIOMAS_META, LIMITES_META, NOME_INSTITUCIONAL, VARIAVEIS } from '@/config/gatilhos';
import type {
  Automacao,
  BaseAdministrativa,
  BotaoModeloMeta,
  CanalComunicacao,
  ConfiguracaoCanal,
  Conteudo,
  Distribuicao,
  EventoAutomacao,
  ExecucaoAutomacao,
  Id,
  Jornada,
  ModeloMensagem,
  ModeloWhatsAppMeta,
  ModeloWhatsAppNaMeta,
  NaturezaComunicacao,
  RegistroCRM,
  StatusExecucao,
} from '@/types';
import { avaliarAcesso } from './acesso';
import { PLANO_GRATIS, planoLibera } from './acessoInstitucional';
import { filtrarRegistros } from './crm';
import { estaVoltando } from './comercial';
import { somarDias } from './datas';
import { dataCivil, formatarData, formatarHora, primeiroNome } from './formatacao';
import { normalizarNotificacoes, type PreferenciasNotificacao } from './preferenciasNotificacao';
import { visivelAoAssinante } from './publicacao';

/* Modelos de mensagem (seção 18) */

const VARIAVEL = /\{\{\s*([a-z_]+)\s*\}\}/g;
const AUTORIZADAS = new Set(VARIAVEIS.map((v) => v.chave));

export const variaveisDoTexto = (texto: string) => [...new Set([...texto.matchAll(VARIAVEL)].map((m) => m[1] as string))];

export const LIMITES_MODELO = { tituloApp: 60, textoApp: 240, assunto: 90, textoWhatsapp: LIMITES_META.corpo, textoEmail: 4000 } as const;

export interface ProblemaModelo {
  campo: 'nome' | 'titulo' | 'texto';
  texto: string;
}

/** Verifica antes de salvar e antes de executar. Travessão, variável desconhecida e chave aberta são recusados. */
export function validarModelo(m: Pick<ModeloMensagem, 'nome' | 'canal' | 'titulo' | 'texto'>): ProblemaModelo[] {
  const p: ProblemaModelo[] = [];
  const titulo = m.titulo.trim();
  const texto = m.texto.trim();
  if (!m.nome.trim()) p.push({ campo: 'nome', texto: 'Dê um nome ao modelo.' });
  if (m.canal === 'app' && !titulo) p.push({ campo: 'titulo', texto: 'Escreva o título do aviso.' });
  if (m.canal === 'app' && titulo.length > LIMITES_MODELO.tituloApp) p.push({ campo: 'titulo', texto: `O título do aviso tem no máximo ${LIMITES_MODELO.tituloApp} caracteres.` });
  if (m.canal === 'email' && !titulo) p.push({ campo: 'titulo', texto: 'Escreva o assunto do e-mail.' });
  if (m.canal === 'email' && titulo.length > LIMITES_MODELO.assunto) p.push({ campo: 'titulo', texto: `O assunto tem no máximo ${LIMITES_MODELO.assunto} caracteres.` });
  if (!texto) p.push({ campo: 'texto', texto: 'Escreva a mensagem.' });
  const limite = m.canal === 'app' ? LIMITES_MODELO.textoApp : m.canal === 'whatsapp' ? LIMITES_MODELO.textoWhatsapp : LIMITES_MODELO.textoEmail;
  if (texto.length > limite) p.push({ campo: 'texto', texto: `A mensagem tem no máximo ${limite} caracteres neste canal.` });
  for (const [campo, valor] of [['titulo', titulo], ['texto', texto]] as const) {
    if (/[—–]/.test(valor)) p.push({ campo, texto: 'Troque o travessão por vírgula, ponto ou dois-pontos.' });
    const desconhecidas = variaveisDoTexto(valor).filter((v) => !AUTORIZADAS.has(v));
    if (desconhecidas.length) p.push({ campo, texto: `Variável não autorizada: ${desconhecidas.map((v) => `{{${v}}}`).join(', ')}. Use só as da lista.` });
    if ((valor.match(/\{\{/g) ?? []).length !== (valor.match(/\}\}/g) ?? []).length) p.push({ campo, texto: 'Feche as chaves da variável, como em {{primeiro_nome}}.' });
  }
  return p;
}

/* Modelo no WhatsApp (Meta) */

/** Nome sugerido para a Meta a partir do nome do modelo: minúsculas, números e sublinhado. */
export function nomeMetaSugerido(nome: string): string {
  const limpo = nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, LIMITES_META.nome);
  return limpo || 'modelo_whatsapp';
}

/** Modelo da Meta com padrões seguros quando o registro é antigo ou recém-criado. */
export function metaDoModelo(m: Pick<ModeloMensagem, 'meta'> & { nome?: string }): ModeloWhatsAppMeta {
  return {
    nome: m.meta?.nome || nomeMetaSugerido(m.nome ?? ''),
    idioma: m.meta?.idioma || IDIOMAS_META[0]?.codigo || 'pt_BR',
    categoria: m.meta?.categoria ?? 'utilidade',
    formatoParametros: m.meta?.formatoParametros ?? 'nomeado',
    cabecalho: m.meta?.cabecalho ?? '',
    rodape: m.meta?.rodape ?? '',
    botoes: m.meta?.botoes ?? [],
    situacao: m.meta?.situacao ?? 'nao_enviado',
    qualidade: m.meta?.qualidade ?? 'pendente',
    motivoRecusa: m.meta?.motivoRecusa ?? null,
    idMeta: m.meta?.idMeta ?? null,
    atualizadoEm: m.meta?.atualizadoEm ?? null,
  };
}

export interface ProblemaMeta {
  campo: string;
  texto: string;
}

const textoComProblemas = (campo: string, valor: string, limite: number, p: ProblemaMeta[]) => {
  if (valor.length > limite) p.push({ campo, texto: `Use no máximo ${limite} caracteres.` });
  if (/[—–]/.test(valor)) p.push({ campo, texto: 'Troque o travessão por vírgula, ponto ou dois-pontos.' });
  const desconhecidas = variaveisDoTexto(valor).filter((v) => !AUTORIZADAS.has(v));
  if (desconhecidas.length) p.push({ campo, texto: `Variável não autorizada: ${desconhecidas.map((v) => `{{${v}}}`).join(', ')}.` });
};

/**
 * Regras da Meta conferidas na documentação oficial: nome, limites de cada componente e
 * quantidade de botões. Regras adicionais de conteúdo ainda não confirmadas não são inventadas.
 */
export function validarModeloMeta(m: Pick<ModeloMensagem, 'nome' | 'texto' | 'meta'>): ProblemaMeta[] {
  const meta = metaDoModelo(m);
  const p: ProblemaMeta[] = [];
  if (!meta.nome.trim()) p.push({ campo: 'meta_nome', texto: 'Dê um nome ao modelo na Meta.' });
  else if (!/^[a-z0-9_]+$/.test(meta.nome)) p.push({ campo: 'meta_nome', texto: 'Use só minúsculas, números e sublinhado no nome da Meta.' });
  if (meta.nome.length > LIMITES_META.nome) p.push({ campo: 'meta_nome', texto: `O nome na Meta tem no máximo ${LIMITES_META.nome} caracteres.` });
  if (!meta.idioma.trim()) p.push({ campo: 'meta_idioma', texto: 'Escolha o idioma do modelo.' });
  textoComProblemas('meta_cabecalho', meta.cabecalho, LIMITES_META.cabecalho, p);
  textoComProblemas('meta_rodape', meta.rodape, LIMITES_META.rodape, p);

  const rapidas = meta.botoes.filter((b) => b.tipo === 'resposta_rapida').length;
  const acoes = meta.botoes.filter((b) => b.tipo !== 'resposta_rapida').length;
  if (rapidas > LIMITES_META.botoesRespostaRapida) p.push({ campo: 'meta_botoes', texto: `No máximo ${LIMITES_META.botoesRespostaRapida} respostas rápidas.` });
  if (acoes > LIMITES_META.botoesAcao) p.push({ campo: 'meta_botoes', texto: `No máximo ${LIMITES_META.botoesAcao} botões de ação.` });
  meta.botoes.forEach((b, i) => {
    if (!b.texto.trim()) p.push({ campo: 'meta_botoes', texto: `O texto do botão ${i + 1} está vazio.` });
    if (b.texto.length > LIMITES_META.botao) p.push({ campo: 'meta_botoes', texto: `O texto do botão ${i + 1} tem no máximo ${LIMITES_META.botao} caracteres.` });
    if (/[—–]/.test(b.texto)) p.push({ campo: 'meta_botoes', texto: `Troque o travessão do botão ${i + 1}.` });
    if (b.tipo === 'url' && !/^https:\/\//.test(b.valor.trim())) p.push({ campo: 'meta_botoes', texto: `O botão ${i + 1} precisa de um endereço começando por https://.` });
    if (b.tipo === 'telefone' && !/^\+?\d{10,15}$/.test(b.valor.replace(/\D/g, ''))) p.push({ campo: 'meta_botoes', texto: `O botão ${i + 1} precisa de um telefone com DDD e país.` });
  });
  return p;
}

/** Botão vazio da Meta, para o editor. */
export const botaoMetaEmBranco = (): BotaoModeloMeta => ({ tipo: 'resposta_rapida', texto: '', valor: '' });

export interface CasamentoModeloMeta {
  local: ModeloMensagem;
  remoto: ModeloWhatsAppNaMeta;
  /** Só os campos controlados pela Meta que mudaram. Vazio: nada a salvar. */
  mudancas: Partial<ModeloWhatsAppMeta>;
}

/**
 * Casa os modelos locais do WhatsApp com os da WABA pelo nome e idioma, que a
 * Meta trata como únicos. Um mesmo modelo local pode casar com mais de um
 * remoto. O que existe só na Meta volta em `semModeloLocal`, sem ser criado
 * automaticamente.
 */
export function casarModelosComMeta(
  locais: ModeloMensagem[],
  remotos: ModeloWhatsAppNaMeta[],
): { casados: CasamentoModeloMeta[]; semModeloLocal: ModeloWhatsAppNaMeta[] } {
  const porChave = new Map<string, ModeloMensagem[]>();
  for (const local of locais.filter((m) => m.canal === 'whatsapp')) {
    const meta = metaDoModelo(local);
    const chave = `${meta.nome}:${meta.idioma}`;
    porChave.set(chave, [...(porChave.get(chave) ?? []), local]);
  }

  const casados: CasamentoModeloMeta[] = [];
  const semModeloLocal: ModeloWhatsAppNaMeta[] = [];
  const vistos = new Set<string>();
  for (const remoto of remotos) {
    const chave = `${remoto.nome}:${remoto.idioma}`;
    const encontrados = porChave.get(chave) ?? [];
    if (!encontrados.length) {
      if (!vistos.has(chave)) {
        vistos.add(chave);
        semModeloLocal.push(remoto);
      }
      continue;
    }
    for (const local of encontrados) {
      const meta = metaDoModelo(local);
      const mudancas: Partial<ModeloWhatsAppMeta> = {};
      if (meta.idMeta !== remoto.idMeta) mudancas.idMeta = remoto.idMeta;
      if (meta.situacao !== remoto.situacao) mudancas.situacao = remoto.situacao;
      if (meta.qualidade !== remoto.qualidade) mudancas.qualidade = remoto.qualidade;
      if ((meta.motivoRecusa ?? null) !== (remoto.motivoRecusa ?? null)) mudancas.motivoRecusa = remoto.motivoRecusa;
      if (remoto.atualizadoEm && meta.atualizadoEm !== remoto.atualizadoEm) mudancas.atualizadoEm = remoto.atualizadoEm;
      casados.push({ local, remoto, mudancas });
    }
  }
  return { casados, semModeloLocal };
}

/** Compara o corpo local com o aprovado na Meta ignorando o formato de cada variável. */
export function corpoDivergeDaMeta(local: ModeloMensagem, remoto: ModeloWhatsAppNaMeta): boolean {
  const normalizar = (texto: string) => texto.replace(/\{\{[^{}]*\}\}/g, '{{}}').replace(/\s+/g, ' ').trim();
  const remotoLimpo = normalizar(remoto.corpo);
  return remotoLimpo.length > 0 && normalizar(local.texto) !== remotoLimpo;
}

/** Um parâmetro do template da Meta ligado a uma variável autorizada do aplicativo. */
export interface MapeamentoParametro {
  /** Como vem da Meta: "1", "2" ou um nome. */
  origem: string;
  /** Variável autorizada do aplicativo. Vazio: ainda não escolhida. */
  destino: string;
}

/** Troca cada parâmetro da Meta pela variável escolhida, mantendo a ordem e o que não foi ligado. */
export function textoComParametrosMapeados(texto: string, mapeamento: MapeamentoParametro[]): string {
  const mapa = new Map(mapeamento.filter((m) => m.destino).map((m) => [m.origem, m.destino]));
  return texto.replace(/\{\{([^{}]+)\}\}/g, (inteiro, chave: string) => {
    const destino = mapa.get(chave.trim());
    return destino ? `{{${destino}}}` : inteiro;
  });
}

/** Parâmetros na ordem em que as variáveis aparecem no texto, com o valor de cada uma. */
export function parametrosMeta(texto: string, valores: Partial<Record<string, string | null>>): Array<{ nome: string; texto: string }> {
  return [...new Set([...texto.matchAll(VARIAVEL)].map((m) => m[1] as string))]
    .map((nome) => ({ nome, texto: valores[nome] ?? '' }))
    .filter((p) => p.texto !== '');
}

export type ValoresVariaveis = Partial<Record<string, string | null>>;

/** Troca as variáveis; as que não têm valor para a pessoa voltam em `faltando` (seção 18). */
export function renderizar(texto: string, valores: ValoresVariaveis): { texto: string; faltando: string[] } {
  const faltando: string[] = [];
  const resultado = texto.replace(VARIAVEL, (_, chave: string) => {
    const v = valores[chave];
    if (v === undefined || v === null || v === '') {
      faltando.push(chave);
      return '';
    }
    return v;
  });
  return { texto: resultado, faltando: [...new Set(faltando)] };
}

export const EXEMPLO_VARIAVEIS: ValoresVariaveis = Object.fromEntries(VARIAVEIS.map((v) => [v.chave, v.exemplo]));
export const nomeDaVariavel = (chave: string) => VARIAVEIS.find((v) => v.chave === chave)?.nome.toLowerCase() ?? chave;

/* Contexto e eventos (seções 13 a 16) */

export interface ContextoRelacionamento {
  base: BaseAdministrativa;
  distribuicoes: Distribuicao[];
  /** Acervo com os vínculos de plano da matriz. */
  conteudos: Conteudo[];
  jornadas: Jornada[];
  /** Módulo de cada categoria, para saber o que é da Escola da Vida. */
  moduloDaCategoria: ReadonlyMap<Id, string>;
  automacoes: Automacao[];
  modelos: ModeloMensagem[];
  canais: ConfiguracaoCanal[];
  /** Preferências escolhidas por pessoa. Ausente: a pessoa nunca mudou (vale o padrão). */
  preferencias: ReadonlyMap<Id, PreferenciasNotificacao>;
}

export interface EventoDetectado {
  destinatarioId: Id;
  evento: EventoAutomacao;
}

/** Eventos até 45 dias à frente entram como programados. */
export const DIAS_A_FRENTE = 45;
const DIA_MS = 86_400_000;
const instanteRecife = (data: string, hora = '09:00') => new Date(`${data}T${hora}:00-03:00`).toISOString();

export function naturezaDa(a: Pick<Automacao, 'gatilho' | 'natureza'>): NaturezaComunicacao {
  return a.gatilho === 'envio_avulso' && a.natureza ? a.natureza : GATILHO[a.gatilho].natureza;
}

function comAcesso(r: RegistroCRM, quando: Date) {
  return avaliarAcesso(r.assinatura, quando).acessoConteudo;
}

/** Eventos da automação desde a ativação (nunca retroativos) até 45 dias à frente. */
export function detectarEventos(a: Automacao, ctx: ContextoRelacionamento, agora: Date = new Date()): EventoDetectado[] {
  if (!a.ativadaEm) return [];
  const desde = new Date(a.ativadaEm).getTime();
  const ate = agora.getTime() + DIAS_A_FRENTE * DIA_MS;
  const naJanela = (em: string) => {
    const t = new Date(em).getTime();
    return t >= desde && t <= ate;
  };
  const { base } = ctx;
  const porId = new Map(base.registros.map((r) => [r.assinante.id, r]));
  const pagamento = (id: Id | null) => base.pagamentos.find((p) => p.id === id);
  const g = a.gatilho;
  const lista: EventoDetectado[] = [];
  const add = (r: RegistroCRM | undefined, referencia: string, em: string, extra: Partial<EventoAutomacao> = {}) => {
    if (r && naJanela(em)) lista.push({ destinatarioId: r.assinante.id, evento: { gatilho: g, referencia, em, ...extra } });
  };
  const conteudoNoAr = (c: Conteudo) => visivelAoAssinante(c, agora);

  switch (g) {
    case 'conta_criada':
      for (const r of base.registros) add(r, `conta:${r.assinante.id}`, r.cadastradoEm);
      break;
    case 'assinatura_confirmada':
    case 'acesso_liberado':
    case 'retorno_assinante':
    case 'orientacao_instalacao':
    case 'apresentacao_funcionalidades':
      // A mesma contratação é a referência: mensagens idênticas por gatilhos diferentes são barradas.
      for (const e of base.eventos.filter((x) => x.tipo === 'contratacao' || (g === 'retorno_assinante' && x.tipo === 'reativacao'))) {
        const voltou = estaVoltando(e, base.eventos);
        if (g === 'retorno_assinante' ? !voltou : voltou && (g === 'assinatura_confirmada' || g === 'acesso_liberado')) continue;
        const p = pagamento(e.pagamentoId);
        if (p?.situacao === 'confirmado') add(porId.get(e.assinanteId), `contratacao:${e.id}`, p.confirmadoEm ?? e.em, { pagamentoId: p.id });
      }
      break;
    case 'primeiro_acesso':
      for (const r of base.registros) if (r.ultimoAcessoEm) add(r, `primeiro_acesso:${r.assinante.id}`, r.ultimoAcessoEm);
      break;
    case 'ajuda_aplicativo':
      for (const ch of base.chamados) add(porId.get(ch.assinanteId), `chamado:${ch.id}`, ch.abertoEm);
      break;
    case 'novo_audio_diario': {
      // Só o áudio de hoje em diante: o de um dia que já passou não é mais "novo".
      const hoje = dataCivil(agora);
      for (const d of ctx.distribuicoes) if (d.conteudoId && d.data >= hoje) add(porId.get(d.assinanteId), `audio:${d.data}`, instanteRecife(d.data, '06:00'), { conteudoId: d.conteudoId });
      break;
    }
    case 'nova_aula':
      for (const j of ctx.jornadas.filter((x) => ['serie', 'curso', 'treinamento'].includes(x.tipo) && x.statusEditorial === 'publicado')) {
        for (const e of j.etapas.filter((x) => x.liberaEm)) {
          for (const r of base.registros) if (planoLibera(j.planosAutorizados, r.plano?.id ?? null) && planoLibera(e.planosAutorizados, r.plano?.id ?? null)) add(r, `aula:${e.id}`, instanteRecife(e.liberaEm as string, '08:00'), { conteudoId: j.id });
        }
      }
      break;
    case 'novo_ebook':
      for (const c of ctx.conteudos.filter((x) => x.bibliotecas.includes('ebooks') && conteudoNoAr(x))) {
        for (const r of base.registros) if (planoLibera(c.planosAutorizados, r.plano?.id ?? null)) add(r, `conteudo:${c.id}`, instanteRecife(c.dataPublicacao, '08:00'), { conteudoId: c.id });
      }
      break;
    case 'retiro_aberto':
      for (const j of ctx.jornadas.filter((x) => x.tipo === 'retiro' && x.statusEditorial === 'publicado' && x.janela)) {
        for (const r of base.registros) if (planoLibera(j.planosAutorizados, r.plano?.id ?? null)) add(r, `retiro:${j.id}:${j.janela?.inicio}`, instanteRecife(j.janela?.inicio as string, '08:00'), { conteudoId: j.id });
      }
      break;
    case 'homilia_dominical': {
      // Todo domingo às 08:00 (Recife), de hoje até o fim da janela, para quem tem acesso nesse dia.
      const inicio = new Date(`${dataCivil(agora)}T12:00:00Z`);
      inicio.setUTCDate(inicio.getUTCDate() + ((7 - inicio.getUTCDay()) % 7));
      for (let d = inicio; d.getTime() <= ate; d = new Date(d.getTime() + 7 * DIA_MS)) {
        const domingo = d.toISOString().slice(0, 10);
        const em = instanteRecife(domingo, '08:00');
        for (const r of base.registros) if (comAcesso(r, new Date(em))) add(r, `homilia:${domingo}`, em);
      }
      break;
    }
    case 'conteudo_programado':
      for (const c of ctx.conteudos.filter((x) => x.statusEditorial === 'programado' && x.publicarEm && !x.somenteEmColecao)) {
        for (const r of base.registros) if (planoLibera(c.planosAutorizados, r.plano?.id ?? null)) add(r, `programado:${c.id}:${c.publicarEm}`, c.publicarEm as string, { conteudoId: c.id });
      }
      break;
    case 'vencimento_proximo':
    case 'renovacao_disponivel':
    case 'assinatura_expirada': {
      const prazo = a.prazoDias ?? 0;
      for (const r of base.registros) {
        const s = r.assinatura;
        if (!s || s.planoId === PLANO_GRATIS) continue;
        if (g === 'assinatura_expirada' ? s.situacao !== 'expirada' : s.situacao !== 'ativa' && s.situacao !== 'em_atraso') continue;
        if (g === 'renovacao_disponivel' && s.recorrente) continue;
        add(r, `${g}:${s.id}:${s.vencimento}:${prazo}`, instanteRecife(somarDias(dataCivil(new Date(s.vencimento)), prazo)), { vencimento: s.vencimento });
      }
      break;
    }
    case 'pagamento_pendente':
      for (const p of base.pagamentos.filter((x) => x.situacao === 'aguardando')) add(porId.get(p.assinanteId), `pagamento:${p.id}`, p.criadoEm, { pagamentoId: p.id });
      break;
    case 'cobranca_criada':
      for (const p of base.pagamentos) add(porId.get(p.assinanteId), `pagamento:${p.id}`, p.criadoEm, { pagamentoId: p.id });
      break;
    case 'pagamento_confirmado':
      for (const p of base.pagamentos.filter((x) => x.situacao === 'confirmado' && x.confirmadoEm)) add(porId.get(p.assinanteId), `pagamento:${p.id}`, p.confirmadoEm as string, { pagamentoId: p.id });
      break;
    case 'pagamento_recusado':
      for (const p of base.pagamentos.filter((x) => x.situacao === 'recusado')) add(porId.get(p.assinanteId), `pagamento:${p.id}`, p.atualizadoEm, { pagamentoId: p.id });
      break;
    case 'pix_expirado':
      for (const p of base.pagamentos.filter((x) => x.situacao === 'expirado' && x.metodo === 'pix')) add(porId.get(p.assinanteId), `pagamento:${p.id}`, p.atualizadoEm, { pagamentoId: p.id });
      break;
    case 'reembolso':
      for (const p of base.pagamentos.filter((x) => x.situacao === 'reembolsado' || x.situacao === 'estornado')) add(porId.get(p.assinanteId), `pagamento:${p.id}`, p.atualizadoEm, { pagamentoId: p.id });
      break;
    case 'reativacao':
    case 'renovacao_confirmada':
    case 'cancelamento':
    case 'assinatura_atualizada': {
      const tipo = { reativacao: 'reativacao', renovacao_confirmada: 'renovacao', cancelamento: 'cancelamento', assinatura_atualizada: 'alteracao_aplicada' }[g];
      for (const e of base.eventos.filter((x) => x.tipo === tipo)) add(porId.get(e.assinanteId), `evento:${e.id}`, e.em, { pagamentoId: e.pagamentoId });
      break;
    }
    case 'envio_avulso': {
      if (!a.programadaPara) break;
      // Sem segmento: todas as pessoas com acesso na data do envio.
      const publico = a.segmentoId ? base.registros : base.registros.filter((r) => comAcesso(r, new Date(a.programadaPara as string)));
      for (const r of publico) add(r, `avulso:${a.id}`, a.programadaPara);
      break;
    }
    case 'jornada_etapa':
    case 'lembrete_autorizado':
      // Dependem de registros que ficam no aparelho da pessoa até a Fase 2.
      break;
  }
  if (!a.segmentoId) return lista;
  const membros = new Set(filtrarRegistros(base, { segmentoId: a.segmentoId }, agora).map((r) => r.assinante.id));
  return lista.filter((e) => membros.has(e.destinatarioId));
}

/* Planejamento da fila (seção 20) */

const ABERTOS: StatusExecucao[] = ['programado', 'pendente', 'em_processamento', 'executado_simulacao', 'falhou'];

export interface ResumoPlanejamento {
  novos: number;
  jaNaFila: number;
  duplicidadesImpedidas: number;
}

/**
 * Coloca na fila o que as automações ativas detectam. A chave (automação, pessoa, evento) nunca
 * entra duas vezes. A mesma mensagem, pelo mesmo canal, para a mesma pessoa e o mesmo evento,
 * vinda de outra automação, entra como "duplicidade impedida" e não sai (seção 13).
 */
export function planejarFila(ctx: ContextoRelacionamento, fila: ExecucaoAutomacao[], agora: Date = new Date()): { itens: ExecucaoAutomacao[]; resumo: ResumoPlanejamento } {
  const chaves = new Set(fila.map((i) => i.chave));
  const todos = [...fila];
  const itens: ExecucaoAutomacao[] = [];
  const resumo: ResumoPlanejamento = { novos: 0, jaNaFila: 0, duplicidadesImpedidas: 0 };
  const ordenadas = [...ctx.automacoes].filter((a) => a.status === 'ativa').sort((a, b) => (a.ativadaEm ?? '').localeCompare(b.ativadaEm ?? '') || a.id.localeCompare(b.id));
  const agoraIso = agora.toISOString();
  for (const a of ordenadas) {
    for (const { destinatarioId, evento } of detectarEventos(a, ctx, agora)) {
      const chave = `${a.id}:${destinatarioId}:${evento.referencia}`;
      if (chaves.has(chave)) {
        resumo.jaNaFila += 1;
        continue;
      }
      const identica = todos.find((i) => i.destinatarioId === destinatarioId && i.canal === a.canal && i.modeloId === a.modeloId && i.evento.referencia === evento.referencia && ABERTOS.includes(i.status));
      const programadaPara = new Date(new Date(evento.em).getTime() + a.atrasoHoras * 3_600_000).toISOString();
      const item: ExecucaoAutomacao = {
        id: `fila-${hashCurto(chave)}`,
        chave,
        automacaoId: a.id,
        automacaoVersao: a.versao,
        automacaoNome: a.nome,
        destinatarioId,
        canal: a.canal,
        modeloId: a.modeloId,
        evento,
        programadaPara,
        status: identica ? 'duplicidade_impedida' : programadaPara > agoraIso ? 'programado' : 'pendente',
        tentativas: 0,
        proximaTentativa: null,
        resultado: identica ? 'Não sai: a mesma mensagem já foi programada para esta pessoa.' : null,
        motivo: identica ? `Mensagem idêntica da automação "${identica.automacaoNome}"` : null,
        criadaEm: agoraIso,
        atualizadaEm: agoraIso,
        notificacaoId: null,
      };
      chaves.add(chave);
      todos.push(item);
      itens.push(item);
      if (identica) resumo.duplicidadesImpedidas += 1;
      else resumo.novos += 1;
    }
  }
  return { itens, resumo };
}

function hashCurto(texto: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36) + texto.length.toString(36);
}

/* Processamento de cada item (seções 14, 15, 17, 20 e 21) */

/** Ainda vale enviar? Renovação, pagamento ou conteúdo fora do ar cancelam o aviso (seção 15). */
export function motivoDeCancelamento(item: ExecucaoAutomacao, ctx: ContextoRelacionamento, agora: Date = new Date()): string | null {
  const r = ctx.base.registros.find((x) => x.assinante.id === item.destinatarioId);
  if (!r) return 'A pessoa não está mais na base.';
  const s = r.assinatura;
  const e = item.evento;
  const pagamento = e.pagamentoId ? ctx.base.pagamentos.find((p) => p.id === e.pagamentoId) : undefined;
  switch (e.gatilho) {
    case 'vencimento_proximo':
    case 'renovacao_disponivel':
      if (!s || s.vencimento !== e.vencimento) return 'A assinatura foi renovada; o aviso deixou de valer.';
      if (s.situacao !== 'ativa' && s.situacao !== 'em_atraso') return 'A assinatura mudou de situação; o aviso deixou de valer.';
      return null;
    case 'assinatura_expirada':
      if (!s || s.situacao !== 'expirada' || s.vencimento !== e.vencimento) return 'A assinatura foi renovada ou reativada; o aviso deixou de valer.';
      return null;
    case 'pagamento_pendente':
    case 'cobranca_criada':
      if (pagamento?.situacao === 'confirmado') return 'O pagamento já foi confirmado.';
      if (e.gatilho === 'pagamento_pendente' && pagamento?.situacao !== 'aguardando') return 'A cobrança não está mais em aberto.';
      return null;
    case 'pix_expirado':
    case 'pagamento_recusado':
      if (ctx.base.pagamentos.some((p) => p.assinanteId === r.assinante.id && p.situacao === 'confirmado' && (p.confirmadoEm ?? '') > e.em)) return 'A pessoa regularizou com outro pagamento.';
      return null;
    case 'novo_audio_diario': {
      const d = ctx.distribuicoes.find((x) => x.assinanteId === r.assinante.id && `audio:${x.data}` === e.referencia);
      const c = ctx.conteudos.find((x) => x.id === d?.conteudoId);
      if (!d?.conteudoId || !c || !visivelAoAssinante(c, agora) || c.indisponivel) return 'O áudio não está disponível para a pessoa; o aviso não sai.';
      // "Áudio do dia" só faz sentido no próprio dia: aviso atrasado não sai.
      if (dataCivil(agora) > d.data) return 'O dia deste áudio já passou; o aviso não sai.';
      return null;
    }
    case 'novo_ebook':
    case 'conteudo_programado': {
      // Conteúdo programado ainda não está no ar: vale como estará na hora do aviso.
      const quando = new Date(Math.max(agora.getTime(), Date.parse(item.programadaPara)));
      const c = ctx.conteudos.find((x) => x.id === e.conteudoId);
      if (!c || !visivelAoAssinante(c, quando) || c.indisponivel || !planoLibera(c.planosAutorizados, r.plano?.id ?? null)) return 'O conteúdo não está disponível para a pessoa; o aviso não sai.';
      return null;
    }
    case 'homilia_dominical':
      // Aviso de domingo só no próprio domingo, e só para quem continua com acesso.
      if (dataCivil(agora) > e.referencia.slice('homilia:'.length)) return 'O domingo desta homilia já passou; o aviso não sai.';
      if (!comAcesso(r, agora)) return 'A pessoa está sem acesso aos conteúdos; o aviso não sai.';
      return null;
    case 'nova_aula':
    case 'retiro_aberto': {
      const j = ctx.jornadas.find((x) => x.id === e.conteudoId);
      if (!j || j.statusEditorial !== 'publicado' || !planoLibera(j.planosAutorizados, r.plano?.id ?? null)) return 'O conteúdo não está disponível para a pessoa; o aviso não sai.';
      return null;
    }
    default:
      return null;
  }
}

/** A pessoa permite? Comercial exige aceite; operacional no aplicativo vale sempre (seção 21). */
export function permitidoPelaPessoa(natureza: NaturezaComunicacao, categoria: string, canal: CanalComunicacao, preferencias: PreferenciasNotificacao | undefined, aceitaComunicacoes: boolean): string | null {
  const p = normalizarNotificacoes(preferencias ?? {});
  if (natureza === 'comercial') {
    if (!aceitaComunicacoes || !p.ofertas?.[canal]) return 'A pessoa não aceita comunicações comerciais por este canal.';
    return null;
  }
  if (natureza === 'operacional' && canal === 'app') return null;
  if (!p[categoria]?.[canal]) return 'Desligado pela pessoa em Preferências de notificações.';
  return null;
}

const minutos = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

/** Janela permitida (automação e canal juntos). Fora dela, devolve quando a janela abre. */
export function proximaJanela(agora: Date, inicio: string, fim: string): Date | null {
  const atual = minutos(formatarHora(agora));
  if (atual >= minutos(inicio) && atual < minutos(fim)) return null;
  const hoje = dataCivil(agora);
  const dia = atual < minutos(inicio) ? hoje : somarDias(hoje, 1);
  return new Date(`${dia}T${inicio}:00-03:00`);
}

/** Tela aberta pelo aviso: a escolhida no envio avulso ou a do gatilho. */
export const destinoDa = (a: Pick<Automacao, 'gatilho' | 'destino'> | undefined, evento: EventoAutomacao) => a?.destino || GATILHO[evento.gatilho].destino;

export function valoresPara(r: RegistroCRM, evento: EventoAutomacao, ctx: Pick<ContextoRelacionamento, 'conteudos' | 'jornadas'>, automacao?: Pick<Automacao, 'gatilho' | 'destino'>): ValoresVariaveis {
  const conteudo = evento.conteudoId ? (ctx.conteudos.find((c) => c.id === evento.conteudoId)?.titulo ?? ctx.jornadas.find((j) => j.id === evento.conteudoId)?.titulo ?? null) : null;
  return {
    primeiro_nome: primeiroNome(r.assinante.nome),
    plano: r.plano?.nome ?? null,
    vencimento: r.assinatura ? formatarData(r.assinatura.vencimento) : null,
    conteudo,
    numero_assinante: r.assinante.numeroPublico,
    link: `${origemAplicativo()}${destinoDa(automacao, evento)}`,
    instituicao: NOME_INSTITUCIONAL,
  };
}

export interface DecisaoItem {
  item: ExecucaoAutomacao;
  /** Aviso a criar na central do assinante (canal do aplicativo). */
  aviso: { usuarioId: Id; titulo: string; corpo: string; destino: string } | null;
}

/**
 * Decide um item pronto para sair. Ordem: automação e modelo vigentes, evento ainda válido,
 * preferência, canal, horário, limite diário, variáveis e, por fim, a execução simulada.
 */
export function processarItem(item: ExecucaoAutomacao, ctx: ContextoRelacionamento, executadosHoje: number, agora: Date = new Date()): DecisaoItem {
  const agoraIso = agora.toISOString();
  const fim = (status: StatusExecucao, resultado: string | null, motivo: string | null, extra: Partial<ExecucaoAutomacao> = {}): DecisaoItem => ({ item: { ...item, status, resultado, motivo, atualizadaEm: agoraIso, ...extra }, aviso: null });
  const a = ctx.automacoes.find((x) => x.id === item.automacaoId);
  if (!a || a.status === 'desativada' || a.status === 'arquivada') return fim('cancelado', null, 'A automação foi desativada antes do envio.');
  if (a.status !== 'ativa') return fim('pendente', 'Aguardando: a automação está pausada.', null);
  const r = ctx.base.registros.find((x) => x.assinante.id === item.destinatarioId);
  const cancelamento = motivoDeCancelamento(item, ctx, agora);
  if (!r || cancelamento) return fim('cancelado', null, cancelamento ?? 'A pessoa não está mais na base.');
  const g = GATILHO[item.evento.gatilho];
  const natureza = naturezaDa(a);
  if (g.grupo === 'conteudo' && !avaliarAcesso(r.assinatura, agora).acessoConteudo) return fim('ignorado', null, 'A pessoa está sem acesso ao conteúdo.');
  const recusa = permitidoPelaPessoa(natureza, g.categoria, item.canal, ctx.preferencias.get(r.assinante.id), r.aceitaComunicacoes);
  if (recusa) return fim('ignorado', null, recusa);
  const canal = ctx.canais.find((c) => c.id === item.canal);
  if (!canal || canal.status === 'inativo') return fim('falhou', null, 'O canal está desativado.');
  const modelo = ctx.modelos.find((m) => m.id === item.modeloId);
  if (!modelo || modelo.status !== 'ativo') return fim('falhou', null, 'O modelo de mensagem não está ativo.');
  const inicio = [a.horarioInicio, canal.horarioInicio].sort().at(-1) as string;
  const termino = [a.horarioFim, canal.horarioFim].sort()[0] as string;
  const janela = proximaJanela(agora, inicio, termino);
  if (janela) return fim('programado', `Fora do horário permitido; sai às ${inicio}.`, null, { programadaPara: janela.toISOString() });
  if (natureza !== 'operacional' && executadosHoje >= canal.limiteDiario) {
    const amanha = new Date(`${somarDias(dataCivil(agora), 1)}T${inicio}:00-03:00`);
    return fim('programado', `Adiado pelo limite de ${canal.limiteDiario} por dia neste canal.`, null, { programadaPara: amanha.toISOString() });
  }
  const valores = valoresPara(r, item.evento, ctx, a);
  const titulo = renderizar(modelo.titulo, valores);
  const corpo = renderizar(modelo.texto, valores);
  const faltando = [...new Set([...titulo.faltando, ...corpo.faltando])];
  // Dado ausente não se resolve tentando de novo: falha definitiva, com o que falta.
  if (faltando.length || validarModelo(modelo).length) return fim('falhou', null, faltando.length ? `Falta o dado: ${faltando.map(nomeDaVariavel).join(', ')}.` : 'O modelo tem problemas de texto.');
  const tentativas = item.tentativas + 1;
  if (canal.simularFalha) {
    if (tentativas >= canal.maxTentativas) return fim('falhou', null, `Não foi possível concluir depois de ${tentativas} tentativas (falha simulada).`, { tentativas, proximaTentativa: null });
    const proxima = new Date(agora.getTime() + canal.intervaloMinutos * 60_000);
    return fim('pendente', `Falha temporária simulada; nova tentativa às ${formatarHora(proxima)}.`, null, { tentativas, proximaTentativa: proxima.toISOString() });
  }
  if (item.canal === 'whatsapp') {
    const meta = metaDoModelo(modelo);
    if (meta.situacao !== 'aprovado') return fim('falhou', null, 'O modelo do WhatsApp ainda não foi aprovado pela Meta.');
    const parametros = parametrosMeta(modelo.texto, valores);
    // O envio é do servidor: aqui só se prepara o modelo aprovado e os valores das variáveis.
    return fim('pendente', 'Aguardando envio pelo servidor.', null, {
      tentativas,
      proximaTentativa: null,
      evento: { ...item.evento, whatsapp: { modelo: meta.nome, idioma: meta.idioma, formato: meta.formatoParametros, parametros } },
    });
  }
  if (item.canal === 'email') {
    // O envio é do servidor: aqui só se preparam os valores das variáveis do modelo.
    const parametros = parametrosMeta(`${modelo.titulo} ${modelo.texto}`, valores);
    return fim('pendente', 'Aguardando envio pelo servidor.', null, {
      tentativas,
      proximaTentativa: null,
      evento: { ...item.evento, email: { modelo: modelo.nome, parametros } },
    });
  }
  const decisao = fim('executado_simulacao', 'Aviso colocado na central de avisos da pessoa (simulação).', null, { tentativas, proximaTentativa: null });
  if (item.canal === 'app') decisao.aviso = { usuarioId: r.assinante.usuarioId, titulo: titulo.texto.trim(), corpo: corpo.texto.trim(), destino: destinoDa(a, item.evento) };
  return decisao;
}

/** Itens prontos para sair agora: pendentes, programados que chegaram e novas tentativas vencidas. */
export function prontoParaSair(i: ExecucaoAutomacao, agora: Date = new Date()): boolean {
  const t = agora.toISOString();
  if (i.status === 'programado') return i.programadaPara <= t;
  if (i.status === 'pendente') return !i.proximaTentativa || i.proximaTentativa <= t;
  return false;
}

export const ROTULO_STATUS_EXECUCAO: Record<StatusExecucao, string> = {
  programado: 'Programado',
  pendente: 'Pendente',
  em_processamento: 'Em processamento',
  executado_simulacao: 'Executado em simulação',
  executado: 'Executado',
  falhou: 'Falhou',
  cancelado: 'Cancelado',
  ignorado: 'Ignorado',
  duplicidade_impedida: 'Duplicidade impedida',
};

export const TOM_STATUS_EXECUCAO: Record<StatusExecucao, 'sucesso' | 'atencao' | 'erro' | 'informacao' | 'neutro'> = {
  programado: 'informacao',
  pendente: 'atencao',
  em_processamento: 'informacao',
  executado_simulacao: 'sucesso',
  executado: 'sucesso',
  falhou: 'erro',
  cancelado: 'neutro',
  ignorado: 'neutro',
  duplicidade_impedida: 'neutro',
};

