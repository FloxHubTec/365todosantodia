/**
 * Modelos de mensagem do WhatsApp na conta comercial (WABA).
 *
 * Lê a lista pela Graph API da Meta com as credenciais do cofre e devolve só o
 * que a administração precisa: nome, idioma, categoria, situação, qualidade,
 * componentes e parâmetros. O token nunca sai do servidor e a mensagem do
 * provedor não volta para o cliente nem para os logs.
 *
 * Endpoint oficial: GET /{api_version}/{waba_id}/message_templates
 */
import { valoresEfetivos } from './cofre';
import { ErroApi } from './erros';

export type SituacaoNaMeta = 'nao_enviado' | 'em_analise' | 'aprovado' | 'recusado' | 'pausado' | 'desativado';
export type QualidadeNaMeta = 'pendente' | 'alta' | 'media' | 'baixa';
export type CategoriaNaMeta = 'marketing' | 'utilidade' | 'autenticacao';
export type FormatoParametrosNaMeta = 'posicional' | 'nomeado';

/** O modelo como ele existe na Meta, já limitado ao que a tela mostra. */
export interface ModeloNaMeta {
  idMeta: string;
  nome: string;
  idioma: string;
  categoria: CategoriaNaMeta;
  situacao: SituacaoNaMeta;
  qualidade: QualidadeNaMeta;
  motivoRecusa: string | null;
  formatoParametros: FormatoParametrosNaMeta;
  cabecalho: string;
  corpo: string;
  rodape: string;
  /** Parâmetros do corpo, na ordem em que aparecem. */
  parametros: string[];
  atualizadoEm: string | null;
}

export interface ListaModelosNaMeta {
  modelos: ModeloNaMeta[];
  total: number;
  truncado: boolean;
}

const LIMITE_PAGINA = 100;
const MAX_PAGINAS = 5;
const TEMPO_LIMITE_MS = 10_000;

const texto = (valor: unknown, limite: number): string => (typeof valor === 'string' ? valor.trim().slice(0, limite) : '');

/** Situação da Meta na nomenclatura do aplicativo. Desconhecida nunca vira aprovado. */
export function traduzirSituacao(situacao: unknown): SituacaoNaMeta {
  switch (typeof situacao === 'string' ? situacao.toUpperCase() : '') {
    case 'APPROVED':
      return 'aprovado';
    case 'PENDING':
    case 'IN_APPEAL':
      return 'em_analise';
    case 'REJECTED':
      return 'recusado';
    case 'PAUSED':
    case 'FLAGGED':
    case 'LIMIT_EXCEEDED':
      return 'pausado';
    case 'DISABLED':
    case 'DELETED':
    case 'PENDING_DELETION':
      return 'desativado';
    default:
      return 'em_analise';
  }
}

/** A Meta devolve a qualidade como texto antigo ou como objeto `{ score }`. */
export function traduzirQualidade(qualidade: unknown): QualidadeNaMeta {
  const valor =
    typeof qualidade === 'string'
      ? qualidade
      : qualidade && typeof qualidade === 'object'
        ? (qualidade as { score?: unknown }).score
        : null;
  switch (typeof valor === 'string' ? valor.toUpperCase() : '') {
    case 'GREEN':
      return 'alta';
    case 'YELLOW':
      return 'media';
    case 'RED':
      return 'baixa';
    default:
      return 'pendente';
  }
}

export function traduzirCategoria(categoria: unknown): CategoriaNaMeta {
  switch (typeof categoria === 'string' ? categoria.toUpperCase() : '') {
    case 'MARKETING':
      return 'marketing';
    case 'AUTHENTICATION':
      return 'autenticacao';
    default:
      return 'utilidade';
  }
}

/** URL da lista, com campos fixos e paginação por cursor. */
export function montarUrlModelos(entrada: { versao: string; wabaId: string; depois?: string | null }): string {
  const url = new URL(
    `https://graph.facebook.com/${encodeURIComponent(entrada.versao)}/${encodeURIComponent(entrada.wabaId)}/message_templates`,
  );
  url.searchParams.set('fields', 'id,name,language,category,status,quality_score,components,rejected_reason,parameter_format,last_updated_time');
  url.searchParams.set('limit', String(LIMITE_PAGINA));
  if (entrada.depois) url.searchParams.set('after', entrada.depois);
  return url.toString();
}

function componentes(item: Record<string, unknown>): { cabecalho: string; corpo: string; rodape: string; parametros: string[] } {
  const lista = Array.isArray(item.components) ? item.components : [];
  let cabecalho = '';
  let corpo = '';
  let rodape = '';
  for (const bruto of lista) {
    if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) continue;
    const componente = bruto as Record<string, unknown>;
    const tipo = typeof componente.type === 'string' ? componente.type.toUpperCase() : '';
    if (tipo === 'HEADER') cabecalho = texto(componente.text, 60);
    else if (tipo === 'BODY') corpo = texto(componente.text, 1024);
    else if (tipo === 'FOOTER') rodape = texto(componente.text, 60);
  }
  const parametros = [...new Set([...corpo.matchAll(/\{\{([^{}]+)\}\}/g)].map((achado) => (achado[1] ?? '').trim()).filter(Boolean))];
  return { cabecalho, corpo, rodape, parametros };
}

/** Só o que é operacional. Item sem nome ou identificador é ignorado. */
export function extrairModelo(bruto: unknown): ModeloNaMeta | null {
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return null;
  const item = bruto as Record<string, unknown>;
  const nome = texto(item.name, 512);
  const idMeta = texto(item.id, 200);
  if (!nome || !idMeta) return null;

  const { cabecalho, corpo, rodape, parametros } = componentes(item);
  const formatoInformado = typeof item.parameter_format === 'string' ? item.parameter_format.toUpperCase() : '';
  const formatoParametros: FormatoParametrosNaMeta =
    formatoInformado === 'NAMED' || (!formatoInformado && parametros.some((p) => !/^\d+$/.test(p))) ? 'nomeado' : 'posicional';

  return {
    idMeta,
    nome,
    idioma: texto(item.language, 20),
    categoria: traduzirCategoria(item.category),
    situacao: traduzirSituacao(item.status),
    qualidade: traduzirQualidade(item.quality_score),
    motivoRecusa: texto(item.rejected_reason, 200) || null,
    formatoParametros,
    cabecalho,
    corpo,
    rodape,
    parametros,
    atualizadoEm: texto(item.last_updated_time, 40) || null,
  };
}

export function lerPagina(corpo: unknown): { modelos: ModeloNaMeta[]; depois: string | null } {
  if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) {
    throw new ErroApi('FALHA_PROVEDOR', 'A Meta devolveu uma resposta inesperada.');
  }
  const dados = corpo as { data?: unknown; paging?: { cursors?: { after?: unknown } } };
  if (!Array.isArray(dados.data)) {
    throw new ErroApi('FALHA_PROVEDOR', 'A Meta devolveu uma resposta inesperada.');
  }
  const modelos = dados.data.map(extrairModelo).filter((modelo): modelo is ModeloNaMeta => modelo !== null);
  const depois = typeof dados.paging?.cursors?.after === 'string' && dados.paging.cursors.after ? dados.paging.cursors.after : null;
  return { modelos, depois };
}

/**
 * Percorre as páginas da lista com as credenciais em vigor. Sem token ou sem
 * WABA, nenhuma chamada é feita. A partir de MAX_PAGINAS, o resultado é
 * marcado como truncado, nunca completado silenciosamente.
 */
export async function listarModelosDaMeta(): Promise<ListaModelosNaMeta> {
  const valores = await valoresEfetivos('whatsapp', ['access_token', 'waba_id', 'api_version']);
  if (!valores.access_token || !valores.waba_id) {
    throw new ErroApi('DADOS_INVALIDOS', 'O token de acesso e a identificação da conta comercial (WABA) precisam estar configurados.');
  }

  const versao = valores.api_version ?? 'v21.0';
  const porChave = new Map<string, ModeloNaMeta>();
  let depois: string | null = null;
  let truncado = false;

  for (let pagina = 0; pagina < MAX_PAGINAS; pagina++) {
    const url = montarUrlModelos({ versao, wabaId: valores.waba_id, depois });
    let resposta: Response;
    try {
      resposta = await fetch(url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${valores.access_token}` },
        signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      });
    } catch {
      throw new ErroApi('FALHA_PROVEDOR', 'Não foi possível falar com a Meta agora. Confira a rede do servidor e tente de novo.');
    }

    if (!resposta.ok) {
      try {
        await resposta.body?.cancel();
      } catch {
        // O corpo de erro não é lido de propósito.
      }
      throw new ErroApi('FALHA_PROVEDOR', 'A Meta não aceitou a consulta dos modelos. Confira o token, a conta comercial e a versão da API.');
    }

    const lida = lerPagina(await resposta.json().catch(() => null));
    for (const modelo of lida.modelos) porChave.set(`${modelo.nome}:${modelo.idioma}:${modelo.idMeta}`, modelo);
    depois = lida.depois;
    if (!depois || lida.modelos.length === 0) break;
    if (pagina === MAX_PAGINAS - 1) truncado = true;
  }

  const modelos = [...porChave.values()];
  return { modelos, total: modelos.length, truncado };
}

/* Envio de teste de um modelo do WhatsApp */

/** Valores de exemplo das variáveis autorizadas. Nenhum dado de pessoa é usado. */
export const EXEMPLOS_VARIAVEIS: Record<string, string> = {
  primeiro_nome: 'Maria',
  plano: 'Plano Anual',
  vencimento: '05/12/2027',
  conteudo: 'Preparar o coração no Advento',
  numero_assinante: '365-12345678',
  link: 'https://365todosantodia.com.br/app/hoje',
  instituicao: '365 Todo Santo Dia',
};

/** Parâmetros do corpo na ordem em que aparecem, com um valor de exemplo para cada. */
export function parametrosDeExemplo(textoDoModelo: string): Array<{ nome: string; texto: string }> {
  const nomes = [
    ...new Set(
      [...textoDoModelo.matchAll(/\{\{([^{}]+)\}\}/g)]
        .map((achado) => (achado[1] ?? '').trim())
        .filter((nome) => /^[a-z0-9_]{1,64}$/.test(nome)),
    ),
  ];
  return nomes.map((nome) => ({ nome, texto: EXEMPLOS_VARIAVEIS[nome] ?? `Exemplo de ${nome}` }));
}

export interface ModeloParaTeste {
  nome: string;
  idioma: string;
  formato: FormatoParametrosNaMeta;
  parametros: Array<{ nome: string; texto: string }>;
}

export type LeituraModeloTeste = { ok: true; modelo: ModeloParaTeste } | { ok: false; motivo: string };

/**
 * Confere o modelo local guardado em `dados_administrativos` antes de um teste.
 * Só um modelo do WhatsApp ativo e aprovado pode sair, com os dados que a Meta
 * exige. O texto do modelo vira parâmetros com valores de exemplo.
 */
export function lerModeloParaTeste(dados: unknown): LeituraModeloTeste {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return { ok: false, motivo: 'O modelo de mensagem não foi encontrado.' };
  const modelo = dados as { canal?: unknown; status?: unknown; texto?: unknown; meta?: unknown };
  if (modelo.canal !== 'whatsapp') return { ok: false, motivo: 'O teste pelo WhatsApp só vale para modelos desse canal.' };
  if (modelo.status !== 'ativo') return { ok: false, motivo: 'Ative o modelo de mensagem antes de testar.' };
  if (typeof modelo.texto !== 'string' || !modelo.texto.trim()) return { ok: false, motivo: 'O modelo não tem texto.' };
  if (!modelo.meta || typeof modelo.meta !== 'object' || Array.isArray(modelo.meta)) return { ok: false, motivo: 'O modelo não tem os dados da Meta.' };

  const meta = modelo.meta as Record<string, unknown>;
  const nome = texto(meta.nome, 512);
  const idioma = texto(meta.idioma, 20);
  if (!/^[a-z0-9_]{1,512}$/.test(nome)) return { ok: false, motivo: 'O nome do modelo na Meta está inválido.' };
  if (!/^[a-z]{2,3}(_[A-Z]{2})?$/.test(idioma)) return { ok: false, motivo: 'O idioma do modelo está inválido.' };
  if (meta.situacao !== 'aprovado') return { ok: false, motivo: 'O modelo do WhatsApp ainda não foi aprovado pela Meta.' };

  const formato: FormatoParametrosNaMeta = meta.formatoParametros === 'posicional' ? 'posicional' : 'nomeado';
  return { ok: true, modelo: { nome, idioma, formato, parametros: parametrosDeExemplo(modelo.texto) } };
}
