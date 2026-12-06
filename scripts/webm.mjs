/** Ajuste do WebM gravado pelo MediaRecorder: grava a duração no cabeçalho (EBML). */

/** Lê um número de tamanho variável do EBML (formato do WebM). */
function lerVint(buf, pos, manterMarcador) {
  const primeiro = buf[pos];
  let tamanho = 1;
  while (tamanho <= 8 && !(primeiro & (0x80 >> (tamanho - 1)))) tamanho += 1;
  let valor = manterMarcador ? primeiro : primeiro & (0xff >> tamanho);
  for (let i = 1; i < tamanho; i += 1) valor = valor * 256 + buf[pos + i];
  return { valor, tamanho };
}

/**
 * O MediaRecorder grava WebM sem duração, e o navegador passa a informar duração infinita.
 * Insere o elemento Duration (0x4489) dentro de Info (0x1549A966), em milissegundos.
 */
export function gravarDuracao(buf, milissegundos) {
  const cabecalho = lerVint(buf, 0, true);
  const tamCabecalho = lerVint(buf, cabecalho.tamanho, false);
  let pos = cabecalho.tamanho + tamCabecalho.tamanho + tamCabecalho.valor;
  const segmento = lerVint(buf, pos, true);
  if (segmento.valor !== 0x18538067) throw new Error('Segmento WebM não encontrado.');
  pos += segmento.tamanho + lerVint(buf, pos + segmento.tamanho, false).tamanho;
  for (;;) {
    const id = lerVint(buf, pos, true);
    const tam = lerVint(buf, pos + id.tamanho, false);
    const inicioDados = pos + id.tamanho + tam.tamanho;
    if (id.valor === 0x1549a966) {
      const dados = buf.subarray(inicioDados, inicioDados + tam.valor);
      const duracao = Buffer.alloc(11);
      duracao.writeUInt16BE(0x4489, 0);
      duracao[2] = 0x88;
      duracao.writeDoubleBE(milissegundos, 3);
      const novoTamanho = dados.length + duracao.length;
      const vint = Buffer.alloc(8);
      vint[0] = 0x01;
      vint.writeUIntBE(novoTamanho, 2, 6);
      return Buffer.concat([buf.subarray(0, pos), buf.subarray(pos, pos + id.tamanho), vint, dados, duracao, buf.subarray(inicioDados + tam.valor)]);
    }
    if (id.valor === 0x1f43b675) throw new Error('Info não encontrado antes dos dados.');
    pos = inicioDados + tam.valor;
  }
}

