import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Captions, CaptionsOff, Maximize, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { Alerta } from '@/components/ui/Alerta';
import { Botao } from '@/components/ui/Botao';
import { Carregando } from '@/components/ui/Carregando';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { useOrigemArquivo } from '@/hooks/useOrigemArquivo';
import { registrarOcorrencia } from '@/services/diagnostico';
import { atingiuConclusao } from '@/services/uso';
import type { Conteudo } from '@/types';
import { BarraProgressoAudio } from './BarraProgressoAudio';
import { SALTO_SEGUNDOS, usePlayer, VELOCIDADES } from './ProvedorPlayer';

type Situacao = 'parado' | 'carregando' | 'tocando' | 'pausado' | 'erro';
const INTERVALO_SALVAR_MS = 5000;
const textoVelocidade = (v: number) => `${String(v).replace('.', ',')}x`;
const botaoSecundario = 'flex toque-minimo flex-col items-center gap-1 rounded-medio px-2 text-legenda font-semibold text-texto foco-visivel pressionavel hover:bg-card-selecionado';

/**
 * Player de vídeo gravado (DESIGN_SYSTEM 10.2, DT-051). Controles próprios, grandes e com
 * texto; legenda quando cadastrada; tela cheia quando o navegador permite. Nunca começa
 * sozinho, guarda a posição como o áudio e avisa o provedor central para não tocar junto
 * com um áudio. Sem transmissão ao vivo e sem servidor de mídia.
 */
export function PlayerVideo({ conteudo: c }: { conteudo: Conteudo }) {
  const player = usePlayer();
  const biblioteca = useBibliotecaPessoal();
  const { estado: conexao } = useConexao();
  const { titularId, assinatura } = useSessao();
  const idVelocidade = useId();
  const idVolume = useId();
  const video = useRef<HTMLVideoElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const salvo = biblioteca.progresso.get(c.id);
  const inicio = salvo && !salvo.concluidoEm && salvo.posicaoSegundos < salvo.duracaoSegundos - 3 ? salvo.posicaoSegundos : 0;
  const [situacao, setSituacao] = useState<Situacao>('parado');
  const [posicao, setPosicao] = useState(inicio);
  const [duracao, setDuracao] = useState(c.duracaoSegundos ?? 0);
  const [velocidade, setVelocidade] = useState(1);
  const [volume, setVolume] = useState(1);
  const [mudo, setMudo] = useState(false);
  const [legendas, setLegendas] = useState(c.legendas.length > 0);
  const [terminou, setTerminou] = useState(false);
  const [telaCheiaPossivel, setTelaCheiaPossivel] = useState(false);
  const local = biblioteca.arquivoLocal(c.id);
  const arquivo = useOrigemArquivo(local ? null : c.id, local ?? c.arquivoUrl);
  const origem = arquivo.url;
  const semInternet = !local && conexao === 'offline';

  // Referências lidas pelos ouvintes do elemento de vídeo.
  const ref = useRef({ biblioteca, salvo, ultimoSalvo: 0, inicio, liberar: null as null | (() => void) });
  useEffect(() => {
    ref.current.biblioteca = biblioteca;
    ref.current.salvo = salvo;
  }, [biblioteca, salvo]);

  const salvar = useCallback(
    (concluiu = false) => {
      const el = video.current;
      if (!el) return;
      const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : (c.duracaoSegundos ?? 0);
      if (!concluiu && el.currentTime <= 0) return;
      const anterior = ref.current.salvo;
      const agora = new Date().toISOString();
      ref.current.ultimoSalvo = Date.now();
      ref.current.biblioteca.salvarProgresso({
        conteudoId: c.id,
        posicaoSegundos: concluiu ? 0 : Math.floor(el.currentTime),
        duracaoSegundos: Math.round(total),
        iniciadoEm: anterior?.iniciadoEm ?? agora,
        atualizadoEm: agora,
        concluidoEm: anterior?.concluidoEm ?? (concluiu || atingiuConclusao(el.currentTime, total) ? agora : null),
      });
    },
    [c.id, c.duracaoSegundos],
  );

  useEffect(() => {
    const el = video.current;
    if (!el) return undefined;
    setTelaCheiaPossivel(Boolean(document.fullscreenEnabled) || 'webkitEnterFullscreen' in el);
    let posicionado = false;
    const posicionar = () => {
      if (posicionado) return;
      posicionado = true;
      if (ref.current.inicio > 0) el.currentTime = ref.current.inicio;
    };
    const ouvintes: Array<[string, () => void]> = [
      [
        'loadedmetadata',
        () => {
          if (Number.isFinite(el.duration)) setDuracao(el.duration);
          posicionar();
        },
      ],
      [
        'timeupdate',
        () => {
          setPosicao(el.currentTime);
          if (!el.paused && Date.now() - ref.current.ultimoSalvo >= INTERVALO_SALVAR_MS) salvar();
        },
      ],
      ['playing', () => setSituacao('tocando')],
      ['waiting', () => setSituacao('carregando')],
      [
        'pause',
        () => {
          setSituacao((s) => (s === 'erro' ? s : 'pausado'));
          if (!el.ended) salvar();
        },
      ],
      [
        'ended',
        () => {
          setTerminou(true);
          setSituacao('pausado');
          salvar(true);
        },
      ],
      [
        'error',
        () => {
          if (!el.getAttribute('src')) return;
          setSituacao('erro');
          const assinanteId = titularId;
          if (assinanteId) registrarOcorrencia({ tipo: 'falha_reproducao', assinanteId, planoId: assinatura?.planoId ?? null, conteudoId: c.id, codigo: `video_${el.error?.code ?? 'desconhecido'}` });
        },
      ],
    ];
    ouvintes.forEach(([evento, f]) => el.addEventListener(evento, f));
    const atual = ref.current;
    return () => {
      ouvintes.forEach(([evento, f]) => el.removeEventListener(evento, f));
      if (!el.paused) el.pause();
      atual.liberar?.();
    };
  }, [salvar, c.id, titularId, assinatura]);

  // Legendas: mostradas ou ocultas sem recarregar o vídeo.
  useEffect(() => mostrarLegendas(video.current, legendas), [legendas, situacao]);

  const tocar = () => {
    const el = video.current;
    if (!el) return;
    ref.current.liberar?.();
    ref.current.liberar = player.assumirVideo(() => video.current?.pause());
    if (terminou) {
      el.currentTime = 0;
      setTerminou(false);
    } else if (el.currentTime === 0 && ref.current.inicio > 0) el.currentTime = ref.current.inicio;
    el.playbackRate = velocidade;
    setSituacao('carregando');
    ref.current.ultimoSalvo = Date.now();
    void el.play().catch((e: unknown) => setSituacao(e instanceof DOMException && e.name === 'NotAllowedError' ? 'pausado' : 'erro'));
  };
  const pular = (delta: number) => {
    const el = video.current;
    if (!el) return;
    const total = Number.isFinite(el.duration) ? el.duration : duracao;
    el.currentTime = Math.min(Math.max(0, el.currentTime + delta), total);
    setPosicao(el.currentTime);
  };
  const buscar = (segundos: number) => {
    const el = video.current;
    if (!el) return;
    el.currentTime = segundos;
    setPosicao(segundos);
  };
  const telaCheia = () => {
    const el = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (caixa.current?.requestFullscreen) void caixa.current.requestFullscreen().catch(() => el?.webkitEnterFullscreen?.());
    else el?.webkitEnterFullscreen?.();
  };

  if (arquivo.situacao === 'carregando') return <Carregando />;
  if (!origem)
    return (
      <Alerta tom="informacao" titulo="Vídeo indisponível no momento">
        Este vídeo ainda não está disponível. Tente de novo mais tarde.
      </Alerta>
    );
  if (semInternet && situacao !== 'tocando')
    return (
      <Alerta tom="informacao" titulo="Disponível quando a internet voltar">
        Este conteúdo ainda não foi baixado para usar sem internet.
      </Alerta>
    );

  const tocando = situacao === 'tocando' || situacao === 'carregando';
  return (
    <div ref={caixa} className="flex flex-col gap-4 bg-fundo">
      {/* As faixas de legenda vêm do cadastro (c.legendas); o diagnóstico acusa vídeo sem legenda. */}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video
        ref={video}
        src={origem}
        preload="metadata"
        playsInline
        aria-label={`Vídeo: ${c.titulo}`}
        className="aspect-video w-full rounded-medio bg-fundo-secundario object-contain"
      >
        {c.legendas.map((l) => (
          <track key={l.midiaId} kind="captions" src={l.url} srcLang={l.idioma} label={l.rotulo} default={legendas} />
        ))}
      </video>
      {situacao === 'erro' ? (
        <Alerta
          tom="erro"
          titulo="Não conseguimos reproduzir este vídeo"
          acao={
            <Botao
              variante="secundario"
              tamanho="compacto"
              onClick={() => {
                video.current?.load();
                setSituacao('parado');
              }}
            >
              Tentar de novo
            </Botao>
          }
        >
          Verifique sua conexão e tente de novo em alguns instantes.
        </Alerta>
      ) : (
        <>
          <BarraProgressoAudio posicao={posicao} duracao={duracao} aoBuscar={buscar} rotulo="Posição do vídeo" />
          <div className="flex items-center justify-center gap-4 celular:gap-6">
            <button type="button" onClick={() => pular(-SALTO_SEGUNDOS)} className={botaoSecundario}>
              <RotateCcw aria-hidden size={24} strokeWidth={1.75} />
              Voltar 15 s
            </button>
            <button type="button" onClick={() => (tocando ? video.current?.pause() : tocar())} className="flex flex-col items-center gap-1 rounded-medio font-semibold foco-visivel">
              <span className="botao-reproduzir inline-flex items-center justify-center rounded-total bg-primaria text-texto-sobre-primaria pressionavel">
                {tocando ? <Pause aria-hidden size={32} fill="currentColor" /> : <Play aria-hidden size={32} fill="currentColor" className="translate-x-0.5" />}
              </span>
              <span>{tocando ? 'Pausar' : terminou ? 'Assistir de novo' : posicao > 0 ? 'Continuar' : 'Assistir'}</span>
              <span className="sr-only">: {c.titulo}</span>
            </button>
            <button type="button" onClick={() => pular(SALTO_SEGUNDOS)} className={botaoSecundario}>
              <RotateCw aria-hidden size={24} strokeWidth={1.75} />
              Avançar 15 s
            </button>
          </div>
          {terminou && (
            <p className="text-center text-texto-secundario" role="status">
              Você assistiu até o fim.
            </p>
          )}
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor={idVelocidade} className="text-apoio font-semibold">
                Velocidade
              </label>
              <select
                id={idVelocidade}
                value={velocidade}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVelocidade(v);
                  if (video.current) video.current.playbackRate = v;
                }}
                className="altura-botao-compacto rounded-medio border-[1.5px] border-borda-controle bg-superficie px-3 text-corpo text-texto foco-visivel"
              >
                {VELOCIDADES.map((v) => (
                  <option key={v} value={v}>
                    {textoVelocidade(v)}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor={idVolume} className="text-apoio font-semibold">
                Volume
              </label>
              <input
                id={idVolume}
                type="range"
                min={0}
                max={100}
                step={10}
                value={mudo ? 0 : Math.round(volume * 100)}
                aria-valuetext={mudo ? 'Sem som' : `${Math.round(volume * 100)}%`}
                onChange={(e) => {
                  const v = Number(e.target.value) / 100;
                  setVolume(v);
                  setMudo(v === 0);
                  if (video.current) {
                    video.current.volume = v;
                    video.current.muted = v === 0;
                  }
                }}
                className="altura-botao-compacto w-36 cursor-pointer accent-destaque foco-visivel"
              />
            </div>
            <Botao
              variante="terciario"
              tamanho="compacto"
              icone={mudo ? VolumeX : Volume2}
              aria-pressed={mudo}
              onClick={() => {
                setMudo(!mudo);
                if (video.current) video.current.muted = !mudo;
              }}
            >
              {mudo ? 'Ativar som' : 'Tirar som'}
            </Botao>
            {c.legendas.length > 0 && (
              <Botao variante="terciario" tamanho="compacto" icone={legendas ? Captions : CaptionsOff} aria-pressed={legendas} onClick={() => setLegendas(!legendas)}>
                {legendas ? 'Legendas ligadas' : 'Legendas desligadas'}
              </Botao>
            )}
            {telaCheiaPossivel && (
              <Botao variante="terciario" tamanho="compacto" icone={Maximize} onClick={telaCheia}>
                Tela cheia
              </Botao>
            )}
          </div>
          <p className="text-apoio text-texto-secundario">Em alguns celulares, o volume é controlado pelos botões do aparelho.</p>
        </>
      )}
    </div>
  );
}

/** Liga ou desliga as faixas de legenda já carregadas no elemento de vídeo. */
function mostrarLegendas(el: HTMLVideoElement | null, ligadas: boolean) {
  const faixas = el?.textTracks;
  if (!faixas) return;
  for (let i = 0; i < faixas.length; i += 1) {
    const faixa = faixas[i];
    if (faixa) faixa.mode = ligadas ? 'showing' : 'hidden';
  }
}
