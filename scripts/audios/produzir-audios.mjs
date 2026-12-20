#!/usr/bin/env node
// Produção dos áudios do 365 Todo Santo Dia: roteiro, narração na ElevenLabs,
// trilha de fundo, volume padronizado, envio ao armazenamento e cadastro como rascunho.
//
// Uso:
//   node scripts/audios/produzir-audios.mjs estimar  <roteiros.md...>
//   node scripts/audios/produzir-audios.mjs gerar    <roteiros.md...> --ids FM-01 [--simular] [--confirmar]
//   node scripts/audios/produzir-audios.mjs publicar <roteiros.md...> --ids FM-01
//
// Segredos só por variável de ambiente (nunca no código): ELEVENLABS_API_KEY,
// ELEVENLABS_VOZ_ID, AUDIOS_TRILHA, SUPABASE_URL, SUPABASE_ANON_KEY,
// SERVIDOR_URL, EDITOR_EMAIL, EDITOR_SENHA. Instruções em scripts/audios/LEIA-ME.md.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { caracteresCobrados, duracaoEstimada, impressaoDigital, lerRoteiros, paraNarracao, uuidEstavel } from './roteiros.mjs';
import { destinoDoRoteiro } from './catalogo.mjs';

const MODELO = 'eleven_multilingual_v2';
// Voz pausada para o público idoso: estável, fiel ao timbre, um pouco mais lenta.
const AJUSTES = { stability: 0.6, similarity_boost: 0.85, style: 0.1, use_speaker_boost: true, speed: 0.92 };
// Mixagem: 3 s de trilha antes da voz, 4 s depois, trilha a -24 dB e abaixando mais quando há fala,
// volume final em -16 LUFS (padrão de podcast) e pico em -1,5 dBTP.
const MIX = { antes: 3, depois: 4, trilhaDb: -24, lufs: -16, pico: -1.5, versao: 1 };

const PASTA = resolve(process.env.AUDIOS_PASTA ?? 'producao-audios');
const MANIFESTO = join(PASTA, 'manifesto.json');

function argumentos(argv) {
  const [comando, ...resto] = argv;
  const arquivos = [];
  const opcoes = { ids: null, simular: false, confirmar: false };
  for (let i = 0; i < resto.length; i++) {
    const a = resto[i];
    if (a === '--ids') opcoes.ids = resto[++i].split(',').map((s) => s.trim());
    else if (a === '--simular') opcoes.simular = true;
    else if (a === '--confirmar') opcoes.confirmar = true;
    else arquivos.push(a);
  }
  return { comando, arquivos, opcoes };
}

const lerManifesto = () => (existsSync(MANIFESTO) ? JSON.parse(readFileSync(MANIFESTO, 'utf8')) : { narracoes: {}, finais: {}, publicados: {} });
const gravarManifesto = (m) => writeFileSync(MANIFESTO, JSON.stringify(m, null, 2));
const minutos = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const hashArquivo = (caminho) => createHash('sha256').update(readFileSync(caminho)).digest('hex').slice(0, 16);

function carregar(arquivos, ids) {
  const todos = arquivos.flatMap((a) => lerRoteiros(readFileSync(a, 'utf8')));
  const repetidos = todos.map((r) => r.id).filter((id, i, l) => l.indexOf(id) !== i);
  if (repetidos.length) throw new Error(`IDs repetidos nos roteiros: ${repetidos.join(', ')}`);
  if (!ids) return todos;
  const faltam = ids.filter((id) => !todos.some((r) => r.id === id));
  if (faltam.length) throw new Error(`Roteiros não encontrados: ${faltam.join(', ')}`);
  return todos.filter((r) => ids.includes(r.id));
}

function exigir(nome) {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Defina a variável de ambiente ${nome}.`);
  return valor;
}

async function saldoElevenLabs() {
  const chave = process.env.ELEVENLABS_API_KEY;
  if (!chave) return null;
  const r = await fetch('https://api.elevenlabs.io/v1/user/subscription', { headers: { 'xi-api-key': chave } });
  if (!r.ok) throw new Error(`ElevenLabs recusou a consulta de saldo (${r.status}).`);
  const s = await r.json();
  return { usados: s.character_count, limite: s.character_limit, renova: s.next_character_count_reset_unix };
}

async function estimar(roteiros) {
  const m = lerManifesto();
  const vozId = process.env.ELEVENLABS_VOZ_ID ?? 'voz-ainda-nao-definida';
  let total = 0;
  for (const r of roteiros) {
    const impressao = impressaoDigital({ texto: r.texto, vozId, modelo: MODELO, ajustes: AJUSTES });
    const pronto = Boolean(m.narracoes[impressao]);
    const chars = caracteresCobrados(r.texto);
    if (!pronto) total += chars;
    console.log(`${r.id.padEnd(10)} ${minutos(duracaoEstimada(r.texto)).padStart(5)}  ${String(chars).padStart(5)} caracteres  ${pronto ? 'já gerado' : ''}`);
  }
  console.log(`\n${roteiros.length} roteiros. Caracteres a gastar: ${total}.`);
  const saldo = await saldoElevenLabs();
  if (saldo) console.log(`Saldo ElevenLabs: ${saldo.limite - saldo.usados} de ${saldo.limite} caracteres.`);
  return total;
}

async function narrar(r, vozId, destino) {
  const resposta = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(vozId)}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': exigir('ELEVENLABS_API_KEY'), 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text: paraNarracao(r.texto), model_id: MODELO, voice_settings: AJUSTES }),
  });
  if (!resposta.ok) throw new Error(`ElevenLabs recusou ${r.id} (${resposta.status}): ${(await resposta.text()).slice(0, 200)}`);
  writeFileSync(destino, Buffer.from(await resposta.arrayBuffer()));
}

/** Narração de teste, sem rede e sem crédito: um tom suave com a duração estimada. */
function narrarSimulado(r, destino) {
  const s = Math.max(5, duracaoEstimada(r.texto));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `sine=frequency=180:duration=${s}`, '-af', 'volume=-12dB', '-ar', '44100', '-b:a', '128k', destino]);
}

function duracaoDoArquivo(caminho) {
  return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', caminho]).toString().trim());
}

/** Junta voz e trilha, abaixa a trilha durante a fala e padroniza o volume. */
export function mixar(voz, trilha, destino) {
  const total = duracaoDoArquivo(voz) + MIX.antes + MIX.depois;
  const atraso = MIX.antes * 1000;
  const filtro = [
    `[0:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${atraso}|${atraso},apad=whole_dur=${total.toFixed(2)},asplit=2[voz][chave]`,
    `[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=${MIX.trilhaDb}dB,atrim=0:${total.toFixed(2)}[trilha]`,
    '[trilha][chave]sidechaincompress=threshold=0.02:ratio=3:attack=30:release=600[fundo]',
    `[voz][fundo]amix=inputs=2:duration=first:normalize=0,afade=t=in:d=2,afade=t=out:st=${(total - 3).toFixed(2)}:d=3,loudnorm=I=${MIX.lufs}:TP=${MIX.pico}:LRA=11[saida]`,
  ].join(';');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', voz, '-stream_loop', '-1', '-i', trilha, '-filter_complex', filtro, '-map', '[saida]', '-ar', '44100', '-b:a', '128k', destino]);
  return Math.round(duracaoDoArquivo(destino));
}

async function gerar(roteiros, { simular, confirmar }) {
  const trilha = simular && !process.env.AUDIOS_TRILHA ? null : exigir('AUDIOS_TRILHA');
  const vozId = simular ? 'simulada' : exigir('ELEVENLABS_VOZ_ID');
  const aGastar = simular ? 0 : await estimar(roteiros);
  if (!simular && aGastar > 0 && !confirmar) {
    console.log('\nNada foi gerado. Confira a estimativa e repita com --confirmar para gastar os créditos.');
    return;
  }
  for (const sub of ['narracao', 'final']) mkdirSync(join(PASTA, sub), { recursive: true });
  const m = lerManifesto();
  const trilhaArquivo = trilha ?? join(PASTA, 'trilha-simulada.mp3');
  if (!trilha && !existsSync(trilhaArquivo)) {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anoisesrc=color=pink:duration=30:amplitude=0.3', '-af', 'lowpass=f=800', trilhaArquivo]);
  }
  const trilhaHash = hashArquivo(trilhaArquivo);

  for (const r of roteiros) {
    const impressao = impressaoDigital({ texto: r.texto, vozId, modelo: MODELO, ajustes: AJUSTES });
    const narracao = join(PASTA, 'narracao', `${impressao}.mp3`);
    if (m.narracoes[impressao] && existsSync(narracao)) {
      console.log(`${r.id}: narração reaproveitada, sem gastar crédito.`);
    } else {
      if (simular) narrarSimulado(r, narracao);
      else await narrar(r, vozId, narracao);
      m.narracoes[impressao] = { id: r.id, vozId, modelo: MODELO, caracteres: caracteresCobrados(r.texto), em: new Date().toISOString(), simulada: simular };
      gravarManifesto(m);
      console.log(`${r.id}: narração ${simular ? 'simulada' : 'gerada'}.`);
    }
    const chaveFinal = `${impressao}-${trilhaHash}-mix${MIX.versao}`;
    const final = join(PASTA, 'final', `${r.id}.mp3`);
    if (m.finais[r.id]?.chave !== chaveFinal || !existsSync(final)) {
      const duracao = mixar(narracao, trilhaArquivo, final);
      m.finais[r.id] = { chave: chaveFinal, arquivo: basename(final), duracao, titulo: r.titulo, simulada: simular };
      gravarManifesto(m);
    }
    const d = m.finais[r.id].duracao;
    const fala = d - MIX.antes - MIX.depois;
    const fora = r.id !== 'BV-01' && (fala < 90 || fala > 150) ? '  fora da faixa de 1:30 a 2:30' : '';
    console.log(`${r.id}: pronto em ${final} (${minutos(d)})${fora}`);
  }
}

/** Descrição curta para o painel: a primeira frase do roteiro, sem marcações de pausa. */
export function descricaoDoRoteiro(texto) {
  const limpo = texto.replace(/\[pausa( longa)?\]/g, ' ').replace(/\s+/g, ' ').trim();
  const frase = limpo.match(/^.{10,}?[.?!](\s|$)/)?.[0] ?? limpo;
  return frase.length > 160 ? `${frase.slice(0, 157).trimEnd()}...` : frase.trim();
}

async function publicar(roteiros) {
  const m = lerManifesto();
  const supabase = exigir('SUPABASE_URL').replace(/\/$/, '');
  const anon = exigir('SUPABASE_ANON_KEY');
  const servidor = exigir('SERVIDOR_URL').replace(/\/$/, '');

  const login = await fetch(`${supabase}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: anon, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: exigir('EDITOR_EMAIL'), password: exigir('EDITOR_SENHA') }),
  });
  if (!login.ok) throw new Error('Não foi possível entrar com a conta editorial.');
  const { access_token: token } = await login.json();
  const autorizacao = { Authorization: `Bearer ${token}` };

  const cat = await fetch(`${supabase}/rest/v1/categorias?select=id,modulo,slug`, { headers: { apikey: anon, ...autorizacao } });
  if (!cat.ok) throw new Error('Não foi possível ler as categorias.');
  const categorias = await cat.json();

  const escrever = async (entidade, dados) => {
    const r = await fetch(`${servidor}/api/escrita`, { method: 'POST', headers: { ...autorizacao, 'Content-Type': 'application/json' }, body: JSON.stringify({ entidade, dados }) });
    if (!r.ok) throw new Error(`Falha ao salvar ${entidade} (${r.status}): ${(await r.text()).slice(0, 200)}`);
  };

  for (const r of roteiros) {
    const final = m.finais[r.id];
    if (!final) { console.log(`${r.id}: gere o áudio antes de publicar.`); continue; }
    if (final.simulada) { console.log(`${r.id}: áudio simulado, não é publicado.`); continue; }
    if (m.publicados[r.id]?.chave === final.chave) { console.log(`${r.id}: já cadastrado, nada a fazer.`); continue; }

    const destino = destinoDoRoteiro(r.id);
    const categoria = categorias.find((c) => c.modulo === destino.modulo && c.slug === destino.slug);
    if (!categoria) throw new Error(`${r.id}: categoria ${destino.modulo}/${destino.slug} não existe no banco.`);

    const midiaId = uuidEstavel(`midia:${r.id}`);
    const conteudoId = uuidEstavel(`conteudo:${r.id}`);
    const versao = (m.publicados[r.id]?.versao ?? 0) + 1;
    const caminhoLocal = join(PASTA, 'final', final.arquivo);
    const bytes = readFileSync(caminhoLocal);

    const formulario = new FormData();
    formulario.set('arquivo', new File([bytes], `${r.id}.mp3`, { type: 'audio/mpeg' }));
    formulario.set('midiaId', midiaId);
    formulario.set('versao', String(versao));
    const envio = await fetch(`${servidor}/api/midias/upload`, { method: 'POST', headers: autorizacao, body: formulario });
    if (!envio.ok) throw new Error(`${r.id}: falha no envio do arquivo (${envio.status}).`);
    const { caminho } = await envio.json();

    await escrever('midia', {
      id: midiaId, tipo: 'audio', nome: `${r.id} ${r.titulo}`, formato: 'audio/mpeg', tamanhoBytes: bytes.length,
      duracaoSegundos: final.duracao, url: caminho, origem: 'ElevenLabs, voz autorizada do Padre Alex',
      direitos: 'Voz autorizada; trilha com licença comercial', autor: 'Padre Alex', versao, status: 'ativo',
    });
    await escrever('conteudo', {
      id: conteudoId, titulo: r.titulo, descricao: descricaoDoRoteiro(r.texto), autorId: process.env.AUDIOS_AUTOR_ID ?? null, categoriaId: categoria.id, tipoMidia: 'audio', midiaId,
      duracaoSegundos: final.duracao, bibliotecas: destino.bibliotecas, espacos: destino.espacos ?? [],
      somenteEmColecao: destino.somenteEmColecao ?? false, classificacaoTemporal: destino.classificacaoTemporal ?? 'atemporal',
      dataEspecifica: destino.dataEspecifica ?? null, statusEditorial: 'rascunho', palavrasChave: [r.id],
    });
    m.publicados[r.id] = { chave: final.chave, versao, midiaId, conteudoId, em: new Date().toISOString() };
    gravarManifesto(m);
    console.log(`${r.id}: enviado e cadastrado como rascunho.`);
  }
}

async function principal() {
  const { comando, arquivos, opcoes } = argumentos(process.argv.slice(2));
  if (!['estimar', 'gerar', 'publicar'].includes(comando) || !arquivos.length) {
    console.log('Uso: produzir-audios.mjs estimar|gerar|publicar <roteiros.md...> [--ids A,B] [--simular] [--confirmar]');
    process.exitCode = 1;
    return;
  }
  mkdirSync(PASTA, { recursive: true });
  const roteiros = carregar(arquivos, opcoes.ids);
  if (comando === 'estimar') await estimar(roteiros);
  if (comando === 'gerar') await gerar(roteiros, opcoes);
  if (comando === 'publicar') await publicar(roteiros);
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  principal().catch((e) => { console.error(e.message); process.exitCode = 1; });
}
