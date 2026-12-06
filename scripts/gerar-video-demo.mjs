/**
 * Gera o VÍDEO de demonstração do PROMPT 06: imagem própria (um nascer do sol desenhado em
 * canvas), trilha instrumental sintetizada, sem voz e sem obras de terceiros. Também grava
 * a legenda em WebVTT, que descreve o que se ouve (não há fala).
 * Uso: node scripts/gerar-video-demo.mjs   (grava em public/midias-demo/)
 * Os vídeos oficiais substituem este arquivo sem mudar as telas (PD-093).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { gravarDuracao } from './webm.mjs';

const PASTA = 'public/midias-demo';
const SEGUNDOS = 36;

mkdirSync(PASTA, { recursive: true });
const navegador = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const pagina = await navegador.newPage();
const resultado = await pagina.evaluate(async (segundos) => {
  const largura = 640;
  const altura = 360;
  const tela = document.createElement('canvas');
  tela.width = largura;
  tela.height = altura;
  document.body.append(tela);
  const g = tela.getContext('2d');

  const ctx = new AudioContext({ sampleRate: 48000 });
  const destino = ctx.createMediaStreamDestination();
  const mestre = ctx.createGain();
  mestre.connect(destino);
  const t0 = ctx.currentTime + 0.1;
  mestre.gain.setValueAtTime(0, t0);
  mestre.gain.linearRampToValueAtTime(0.18, t0 + 3);
  mestre.gain.setValueAtTime(0.18, t0 + segundos - 4);
  mestre.gain.linearRampToValueAtTime(0, t0 + segundos);
  [196, 246.94, 293.66].forEach((freq) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const ganho = ctx.createGain();
    ganho.gain.value = 0.2;
    osc.connect(ganho).connect(mestre);
    osc.start(t0);
    osc.stop(t0 + segundos);
  });

  const inicio = performance.now();
  const desenhar = () => {
    const t = Math.min((performance.now() - inicio) / 1000, segundos);
    const p = t / segundos;
    const ceu = g.createLinearGradient(0, 0, 0, altura);
    ceu.addColorStop(0, `hsl(${215 - p * 25} 35% ${18 + p * 20}%)`);
    ceu.addColorStop(1, `hsl(${30 + p * 8} 45% ${30 + p * 25}%)`);
    g.fillStyle = ceu;
    g.fillRect(0, 0, largura, altura);
    // Sol subindo devagar atrás do horizonte.
    g.fillStyle = 'hsl(42 70% 70%)';
    g.beginPath();
    g.arc(largura * 0.72, altura * (0.95 - p * 0.35), 38, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'hsl(150 22% 16%)';
    g.fillRect(0, altura * 0.78, largura, altura * 0.22);
    g.fillStyle = 'hsl(40 40% 94%)';
    g.font = '600 30px Georgia, serif';
    g.fillText('Escola da Vida', 40, 70);
    g.font = '18px Arial, sans-serif';
    g.fillText('Vídeo de demonstração, sem narração', 40, 102);
    g.font = '16px Arial, sans-serif';
    g.fillText(`${Math.floor(t)} s`, 40, altura - 24);
    if (t < segundos) requestAnimationFrame(desenhar);
  };
  desenhar();

  const fluxo = new MediaStream([...tela.captureStream(24).getVideoTracks(), ...destino.stream.getAudioTracks()]);
  const gravador = new MediaRecorder(fluxo, { mimeType: 'video/webm;codecs=vp8,opus', videoBitsPerSecond: 350_000, audioBitsPerSecond: 48_000 });
  const partes = [];
  gravador.ondataavailable = (e) => partes.push(e.data);
  const fim = new Promise((r) => (gravador.onstop = r));
  gravador.start();
  await new Promise((r) => setTimeout(r, (segundos + 0.3) * 1000));
  gravador.stop();
  await fim;
  const bytes = new Uint8Array(await new Blob(partes).arrayBuffer());
  let binario = '';
  for (const b of bytes) binario += String.fromCharCode(b);
  return { base64: btoa(binario), duracaoMs: (performance.now() - inicio) };
}, SEGUNDOS);
await navegador.close();

const arquivo = gravarDuracao(Buffer.from(resultado.base64, 'base64'), SEGUNDOS * 1000);
writeFileSync(`${PASTA}/video-escola-demo.webm`, arquivo);
console.log('video-escola-demo.webm', Math.round(arquivo.length / 1024), 'KB');

const legenda = `WEBVTT

00:00:00.000 --> 00:00:06.000
[Música instrumental suave]

00:00:06.000 --> 00:00:16.000
Vídeo de demonstração da Escola da Vida, sem narração.

00:00:16.000 --> 00:00:28.000
As aulas oficiais terão fala e legenda completa.

00:00:28.000 --> 00:00:36.000
[A música termina devagar]
`;
writeFileSync(`${PASTA}/video-escola-demo.pt-BR.vtt`, legenda);
console.log('video-escola-demo.pt-BR.vtt');
