/**
 * Modelos de mensagem do WhatsApp na conta comercial (WABA).
 *
 * Lê a lista pela Graph API da Meta com as credenciais do cofre e devolve só o
 * que a administração precisa: nome, idioma, categoria, situação, qualidade,
 * componentes e parâmetros. O token nunca sai do servidor e a mensagem do
 * provedor não volta para o cliente nem para os logs.
 *
 * Endpoints oficiais:
 *   GET  /{api_version}/{waba_id}/message_templates  (lista)
 *   POST /{api_version}/{waba_id}/message_templates  (cria e envia para análise)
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

const CAMPOS_MODELO = 'id,name,language,category,status,quality_score,components,rejected_reason,parameter_format,last_updated_time';

const urlModelos = (versao: string, wabaId: string): URL =>
  new URL(`https://graph.facebook.com/${encodeURIComponent(versao)}/${encodeURIComponent(wabaId)}/message_templates`);

/** URL da lista, com campos fixos e paginação por cursor. */
export function montarUrlModelos(entrada: { versao: string; wabaId: string; depois?: string | null }): string {
  const url = urlModelos(entrada.versao, entrada.wabaId);
  url.searchParams.set('fields', CAMPOS_MODELO);
  url.searchParams.set('limit', String(LIMITE_PAGINA));
  if (entrada.depois) url.searchParams.set('after', entrada.depois);
  return url.toString();
}

/** URL da consulta por nome, usada para conferir a situação de um modelo só. */
export function montarUrlModeloPorNome(entrada: { versao: string; wabaId: string; nome: string }): string {
  const url = urlModelos(entrada.versao, entrada.wabaId);
  url.searchParams.set('name', entrada.nome);
  url.searchParams.set('fields', CAMPOS_MODELO);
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

/**
 * Situação atual de um modelo na WABA, pelo nome e idioma, que a Meta trata
 * como únicos. Devolve null quando não existe. Sem token ou WABA, nenhuma
 * chamada é feita.
 */
export async function consultarModeloNaMeta(nome: string, idioma: string): Promise<ModeloNaMeta | null> {
  const valores = await valoresEfetivos('whatsapp', ['access_token', 'waba_id', 'api_version']);
  if (!valores.access_token || !valores.waba_id) {
    throw new ErroApi('DADOS_INVALIDOS', 'O token de acesso e a identificação da conta comercial (WABA) precisam estar configurados.');
  }

  const versao = valores.api_version ?? 'v21.0';
  const url = montarUrlModeloPorNome({ versao, wabaId: valores.waba_id, nome });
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
    throw new ErroApi('FALHA_PROVEDOR', 'A Meta não aceitou a consulta do modelo. Confira o token, a conta comercial e a versão da API.');
  }

  const lida = lerPagina(await resposta.json().catch(() => null));
  return lida.modelos.find((modelo) => modelo.nome === nome && modelo.idioma === idioma) ?? null;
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

/** Valor de exemplo de uma variável, só para nomes realmente conhecidos. */
function exemploDa(nome: string): string {
  return Object.hasOwn(EXEMPLOS_VARIAVEIS, nome) ? (EXEMPLOS_VARIAVEIS[nome] as string) : `Exemplo de ${nome}`;
}

/** Parâmetros do corpo na ordem em que aparecem, com um valor de exemplo para cada. */
export function parametrosDeExemplo(textoDoModelo: string): Array<{ nome: string; texto: string }> {
  const nomes = [
    ...new Set(
      [...textoDoModelo.matchAll(/\{\{([^{}]+)\}\}/g)]
        .map((achado) => (achado[1] ?? '').trim())
        .filter((nome) => /^[a-z0-9_]{1,64}$/.test(nome)),
    ),
  ];
  return nomes.map((nome) => ({ nome, texto: exemploDa(nome) }));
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

export type LeituraModeloStatus = { ok: true; nome: string; idioma: string } | { ok: false; motivo: string };

/** Lê nome e idioma de um modelo local para conferir a situação dele na Meta. */
export function lerModeloParaStatus(dados: unknown): LeituraModeloStatus {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return { ok: false, motivo: 'O modelo de mensagem não foi encontrado.' };
  const modelo = dados as { canal?: unknown; meta?: unknown };
  if (modelo.canal !== 'whatsapp') return { ok: false, motivo: 'Só um modelo do canal WhatsApp tem situação na Meta.' };
  if (!modelo.meta || typeof modelo.meta !== 'object' || Array.isArray(modelo.meta)) return { ok: false, motivo: 'O modelo não tem os dados da Meta.' };
  const meta = modelo.meta as Record<string, unknown>;
  const nome = texto(meta.nome, 512);
  const idioma = texto(meta.idioma, 20);
  if (!/^[a-z0-9_]{1,512}$/.test(nome) || !/^[a-z]{2,3}(_[A-Z]{2})?$/.test(idioma)) return { ok: false, motivo: 'O nome ou o idioma do modelo na Meta está inválido.' };
  return { ok: true, nome, idioma };
}

/* Envio de um modelo local para a Meta */

export type TipoBotaoNaMeta = 'resposta_rapida' | 'url' | 'telefone';

export interface BotaoParaMeta {
  tipo: TipoBotaoNaMeta;
  texto: string;
  valor: string;
}

/** O modelo local já conferido, pronto para virar o corpo da criação na Meta. */
export interface ModeloParaCriar {
  nome: string;
  idioma: string;
  categoria: CategoriaNaMeta;
  formato: FormatoParametrosNaMeta;
  cabecalho: string;
  corpo: string;
  rodape: string;
  botoes: BotaoParaMeta[];
  /** Identificador na Meta quando o modelo já existe e vai ser corrigido. */
  idMeta: string | null;
}

export type LeituraModeloParaCriar = { ok: true; modelo: ModeloParaCriar } | { ok: false; motivo: string };

const MAXIMO_CORPO = 1024;
const MAXIMO_CABECALHO = 60;
const MAXIMO_RODAPE = 60;
const MAXIMO_BOTAO = 20;
const MAXIMO_PARAMETROS = 10;

const nomesVariaveis = (valor: string): string[] =>
  [...valor.matchAll(/\{\{([^{}]+)\}\}/g)].map((achado) => (achado[1] ?? '').trim());

const chavesFechadas = (valor: string): boolean => (valor.match(/\{\{/g) ?? []).length === (valor.match(/\}\}/g) ?? []).length;

/**
 * Confere o texto de um componente e devolve o motivo do primeiro problema.
 * No formato nomeado, só entram as variáveis autorizadas do aplicativo (as
 * mesmas dos exemplos); no posicional, elas são numeradas a partir de 1.
 */
function problemaNasVariaveis(valor: string, formato: FormatoParametrosNaMeta, maximo: number): string | null {
  if (!chavesFechadas(valor)) return 'Feche as chaves de todas as variáveis.';
  const nomes = nomesVariaveis(valor);
  if (new Set(nomes).size !== nomes.length) return 'A mesma variável não pode aparecer duas vezes.';
  if (nomes.length > maximo) return `Use no máximo ${maximo} variável(is) neste componente.`;
  for (const nome of nomes) {
    if (formato === 'posicional') {
      if (!/^\d+$/.test(nome)) return 'No formato posicional, use variáveis numeradas: {{1}}, {{2}}...';
    } else if (!Object.hasOwn(EXEMPLOS_VARIAVEIS, nome)) {
      return `Variável não autorizada: {{${nome}}}.`;
    }
  }
  if (formato === 'posicional') {
    const numeros = [...new Set(nomes)].map(Number).sort((a, b) => a - b);
    if (numeros.some((numero, indice) => numero !== indice + 1)) return 'No formato posicional, numere as variáveis em ordem, sem pular: {{1}}, {{2}}...';
  }
  return null;
}

/**
 * Lê o modelo local guardado em `dados_administrativos` antes de enviá-lo à
 * Meta. Repete no servidor as regras do editor: canal, limites, variáveis
 * autorizadas, botões e a estrutura da categoria.
 */
export function lerModeloParaCriar(dados: unknown): LeituraModeloParaCriar {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return { ok: false, motivo: 'O modelo de mensagem não foi encontrado.' };
  const modelo = dados as { canal?: unknown; status?: unknown; texto?: unknown; meta?: unknown };
  if (modelo.canal !== 'whatsapp') return { ok: false, motivo: 'Só um modelo do canal WhatsApp pode ser enviado para a Meta.' };
  if (modelo.status === 'arquivado') return { ok: false, motivo: 'O modelo está arquivado e não pode ser enviado.' };
  if (typeof modelo.texto !== 'string' || !modelo.texto.trim()) return { ok: false, motivo: 'O modelo não tem texto.' };
  if (!modelo.meta || typeof modelo.meta !== 'object' || Array.isArray(modelo.meta)) return { ok: false, motivo: 'O modelo não tem os dados da Meta.' };

  const meta = modelo.meta as Record<string, unknown>;
  const idMeta = texto(meta.idMeta, 200) || null;
  // Reenvio só corrige um modelo que a Meta recusou. Aprovado ou em análise, o conteúdo não é trocado.
  if (idMeta && meta.situacao !== 'recusado') return { ok: false, motivo: 'Este modelo já foi enviado à Meta. Verifique a situação antes de reenviar.' };
  const nome = texto(meta.nome, 512);
  const idioma = texto(meta.idioma, 20);
  if (!/^[a-z0-9_]{1,512}$/.test(nome)) return { ok: false, motivo: 'O nome do modelo na Meta está inválido.' };
  if (!/^[a-z]{2,3}(_[A-Z]{2})?$/.test(idioma)) return { ok: false, motivo: 'O idioma do modelo está inválido.' };
  if (meta.categoria === 'autenticacao') return { ok: false, motivo: 'A categoria Autenticação tem estrutura própria e ainda não é enviada por aqui.' };
  const categoria: CategoriaNaMeta = meta.categoria === 'marketing' ? 'marketing' : 'utilidade';
  const formato: FormatoParametrosNaMeta = meta.formatoParametros === 'posicional' ? 'posicional' : 'nomeado';

  const corpo = modelo.texto.trim();
  if (corpo.length > MAXIMO_CORPO) return { ok: false, motivo: `O texto do modelo passa de ${MAXIMO_CORPO} caracteres.` };
  const cabecalho = texto(meta.cabecalho, MAXIMO_CABECALHO + 1);
  const rodape = texto(meta.rodape, MAXIMO_RODAPE + 1);
  if (cabecalho.length > MAXIMO_CABECALHO) return { ok: false, motivo: `O cabeçalho passa de ${MAXIMO_CABECALHO} caracteres.` };
  if (rodape.length > MAXIMO_RODAPE) return { ok: false, motivo: `O rodapé passa de ${MAXIMO_RODAPE} caracteres.` };

  for (const [rotulo, valor, maximo] of [
    ['texto', corpo, MAXIMO_PARAMETROS],
    ['cabeçalho', cabecalho, 1],
    ['rodapé', rodape, 0],
  ] as const) {
    const problema = problemaNasVariaveis(valor, formato, maximo);
    if (problema) return { ok: false, motivo: rotulo === 'texto' ? problema : `${rotulo[0]?.toUpperCase()}${rotulo.slice(1)}: ${problema}` };
  }

  const botoesBrutos = Array.isArray(meta.botoes) ? meta.botoes : [];
  const botoes: BotaoParaMeta[] = [];
  for (const bruto of botoesBrutos) {
    if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return { ok: false, motivo: 'Um dos botões está em formato inesperado.' };
    const botao = bruto as Record<string, unknown>;
    const tipo = botao.tipo === 'url' ? 'url' : botao.tipo === 'telefone' ? 'telefone' : 'resposta_rapida';
    const textoBotao = texto(botao.texto, MAXIMO_BOTAO + 1);
    const valor = texto(botao.valor, 2000);
    if (!textoBotao) return { ok: false, motivo: 'Todo botão precisa de texto.' };
    if (textoBotao.length > MAXIMO_BOTAO) return { ok: false, motivo: `O texto de cada botão tem no máximo ${MAXIMO_BOTAO} caracteres.` };
    if (nomesVariaveis(valor).length) return { ok: false, motivo: 'O endereço ou telefone do botão não pode ter variável.' };
    if (tipo === 'url' && !/^https:\/\//.test(valor)) return { ok: false, motivo: 'O botão de endereço precisa de um link começando por https://.' };
    if (tipo === 'telefone' && !/^\+?\d{10,15}$/.test(valor.replace(/\D/g, ''))) return { ok: false, motivo: 'O botão de ligação precisa de um telefone com DDD e país.' };
    botoes.push({ tipo, texto: textoBotao, valor });
  }
  if (botoes.filter((b) => b.tipo === 'resposta_rapida').length > 10) return { ok: false, motivo: 'No máximo 10 respostas rápidas.' };
  if (botoes.filter((b) => b.tipo !== 'resposta_rapida').length > 2) return { ok: false, motivo: 'No máximo 2 botões de ação.' };

  return { ok: true, modelo: { nome, idioma, categoria, formato, cabecalho, corpo, rodape, botoes, idMeta } };
}

/** Exemplos de um componente: nomeados com o nome do parâmetro, posicionais em lista. */
function exemploDe(componente: 'header' | 'body', nomes: string[], formato: FormatoParametrosNaMeta): Record<string, unknown> {
  if (formato === 'posicional') {
    const valores = nomes.map(exemploDa);
    return componente === 'header' ? { header_text: valores } : { body_text: [valores] };
  }
  const valores = nomes.map((nome) => ({ param_name: nome, example: exemploDa(nome) }));
  return componente === 'header' ? { header_text_named_params: valores } : { body_text_named_params: valores };
}

/**
 * Corpo da criação na Meta, no formato da documentação oficial: nome, idioma,
 * categoria, formato dos parâmetros e os componentes preenchidos. Os exemplos
 * das variáveis saem do próprio servidor, nunca de um texto digitado.
 */
export function montarCorpoModelo(modelo: ModeloParaCriar): Record<string, unknown> {
  const componentes: Array<Record<string, unknown>> = [];
  if (modelo.cabecalho) {
    const nomes = nomesVariaveis(modelo.cabecalho);
    componentes.push({ type: 'HEADER', format: 'TEXT', text: modelo.cabecalho, ...(nomes.length ? { example: exemploDe('header', nomes, modelo.formato) } : {}) });
  }
  const nomesCorpo = nomesVariaveis(modelo.corpo);
  componentes.push({ type: 'BODY', text: modelo.corpo, ...(nomesCorpo.length ? { example: exemploDe('body', nomesCorpo, modelo.formato) } : {}) });
  if (modelo.rodape) componentes.push({ type: 'FOOTER', text: modelo.rodape });
  if (modelo.botoes.length) {
    componentes.push({
      type: 'BUTTONS',
      buttons: modelo.botoes.map((b) =>
        b.tipo === 'url'
          ? { type: 'URL', text: b.texto, url: b.valor }
          : b.tipo === 'telefone'
            ? { type: 'PHONE_NUMBER', text: b.texto, phone_number: b.valor }
            : { type: 'QUICK_REPLY', text: b.texto },
      ),
    });
  }

  return {
    name: modelo.nome,
    language: modelo.idioma,
    category: modelo.categoria === 'marketing' ? 'MARKETING' : 'UTILITY',
    parameter_format: modelo.formato === 'posicional' ? 'POSITIONAL' : 'NAMED',
    components: componentes,
  };
}

export interface ModeloCriadoNaMeta {
  idMeta: string;
  nome: string;
  idioma: string;
  categoria: CategoriaNaMeta;
  situacao: SituacaoNaMeta;
}

/**
 * Cria o modelo na WABA com as credenciais em vigor. A Meta analisa o conteúdo
 * antes de aprovar; a resposta nasce em análise. O token nunca sai do servidor
 * e a mensagem do provedor não volta ao cliente nem para os logs.
 */
export async function criarModeloNaMeta(modelo: ModeloParaCriar): Promise<ModeloCriadoNaMeta> {
  const valores = await valoresEfetivos('whatsapp', ['access_token', 'waba_id', 'api_version']);
  if (!valores.access_token || !valores.waba_id) {
    throw new ErroApi('DADOS_INVALIDOS', 'O token de acesso e a identificação da conta comercial (WABA) precisam estar configurados.');
  }

  const versao = valores.api_version ?? 'v21.0';
  const url = `https://graph.facebook.com/${encodeURIComponent(versao)}/${encodeURIComponent(valores.waba_id)}/message_templates`;
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${valores.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(montarCorpoModelo(modelo)),
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
  } catch {
    throw new ErroApi('FALHA_PROVEDOR', 'Não foi possível falar com a Meta agora. Confira a rede do servidor e tente de novo.');
  }

  const corpo = (await resposta.json().catch(() => null)) as { id?: unknown; status?: unknown; category?: unknown } | null;
  if (!resposta.ok) {
    // A mensagem do provedor não volta para o cliente nem para os logs.
    throw new ErroApi('FALHA_PROVEDOR', 'A Meta não aceitou o modelo. Confira o nome, o idioma, a categoria e os exemplos das variáveis.');
  }
  const idMeta = texto(corpo?.id, 200);
  if (!idMeta) throw new ErroApi('FALHA_PROVEDOR', 'A Meta devolveu uma resposta inesperada.');

  return {
    idMeta,
    nome: modelo.nome,
    idioma: modelo.idioma,
    categoria: corpo?.category ? traduzirCategoria(corpo.category) : modelo.categoria,
    situacao: traduzirSituacao(corpo?.status),
  };
}

/** Situação real de um template pelo identificador, antes de qualquer correção. */
export async function consultarSituacaoPorId(idMeta: string): Promise<SituacaoNaMeta> {
  const valores = await valoresEfetivos('whatsapp', ['access_token', 'api_version']);
  if (!valores.access_token) {
    throw new ErroApi('DADOS_INVALIDOS', 'O token de acesso do WhatsApp precisa estar configurado.');
  }

  const versao = valores.api_version ?? 'v21.0';
  const url = `https://graph.facebook.com/${encodeURIComponent(versao)}/${encodeURIComponent(idMeta)}?fields=status`;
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
    throw new ErroApi('FALHA_PROVEDOR', 'A Meta não aceitou a consulta do modelo. Confira o token e a versão da API.');
  }

  const corpo = (await resposta.json().catch(() => null)) as { status?: unknown } | null;
  return traduzirSituacao(corpo?.status);
}

/**
 * Corrige um modelo recusado na Meta. Nome e idioma não mudam: só os
 * componentes e a categoria são reenviados, e a Meta analisa de novo. A
 * situação real é conferida antes, para nunca resetar um modelo aprovado.
 */
export async function editarModeloNaMeta(idMeta: string, modelo: ModeloParaCriar): Promise<ModeloCriadoNaMeta> {
  const situacaoAtual = await consultarSituacaoPorId(idMeta);
  if (situacaoAtual !== 'recusado') {
    throw new ErroApi('DADOS_INVALIDOS', 'O modelo não está recusado na Meta agora. Verifique a situação antes de reenviar.');
  }

  const valores = await valoresEfetivos('whatsapp', ['access_token', 'api_version']);
  if (!valores.access_token) {
    throw new ErroApi('DADOS_INVALIDOS', 'O token de acesso do WhatsApp precisa estar configurado.');
  }

  const versao = valores.api_version ?? 'v21.0';
  const url = `https://graph.facebook.com/${encodeURIComponent(versao)}/${encodeURIComponent(idMeta)}`;
  const corpoDoModelo = montarCorpoModelo(modelo);
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${valores.access_token}`, 'Content-Type': 'application/json' },
      // Nome e idioma são imutáveis; o parâmetro de formato foi definido na criação.
      body: JSON.stringify({ category: corpoDoModelo.category, components: corpoDoModelo.components }),
      signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
    });
  } catch {
    throw new ErroApi('FALHA_PROVEDOR', 'Não foi possível falar com a Meta agora. Confira a rede do servidor e tente de novo.');
  }

  const corpo = (await resposta.json().catch(() => null)) as { id?: unknown; status?: unknown; category?: unknown } | null;
  if (!resposta.ok) {
    // A mensagem do provedor não volta para o cliente nem para os logs.
    throw new ErroApi('FALHA_PROVEDOR', 'A Meta não aceitou a correção do modelo. Confira a categoria e os exemplos das variáveis.');
  }

  return {
    idMeta: texto(corpo?.id, 200) || idMeta,
    nome: modelo.nome,
    idioma: modelo.idioma,
    categoria: corpo?.category ? traduzirCategoria(corpo.category) : modelo.categoria,
    situacao: traduzirSituacao(corpo?.status),
  };
}
