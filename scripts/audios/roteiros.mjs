// Leitura dos roteiros e preparação do texto para a narração.
// Funções puras, sem rede e sem disco, para poderem ser testadas.

import { createHash } from 'node:crypto';

/** Linhas de metadado que não são narradas. */
const METADADOS = /^(Duração|Texto da|Questão central|Base:|Exercício|Pergunta|Perguntas|Ao fim|Em seguida|Primeira homilia|Rascunhos|Cadastro|Formato|As citações|Marcação|Estrutura|Bem estar:|Preciso de uma pausa:|Velocidade|Os textos|-\s)/;

/** Pausas marcadas no roteiro e o tempo de cada uma, em segundos. */
export const PAUSAS = { '[pausa longa]': 3, '[pausa]': 1.5 };

/**
 * Separa um arquivo de roteiros em itens. Cada item começa num título
 * "## ID · ..." e termina na linha "---" seguinte.
 */
export function lerRoteiros(markdown) {
  const itens = [];
  for (const bloco of markdown.split(/\n---\n/)) {
    const titulo = bloco.match(/^## (\S+) · (.+)$/m);
    if (!titulo) continue;
    const [, id, descricao] = titulo;
    const partes = descricao.split(' · ').map((p) => p.trim());
    const fala = bloco
      .split('\n')
      .filter((l) => l.trim() && !l.startsWith('#') && !METADADOS.test(l.trim()))
      .join('\n\n')
      .replace(/\*\*/g, '')
      .trim();
    itens.push({ id, titulo: partes.at(-1), rotulo: descricao, texto: fala });
  }
  return itens;
}

/** Troca as marcações de pausa pela marcação que a ElevenLabs entende. */
export function paraNarracao(texto) {
  return texto
    .replace(/\[pausa longa\]/g, '<break time="3.0s" />')
    .replace(/\[pausa\]/g, '<break time="1.5s" />')
    .replace(/\n{2,}/g, '\n\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/** Caracteres cobrados pela ElevenLabs (texto enviado, sem as marcações de pausa). */
export function caracteresCobrados(texto) {
  return paraNarracao(texto).replace(/<break[^>]*\/>/g, '').length;
}

/** Duração estimada, em segundos, a 125 palavras por minuto mais as pausas. */
export function duracaoEstimada(texto) {
  const pausasLongas = (texto.match(/\[pausa longa\]/g) ?? []).length;
  const pausas = (texto.match(/\[pausa\]/g) ?? []).length;
  const palavras = texto.replace(/\[pausa( longa)?\]/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.round((palavras / 125) * 60 + pausas * PAUSAS['[pausa]'] + pausasLongas * PAUSAS['[pausa longa]']);
}

/**
 * Impressão digital de uma geração. Mesmo texto, mesma voz e mesmos ajustes
 * dão a mesma impressão: a automação reaproveita o arquivo e não gasta crédito.
 */
export function impressaoDigital({ texto, vozId, modelo, ajustes }) {
  return createHash('sha256')
    .update(JSON.stringify({ texto: paraNarracao(texto), vozId, modelo, ajustes }))
    .digest('hex')
    .slice(0, 24);
}

/** Identificador estável (formato UUID) derivado do ID do roteiro, para o cadastro não duplicar. */
export function uuidEstavel(semente) {
  const h = createHash('sha256').update(`365-audios:${semente}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
