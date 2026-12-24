/**
 * Importação do Evangelho do dia a partir da liturgia diária da Canção Nova.
 *
 * Decisão da responsável (20/12/2026): o Evangelho é alimentado no próprio
 * aplicativo a partir de liturgia.cancaonova.com, com o crédito da fonte em cada
 * texto. A importação só preenche data, título litúrgico, referência, texto e
 * fonte; a reflexão e o áudio cadastrados no Admin Editorial são preservados.
 */
import { clienteServidor } from './clienteServidor';

export const FONTE_LITURGIA = 'Liturgia diária Canção Nova';
const URL_LITURGIA = 'https://liturgia.cancaonova.com/pb/';

export interface LiturgiaDoDia {
  titulo: string | null;
  referencia: string;
  texto: string[];
}

const ENTIDADES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú',
  agrave: 'à', Agrave: 'À', acirc: 'â', ecirc: 'ê', ocirc: 'ô', Acirc: 'Â', Ecirc: 'Ê', Ocirc: 'Ô',
  atilde: 'ã', otilde: 'õ', Atilde: 'Ã', Otilde: 'Õ', ccedil: 'ç', Ccedil: 'Ç', uuml: 'ü',
  ordf: 'ª', ordm: 'º', laquo: '«', raquo: '»', ldquo: '"', rdquo: '"', lsquo: "'", rsquo: "'",
  hellip: '...', mdash: '—', ndash: '–',
};

function decodificar(html: string): string {
  return html.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (inteiro, nome: string) => {
    if (nome[0] === '#') {
      const codigo = nome[1]?.toLowerCase() === 'x' ? parseInt(nome.slice(2), 16) : parseInt(nome.slice(1), 10);
      return Number.isFinite(codigo) ? String.fromCodePoint(codigo) : inteiro;
    }
    return ENTIDADES[nome] ?? inteiro;
  });
}

/** Texto limpo de um trecho HTML, sem travessões (regra de escrita do app). */
function textoLimpo(html: string): string {
  return decodificar(html.replace(/<[^>]+>/g, ' '))
    .replace(/^\s*[—–-]\s*/, '')
    .replace(/\s+[—–]\s+/g, ', ')
    .replace(/[—–]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Lê a página da liturgia e devolve o Evangelho. Null quando a estrutura não for reconhecida. */
export function extrairEvangelho(html: string): LiturgiaDoDia | null {
  const tituloBruto = /<h1 class="entry-title">([\s\S]*?)<\/h1>/.exec(html)?.[1];
  const titulo = tituloBruto ? textoLimpo(tituloBruto) || null : null;

  // As leituras ficam em abas #liturgia-N; o Evangelho é a aba com o cabeçalho "Evangelho (ref)".
  const abas = [...html.matchAll(/<div id="liturgia-\d+" class="tab-pane[^"]*">/g)].map((m) => {
    const resto = html.slice((m.index ?? 0) + m[0].length).replace(/<div class="embeds-audio">[\s\S]*?<\/div>/g, '');
    const fim = resto.indexOf('</div>');
    return fim < 0 ? resto : resto.slice(0, fim);
  });
  const aba = abas.find((a) => /Evangelho/.test(decodificar(a)) && /\([^)]+\)/.test(a));
  if (!aba) return null;

  const paragrafos = [...aba.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)]
    .map((p) => (p[1] ?? '').replace(/<strong>(?:\s|&nbsp;|&#160;)*\d+[a-z]?(?:\s|&nbsp;|&#160;)*<\/strong>/gi, ' '))
    .filter((p) => !/<iframe/i.test(p));
  const indiceCabecalho = paragrafos.findIndex((p) => /Evangelho/.test(decodificar(p)) && /\([^)]+\)/.test(p));
  if (indiceCabecalho < 0) return null;
  const referencia = /\(([^)]+)\)/.exec(textoLimpo(paragrafos[indiceCabecalho] ?? ''))?.[1]?.trim();
  const texto = paragrafos.slice(indiceCabecalho + 1).map(textoLimpo).filter(Boolean);
  if (!referencia || texto.length === 0) return null;
  return { titulo, referencia, texto };
}

/** Data civil (AAAA-MM-DD) no fuso do produto, deslocada em dias. */
export function dataRecife(deslocamentoDias = 0, base = new Date()): string {
  const d = new Date(base.getTime() + deslocamentoDias * 86_400_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Recife', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

async function baixar(url: string): Promise<string> {
  const resposta = await fetch(url, { headers: { 'user-agent': '365TodoSantoDia/1.0' }, signal: AbortSignal.timeout(15_000) });
  if (!resposta.ok) throw new Error(`liturgia ${resposta.status}`);
  return resposta.text();
}

/** Endereços por data a partir do calendário da página (links com sDia, sMes e sAno). */
export function enderecosDoCalendario(html: string): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const m of html.matchAll(/href="(https:\/\/liturgia\.cancaonova\.com\/pb\/[^"]*\?sDia=(\d+)&(?:amp;)?sMes=(\d+)&(?:amp;)?sAno=(\d+))"/g)) {
    const [, url = '', dia = '', mes = '', ano = ''] = m;
    const data = `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
    if (!mapa.has(data)) mapa.set(data, decodificar(url));
  }
  return mapa;
}

/** Assinatura do Evangelho: EVANGELHO_AUTOR_ID ou, sem ele, o autor ativo chamado Padre Alex (ou Allex). */
async function autorDaAssinatura(banco: ReturnType<typeof clienteServidor>): Promise<string | null> {
  if (process.env.EVANGELHO_AUTOR_ID) return process.env.EVANGELHO_AUTOR_ID;
  const { data } = await banco.from('autores').select('id, nome').ilike('nome', 'Padre Al%x%').limit(1);
  return (data?.[0]?.id as string | undefined) ?? null;
}

/** Importa o Evangelho de hoje e dos próximos dias. Devolve as datas importadas e as que falharam. */
export async function importarLiturgia(dias = 7): Promise<{ importadas: string[]; falhas: string[] }> {
  const banco = clienteServidor();
  const importadas: string[] = [];
  const falhas: string[] = [];
  const autorId = await autorDaAssinatura(banco);
  const inicial = await baixar(URL_LITURGIA);
  const enderecos = enderecosDoCalendario(inicial);
  for (let i = 0; i < dias; i++) {
    const data = dataRecife(i);
    const endereco = enderecos.get(data);
    if (!endereco) continue; // Fora do calendário publicado; a próxima rodada tenta de novo.
    try {
      const evangelho = extrairEvangelho(await baixar(endereco));
      if (!evangelho) throw new Error('estrutura');
      const { error } = await banco.from('evangelhos').upsert(
        {
          data,
          tempo_liturgico: evangelho.titulo,
          referencia: evangelho.referencia,
          texto: evangelho.texto,
          fonte: FONTE_LITURGIA,
          // Assinatura do Padre Alex (id do autor no ambiente do servidor), com a Canção Nova como referência.
          ...(autorId ? { autor_id: autorId } : {}),
          demonstrativo: false,
          atualizado_em: new Date().toISOString(),
        },
        { onConflict: 'data' },
      );
      if (error) throw error;
      importadas.push(data);
    } catch {
      falhas.push(data);
    }
  }
  return { importadas, falhas };
}
