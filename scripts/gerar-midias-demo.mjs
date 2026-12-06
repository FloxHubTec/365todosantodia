/**
 * Gera as mídias de DEMONSTRAÇÃO do PROMPT 05 (sons ambientes próprios, sem voz, sem obras
 * de terceiros). Usa o Chrome do sistema: Web Audio sintetiza e MediaRecorder grava.
 * Uso: node scripts/gerar-midias-demo.mjs   (grava em public/midias-demo/)
 * As gravações oficiais substituem estes arquivos sem mudar as telas (PD-093).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PASTA = 'public/midias-demo';
const MIDIAS = [
  { nome: 'ambiente-amanhecer', segundos: 64, acorde: [196, 246.94, 293.66, 392], sinos: [587.33, 659.25, 783.99, 880] },
  { nome: 'ambiente-entardecer', segundos: 78, acorde: [174.61, 220, 261.63, 349.23], sinos: [523.25, 587.33, 698.46, 783.99] },
  { nome: 'ambiente-noite', segundos: 48, acorde: [146.83, 185, 220, 293.66], sinos: [440, 493.88, 587.33, 659.25] },
];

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
function gravarDuracao(buf, milissegundos) {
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

mkdirSync(PASTA, { recursive: true });
const navegador = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });

await Promise.all(
  MIDIAS.map(async (m) => {
    const pagina = await navegador.newPage();
    const base64 = await pagina.evaluate(async ({ segundos, acorde, sinos }) => {
      const ctx = new AudioContext({ sampleRate: 48000 });
      const destino = ctx.createMediaStreamDestination();
      const mestre = ctx.createGain();
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.value = 1800;
      mestre.connect(filtro).connect(destino);
      const t0 = ctx.currentTime + 0.1;
      mestre.gain.setValueAtTime(0, t0);
      mestre.gain.linearRampToValueAtTime(0.22, t0 + 4);
      mestre.gain.setValueAtTime(0.22, t0 + segundos - 5);
      mestre.gain.linearRampToValueAtTime(0, t0 + segundos);

      acorde.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const ganho = ctx.createGain();
        ganho.gain.value = 0.16;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.05 + i * 0.03;
        const profundidade = ctx.createGain();
        profundidade.gain.value = 0.08;
        lfo.connect(profundidade).connect(ganho.gain);
        osc.connect(ganho).connect(mestre);
        osc.start(t0);
        lfo.start(t0);
        osc.stop(t0 + segundos);
        lfo.stop(t0 + segundos);
      });

      for (let t = 3, i = 0; t < segundos - 6; t += 6.5, i += 1) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = sinos[(i * 3) % sinos.length];
        const env = ctx.createGain();
        env.gain.setValueAtTime(0, t0 + t);
        env.gain.linearRampToValueAtTime(0.12, t0 + t + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + t + 4.5);
        osc.connect(env).connect(mestre);
        osc.start(t0 + t);
        osc.stop(t0 + t + 4.6);
      }

      const gravador = new MediaRecorder(destino.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 48000 });
      const partes = [];
      gravador.ondataavailable = (e) => partes.push(e.data);
      const fim = new Promise((r) => (gravador.onstop = r));
      gravador.start();
      await new Promise((r) => setTimeout(r, (segundos + 0.4) * 1000));
      gravador.stop();
      await fim;
      const arquivo = await new Blob(partes).arrayBuffer();
      const duracaoMs = (await ctx.decodeAudioData(arquivo.slice(0))).duration * 1000;
      const bytes = new Uint8Array(arquivo);
      let binario = '';
      for (const b of bytes) binario += String.fromCharCode(b);
      return { base64: btoa(binario), duracaoMs };
    }, m);
    const arquivo = gravarDuracao(Buffer.from(base64.base64, 'base64'), base64.duracaoMs);
    writeFileSync(`${PASTA}/${m.nome}.webm`, arquivo);
    console.log(`${m.nome}.webm`, Math.round(arquivo.length / 1024), 'KB', (base64.duracaoMs / 1000).toFixed(2), 's');
  }),
);
await navegador.close();
