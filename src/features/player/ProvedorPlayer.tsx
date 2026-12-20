/**
 * Reprodução centralizada (DT-020, DT-042, DT-051). Um único elemento de áudio vive no layout
 * do app, fora das páginas: a reprodução continua na navegação interna e nunca há dois áudios
 * tocando juntos. Vídeos avisam o provedor ao começar: o áudio pausa, e um áudio novo pausa o
 * vídeo. Nada começa sozinho: toda reprodução nasce de um toque.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useConexao } from '@/contexts/ConexaoContext';
import { useSessao } from '@/contexts/SessaoContext';
import { origemDoArquivo } from '@/services/conteudos';
import { registrarOcorrencia } from '@/services/diagnostico';
import { atingiuConclusao } from '@/services/uso';
import { lerPreferencia, salvarPreferencia } from '@/storage/preferenciasLocais';
import type { Conteudo } from '@/types';

export type SituacaoPlayer = 'parado' | 'carregando' | 'tocando' | 'pausado' | 'erro';
/** offline: não baixado e sem internet. midia: arquivo indisponível ou com defeito. */
export type MotivoErroPlayer = 'offline' | 'midia';

export const VELOCIDADES = [0.75, 1, 1.25, 1.5] as const;
export const SALTO_SEGUNDOS = 15;
const INTERVALO_SALVAR_MS = 5000;
const CHAVE_VELOCIDADE = 'velocidade-audio';

interface ValorPlayer {
  atual: Conteudo | null;
  situacao: SituacaoPlayer;
  erro: MotivoErroPlayer | null;
  posicao: number;
  duracao: number;
  velocidade: number;
  /** Chegou ao fim nesta reprodução. Nada toca em seguida automaticamente. */
  terminou: boolean;
  ouvir: (conteudo: Conteudo, opcoes?: { doInicio?: boolean }) => void;
  pausar: () => void;
  alternar: (conteudo: Conteudo) => void;
  buscar: (segundos: number) => void;
  pular: (delta: number) => void;
  definirVelocidade: (v: number) => void;
  encerrar: () => void;
  /** Um vídeo vai tocar: pausa o áudio e guarda como pausar o vídeo. Devolve a liberação. */
  assumirVideo: (pausarVideo: () => void) => () => void;
}

const Contexto = createContext<ValorPlayer | null>(null);
const ehVelocidade = (v: unknown): v is number => typeof v === 'number' && (VELOCIDADES as readonly number[]).includes(v);

export function ProvedorPlayer({ children }: { children: ReactNode }) {
  const biblioteca = useBibliotecaPessoal();
  const { estado } = useConexao();
  const { titularId, assinatura } = useSessao();
  const identificacao = useRef({ assinanteId: '', planoId: null as string | null });
  useEffect(() => {
    identificacao.current = { assinanteId: titularId ?? '', planoId: assinatura?.planoId ?? null };
  }, [titularId, assinatura]);
  const videoAtivo = useRef<(() => void) | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [atual, setAtual] = useState<Conteudo | null>(null);
  const [situacao, setSituacao] = useState<SituacaoPlayer>('parado');
  const [erro, setErro] = useState<MotivoErroPlayer | null>(null);
  const [posicao, setPosicao] = useState(0);
  const [duracao, setDuracao] = useState(0);
  const [velocidade, setVelocidade] = useState(() => lerPreferencia(CHAVE_VELOCIDADE, ehVelocidade) ?? 1);
  const [terminou, setTerminou] = useState(false);

  // Referências para os ouvintes do elemento de áudio, que vivem fora do ciclo de renderização.
  const atualRef = useRef<Conteudo | null>(null);
  const falhou = useCallback((codigo: string) => {
    const { assinanteId, planoId } = identificacao.current;
    if (assinanteId) registrarOcorrencia({ tipo: codigo === 'sem_internet' ? 'arquivo_indisponivel' : 'falha_reproducao', assinanteId, planoId, conteudoId: atualRef.current?.id ?? null, codigo });
  }, []);
  const bibliotecaRef = useRef(biblioteca);
  const ultimoSalvo = useRef(0);
  useEffect(() => {
    bibliotecaRef.current = biblioteca;
  }, [biblioteca]);

  const salvar = useCallback((concluiu = false) => {
    const conteudo = atualRef.current;
    const el = audio.current;
    if (!conteudo || !el) return;
    const total = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : (conteudo.duracaoSegundos ?? 0);
    const anterior = bibliotecaRef.current.progresso.get(conteudo.id);
    const agora = new Date().toISOString();
    const fim = concluiu || atingiuConclusao(el.currentTime, total);
    ultimoSalvo.current = Date.now();
    bibliotecaRef.current.salvarProgresso({
      conteudoId: conteudo.id,
      posicaoSegundos: concluiu ? 0 : Math.floor(el.currentTime),
      duracaoSegundos: Math.round(total),
      iniciadoEm: anterior?.iniciadoEm ?? agora,
      atualizadoEm: agora,
      concluidoEm: anterior?.concluidoEm ?? (fim ? agora : null),
    });
  }, []);

  useEffect(() => {
    const el = new Audio();
    el.preload = 'metadata';
    audio.current = el;
    const aoTempo = () => {
      setPosicao(el.currentTime);
      if (Date.now() - ultimoSalvo.current >= INTERVALO_SALVAR_MS && !el.paused) salvar();
    };
    const ouvintes: Array<[string, () => void]> = [
      ['loadedmetadata', () => Number.isFinite(el.duration) && setDuracao(el.duration)],
      ['timeupdate', aoTempo],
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
          setErro('midia');
          setSituacao('erro');
          falhou(`audio_${el.error?.code ?? 'desconhecido'}`);
        },
      ],
    ];
    ouvintes.forEach(([evento, f]) => el.addEventListener(evento, f));
    return () => {
      ouvintes.forEach(([evento, f]) => el.removeEventListener(evento, f));
      el.pause();
      el.removeAttribute('src');
      audio.current = null;
    };
  }, [salvar, falhou]);

  const ouvir = useCallback(
    (conteudo: Conteudo, { doInicio = false }: { doInicio?: boolean } = {}) => {
      const el = audio.current;
      if (!el) return;
      videoAtivo.current?.();
      const mesmo = atualRef.current?.id === conteudo.id && el.getAttribute('src');
      if (mesmo && !doInicio && situacao !== 'erro') {
        if (el.ended) el.currentTime = 0;
        setTerminou(false);
        void el.play().catch(() => setSituacao('pausado'));
        return;
      }
      if (atualRef.current && !el.paused) {
        el.pause();
      }
      const local = bibliotecaRef.current.arquivoLocal(conteudo.id);
      atualRef.current = conteudo;
      setAtual(conteudo);
      setTerminou(false);
      setErro(null);
      setDuracao(conteudo.duracaoSegundos ?? 0);
      const origem = local ?? conteudo.arquivoUrl;
      if (!origem || (!local && estado === 'offline')) {
        el.removeAttribute('src');
        setPosicao(0);
        setErro(origem ? 'offline' : 'midia');
        setSituacao('erro');
        falhou(origem ? 'sem_internet' : 'sem_arquivo');
        return;
      }
      const salvo = bibliotecaRef.current.progresso.get(conteudo.id);
      const inicio = !doInicio && salvo && !salvo.concluidoEm && salvo.posicaoSegundos < salvo.duracaoSegundos - 3 ? salvo.posicaoSegundos : 0;
      setPosicao(inicio);
      setSituacao('carregando');
      ultimoSalvo.current = Date.now();
      // Arquivo da pasta protegida: pede o link temporário antes de tocar.
      void (local ? Promise.resolve(local) : origemDoArquivo(conteudo.id, origem))
        .then((endereco) => {
          if (atualRef.current?.id !== conteudo.id) return;
          if (!endereco) throw new Error('sem_arquivo');
          el.src = endereco;
          el.playbackRate = velocidade;
          el.currentTime = inicio;
          return el.play();
        })
        .catch((e: unknown) => {
        // Navegador recusou tocar (política de reprodução) ou arquivo com defeito.
        if (e instanceof DOMException && e.name === 'NotAllowedError') setSituacao('pausado');
        else {
          setErro('midia');
          setSituacao('erro');
          falhou('audio_recusado');
        }
      });
    },
    [estado, situacao, velocidade, falhou],
  );

  const pausar = useCallback(() => audio.current?.pause(), []);
  const alternar = useCallback(
    (conteudo: Conteudo) => (atualRef.current?.id === conteudo.id && situacao === 'tocando' ? pausar() : ouvir(conteudo)),
    [ouvir, pausar, situacao],
  );
  const buscar = useCallback((segundos: number) => {
    const el = audio.current;
    if (!el) return;
    const total = Number.isFinite(el.duration) ? el.duration : Number.POSITIVE_INFINITY;
    el.currentTime = Math.min(Math.max(0, segundos), total);
    setPosicao(el.currentTime);
  }, []);
  const pular = useCallback((delta: number) => buscar((audio.current?.currentTime ?? 0) + delta), [buscar]);
  const definirVelocidade = useCallback((v: number) => {
    if (!ehVelocidade(v)) return;
    setVelocidade(v);
    salvarPreferencia(CHAVE_VELOCIDADE, v);
    if (audio.current) audio.current.playbackRate = v;
  }, []);
  const encerrar = useCallback(() => {
    const el = audio.current;
    if (el && atualRef.current && !el.ended) salvar();
    if (el) {
      el.pause();
      el.removeAttribute('src');
    }
    atualRef.current = null;
    setAtual(null);
    setSituacao('parado');
    setErro(null);
    setPosicao(0);
    setTerminou(false);
  }, [salvar]);

  const assumirVideo = useCallback((pausarVideo: () => void) => {
    audio.current?.pause();
    videoAtivo.current = pausarVideo;
    return () => {
      if (videoAtivo.current === pausarVideo) videoAtivo.current = null;
    };
  }, []);

  // Controles de mídia do aparelho, quando o navegador oferece (tela bloqueada, fones).
  useEffect(() => {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    const sessao = navigator.mediaSession;
    sessao.metadata = atual ? new MediaMetadata({ title: atual.titulo, artist: '365 Todo Santo Dia' }) : null;
    const acoes: Array<[MediaSessionAction, MediaSessionActionHandler | null]> = [
      ['play', atual ? () => void audio.current?.play() : null],
      ['pause', atual ? () => audio.current?.pause() : null],
      ['seekbackward', atual ? () => pular(-SALTO_SEGUNDOS) : null],
      ['seekforward', atual ? () => pular(SALTO_SEGUNDOS) : null],
      ['stop', atual ? () => encerrar() : null],
    ];
    for (const [acao, f] of acoes) {
      try {
        sessao.setActionHandler(acao, f);
      } catch {
        // Ação não suportada por este navegador.
      }
    }
  }, [atual, pular, encerrar]);

  const valor = useMemo<ValorPlayer>(
    () => ({ atual, situacao, erro, posicao, duracao, velocidade, terminou, ouvir, pausar, alternar, buscar, pular, definirVelocidade, encerrar, assumirVideo }),
    [atual, situacao, erro, posicao, duracao, velocidade, terminou, ouvir, pausar, alternar, buscar, pular, definirVelocidade, encerrar, assumirVideo],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function usePlayer(): ValorPlayer {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('usePlayer precisa estar dentro de ProvedorPlayer.');
  return valor;
}
