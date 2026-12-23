/**
 * Uso pessoal do assinante numa fonte única (DT-045): favoritos, progresso, práticas,
 * participação em séries e jornadas (DT-050) e downloads. Todos os módulos leem daqui, para não haver listas paralelas e incompatíveis.
 * Fase 1: persistência local. Fase 2: o adaptador sincroniza com o servidor.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAvisos } from '@/components/feedback/Avisos';
import { registrarOcorrencia } from '@/services/diagnostico';
import { baixarConteudo, listarDownloads, obterArquivoBaixado, removerDownload } from '@/services/downloads';
import { concluirEtapaNaParticipacao } from '@/services/jornadas';
import {
  definirFavorito,
  listarFavoritos,
  listarParticipacoes,
  listarPraticas,
  listarProgresso,
  registrarPratica as gravarPratica,
  salvarParticipacao,
  salvarProgresso as gravarProgresso,
} from '@/services/uso';
import type { Conteudo, Jornada, ParticipacaoJornada, PraticaRealizada, ProgressoConteudo, SituacaoDownload, TipoFavorito, TipoPratica } from '@/types';
import { PLANO_GRATIS } from '@/utils/acessoInstitucional';
import { dataCivil } from '@/utils/formatacao';
import { ErroArmazenamento } from '@/storage/erros';
import { useSessao } from './SessaoContext';

export interface EstadoDownload {
  situacao: SituacaoDownload;
  /** 0 a 1. Desconhecido (sem tamanho informado) fica em null. */
  fracao: number | null;
  bytes: number;
}

interface ValorBiblioteca {
  carregado: boolean;
  favoritos: string[];
  ehFavorito: (conteudoId: string) => boolean;
  /** Conteúdos e coleções na mesma lista (ids únicos). */
  alternarFavorito: (itemId: string, tipo?: TipoFavorito) => Promise<void>;
  progresso: Map<string, ProgressoConteudo>;
  salvarProgresso: (p: ProgressoConteudo) => void;
  praticas: PraticaRealizada[];
  registrarPratica: (tipo: TipoPratica, conteudoId: string) => Promise<void>;
  participacoes: Map<string, ParticipacaoJornada>;
  /** Abrir uma etapa inicia a jornada (sem concluir nada) e guarda onde a pessoa parou. */
  abrirEtapa: (jornada: Jornada, etapaId: string) => void;
  /** Toque explícito em "Concluir". Vale só para esta jornada. */
  concluirEtapa: (jornada: Jornada, etapaId: string) => Promise<void>;
  iniciarJornada: (jornada: Jornada) => void;
  downloads: Map<string, EstadoDownload>;
  /** Endereço do arquivo guardado no aparelho, pronto para tocar sem internet. */
  arquivoLocal: (conteudoId: string) => string | null;
  baixar: (conteudo: Conteudo) => Promise<void>;
  cancelarDownload: (conteudoId: string) => void;
  /** `silencioso`: sem aviso por item, para a limpeza de vários downloads. */
  removerDoAparelho: (conteudoId: string, silencioso?: boolean) => Promise<void>;
}

const Contexto = createContext<ValorBiblioteca | null>(null);

export function ProvedorBibliotecaPessoal({ children }: { children: ReactNode }) {
  const { titularId, planoAcesso, assinatura } = useSessao();
  const { mostrar } = useAvisos();
  const assinanteId = titularId;
  /** Plano da assinatura, só para o diagnóstico técnico. A elegibilidade usa planoAcesso. */
  const planoId = assinatura?.planoId ?? null;
  const [carregado, setCarregado] = useState(false);
  const [favoritos, setFavoritos] = useState<string[]>([]);
  const [progresso, setProgresso] = useState(new Map<string, ProgressoConteudo>());
  const [praticas, setPraticas] = useState<PraticaRealizada[]>([]);
  const [participacoes, setParticipacoes] = useState(new Map<string, ParticipacaoJornada>());
  const participacoesRef = useRef(participacoes);
  useEffect(() => {
    participacoesRef.current = participacoes;
  }, [participacoes]);
  const [downloads, setDownloads] = useState(new Map<string, EstadoDownload>());
  const [urls, setUrls] = useState(new Map<string, string>());
  const cancelamentos = useRef(new Map<string, AbortController>());
  const urlsRef = useRef(urls);
  useEffect(() => {
    urlsRef.current = urls;
  }, [urls]);

  useEffect(() => {
    if (!assinanteId) return undefined;
    let ativo = true;
    const criadas: string[] = [];
    void (async () => {
      try {
        const [fav, prog, prat, baixados, part] = await Promise.all([
          listarFavoritos(assinanteId),
          listarProgresso(assinanteId),
          listarPraticas(assinanteId),
          listarDownloads(assinanteId),
          listarParticipacoes(assinanteId),
        ]);
        const enderecos = new Map<string, string>();
        for (const d of baixados.filter((x) => x.situacao === 'concluido')) {
          const arquivo = await obterArquivoBaixado(assinanteId, d.conteudoId);
          if (arquivo) {
            const url = URL.createObjectURL(arquivo);
            criadas.push(url);
            enderecos.set(d.conteudoId, url);
          }
        }
        if (!ativo) return;
        setFavoritos(fav);
        setProgresso(new Map(prog.map((p) => [p.conteudoId, p])));
        setPraticas(prat);
        setParticipacoes(new Map(part.map((p) => [p.jornadaId, p])));
        // Um download "baixando" de uma visita anterior não continua sozinho: fica interrompido.
        setDownloads(new Map(baixados.map((d) => [d.conteudoId, { situacao: d.situacao === 'baixando' ? 'interrompido' : d.situacao, fracao: null, bytes: d.bytes }])));
        setUrls(enderecos);
      } finally {
        if (ativo) setCarregado(true);
      }
    })();
    return () => {
      ativo = false;
      criadas.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [assinanteId]);

  const alternarFavorito = useCallback(
    async (conteudoId: string, tipo: TipoFavorito = 'conteudo') => {
      if (!assinanteId) return;
      const favorito = !favoritos.includes(conteudoId);
      setFavoritos((atual) => (favorito ? [conteudoId, ...atual] : atual.filter((id) => id !== conteudoId)));
      try {
        await definirFavorito(assinanteId, conteudoId, favorito, tipo);
        mostrar({ tom: 'sucesso', mensagem: favorito ? 'Salvo nos seus favoritos.' : 'Removido dos seus favoritos.' });
      } catch {
        setFavoritos((atual) => (favorito ? atual.filter((id) => id !== conteudoId) : [conteudoId, ...atual]));
        mostrar({ tom: 'erro', mensagem: 'Não conseguimos salvar agora. Tente de novo.' });
      }
    },
    [assinanteId, favoritos, mostrar],
  );

  const salvarProgresso = useCallback(
    (p: ProgressoConteudo) => {
      if (!assinanteId) return;
      setProgresso((atual) => new Map(atual).set(p.conteudoId, p));
      void gravarProgresso(assinanteId, p).catch(() => undefined);
    },
    [assinanteId],
  );

  const registrarPratica = useCallback(
    async (tipo: TipoPratica, conteudoId: string) => {
      if (!assinanteId) return;
      const pratica: PraticaRealizada = { tipo, conteudoId, data: dataCivil(), realizadaEm: new Date().toISOString() };
      await gravarPratica(assinanteId, pratica);
      setPraticas((atual) => [pratica, ...atual.filter((p) => !(p.tipo === tipo && p.data === pratica.data))]);
    },
    [assinanteId],
  );

  const gravarParticipacao = useCallback(
    (p: ParticipacaoJornada) => {
      if (!assinanteId) return Promise.resolve();
      participacoesRef.current = new Map(participacoesRef.current).set(p.jornadaId, p);
      setParticipacoes(participacoesRef.current);
      return salvarParticipacao(assinanteId, p).catch(() => undefined);
    },
    [assinanteId],
  );

  const iniciarJornada = useCallback(
    (j: Jornada) => {
      if (participacoesRef.current.has(j.id)) return;
      const agora = new Date().toISOString();
      void gravarParticipacao({ jornadaId: j.id, iniciadaEm: agora, atualizadoEm: agora, ultimaEtapaId: null, etapasConcluidas: {}, concluidaEm: null });
    },
    [gravarParticipacao],
  );

  const abrirEtapa = useCallback(
    (j: Jornada, etapaId: string) => {
      const agora = new Date().toISOString();
      const atual = participacoesRef.current.get(j.id);
      if (atual?.ultimaEtapaId === etapaId) return;
      void gravarParticipacao(atual ? { ...atual, ultimaEtapaId: etapaId, atualizadoEm: agora } : { jornadaId: j.id, iniciadaEm: agora, atualizadoEm: agora, ultimaEtapaId: etapaId, etapasConcluidas: {}, concluidaEm: null });
    },
    [gravarParticipacao],
  );

  const concluirEtapa = useCallback(
    async (j: Jornada, etapaId: string) => {
      const agora = new Date().toISOString();
      const atual = participacoesRef.current.get(j.id) ?? { jornadaId: j.id, iniciadaEm: agora, atualizadoEm: agora, ultimaEtapaId: etapaId, etapasConcluidas: {}, concluidaEm: null };
      await gravarParticipacao(concluirEtapaNaParticipacao(j, atual, etapaId, planoAcesso, agora));
    },
    [gravarParticipacao, planoAcesso],
  );

  const atualizarDownload = (conteudoId: string, estado: EstadoDownload | null) =>
    setDownloads((atual) => {
      const nova = new Map(atual);
      if (estado) nova.set(conteudoId, estado);
      else nova.delete(conteudoId);
      return nova;
    });

  const baixar = useCallback(
    async (conteudo: Conteudo) => {
      // No período grátis nada é guardado no aparelho.
      if (!assinanteId || planoAcesso === PLANO_GRATIS) return;
      const controle = new AbortController();
      cancelamentos.current.set(conteudo.id, controle);
      atualizarDownload(conteudo.id, { situacao: 'baixando', fracao: 0, bytes: 0 });
      try {
        const pronto = await baixarConteudo(assinanteId, conteudo, {
          sinal: controle.signal,
          aoProgresso: (fracao) => atualizarDownload(conteudo.id, { situacao: 'baixando', fracao, bytes: 0 }),
        });
        const arquivo = await obterArquivoBaixado(assinanteId, conteudo.id);
        if (arquivo) {
          const url = URL.createObjectURL(arquivo);
          setUrls((atual) => new Map(atual).set(conteudo.id, url));
        }
        atualizarDownload(conteudo.id, { situacao: 'concluido', fracao: 1, bytes: pronto.bytes });
        mostrar({ tom: 'sucesso', mensagem: conteudo.tipoMidia === 'audio' ? 'Este áudio está disponível para ouvir sem internet.' : 'Disponível sem internet neste aparelho.' });
      } catch (erro) {
        const interrompido = controle.signal.aborted;
        atualizarDownload(conteudo.id, { situacao: interrompido ? 'interrompido' : 'falha', fracao: null, bytes: 0 });
        if (!interrompido) {
          const semEspaco = erro instanceof ErroArmazenamento;
          registrarOcorrencia({ tipo: semEspaco ? 'armazenamento_indisponivel' : 'falha_download', assinanteId, planoId, conteudoId: conteudo.id, codigo: conteudo.midiaId ?? 'sem_midia' });
          mostrar({ tom: 'erro', mensagem: semEspaco ? erro.mensagemUsuario : 'Não foi possível concluir o download. Tente de novo quando a conexão estiver estável.' });
        }
      } finally {
        cancelamentos.current.delete(conteudo.id);
      }
    },
    [assinanteId, planoAcesso, planoId, mostrar],
  );

  const cancelarDownload = useCallback((conteudoId: string) => cancelamentos.current.get(conteudoId)?.abort(), []);

  const removerDoAparelho = useCallback(
    async (conteudoId: string, silencioso = false) => {
      if (!assinanteId) return;
      await removerDownload(assinanteId, conteudoId);
      const url = urlsRef.current.get(conteudoId);
      if (url) URL.revokeObjectURL(url);
      setUrls((atual) => {
        const nova = new Map(atual);
        nova.delete(conteudoId);
        return nova;
      });
      atualizarDownload(conteudoId, null);
      if (!silencioso) mostrar({ tom: 'informacao', mensagem: 'Download removido deste aparelho.' });
    },
    [assinanteId, mostrar],
  );

  const valor = useMemo<ValorBiblioteca>(
    () => ({
      carregado,
      favoritos,
      ehFavorito: (id) => favoritos.includes(id),
      alternarFavorito,
      progresso,
      salvarProgresso,
      praticas,
      registrarPratica,
      participacoes,
      abrirEtapa,
      concluirEtapa,
      iniciarJornada,
      downloads,
      arquivoLocal: (id) => urls.get(id) ?? null,
      baixar,
      cancelarDownload,
      removerDoAparelho,
    }),
    [carregado, favoritos, alternarFavorito, progresso, salvarProgresso, praticas, registrarPratica, participacoes, abrirEtapa, concluirEtapa, iniciarJornada, downloads, urls, baixar, cancelarDownload, removerDoAparelho],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useBibliotecaPessoal(): ValorBiblioteca {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useBibliotecaPessoal precisa estar dentro de ProvedorBibliotecaPessoal.');
  return valor;
}
