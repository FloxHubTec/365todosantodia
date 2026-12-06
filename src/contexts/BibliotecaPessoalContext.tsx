/**
 * Uso pessoal do assinante numa fonte única (DT-045): favoritos, progresso, práticas e
 * downloads. Todos os módulos leem daqui, para não haver listas paralelas e incompatíveis.
 * Fase 1: persistência local. Fase 2: o adaptador sincroniza com o servidor.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAvisos } from '@/components/feedback/Avisos';
import { baixarConteudo, listarDownloads, obterArquivoBaixado, removerDownload } from '@/services/downloads';
import { definirFavorito, listarFavoritos, listarPraticas, listarProgresso, registrarPratica as gravarPratica, salvarProgresso as gravarProgresso } from '@/services/uso';
import type { Conteudo, PraticaRealizada, ProgressoConteudo, SituacaoDownload, TipoPratica } from '@/types';
import { dataCivil } from '@/utils/formatacao';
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
  alternarFavorito: (conteudoId: string) => Promise<void>;
  progresso: Map<string, ProgressoConteudo>;
  salvarProgresso: (p: ProgressoConteudo) => void;
  praticas: PraticaRealizada[];
  registrarPratica: (tipo: TipoPratica, conteudoId: string) => Promise<void>;
  downloads: Map<string, EstadoDownload>;
  /** Endereço do arquivo guardado no aparelho, pronto para tocar sem internet. */
  arquivoLocal: (conteudoId: string) => string | null;
  baixar: (conteudo: Conteudo) => Promise<void>;
  cancelarDownload: (conteudoId: string) => void;
  removerDoAparelho: (conteudoId: string) => Promise<void>;
}

const Contexto = createContext<ValorBiblioteca | null>(null);

export function ProvedorBibliotecaPessoal({ children }: { children: ReactNode }) {
  const { sessao } = useSessao();
  const { mostrar } = useAvisos();
  const assinanteId = sessao?.assinante?.id ?? null;
  const [carregado, setCarregado] = useState(false);
  const [favoritos, setFavoritos] = useState<string[]>([]);
  const [progresso, setProgresso] = useState(new Map<string, ProgressoConteudo>());
  const [praticas, setPraticas] = useState<PraticaRealizada[]>([]);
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
        const [fav, prog, prat, baixados] = await Promise.all([listarFavoritos(assinanteId), listarProgresso(assinanteId), listarPraticas(assinanteId), listarDownloads(assinanteId)]);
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
    async (conteudoId: string) => {
      if (!assinanteId) return;
      const favorito = !favoritos.includes(conteudoId);
      setFavoritos((atual) => (favorito ? [conteudoId, ...atual] : atual.filter((id) => id !== conteudoId)));
      try {
        await definirFavorito(assinanteId, conteudoId, favorito);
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

  const atualizarDownload = (conteudoId: string, estado: EstadoDownload | null) =>
    setDownloads((atual) => {
      const nova = new Map(atual);
      if (estado) nova.set(conteudoId, estado);
      else nova.delete(conteudoId);
      return nova;
    });

  const baixar = useCallback(
    async (conteudo: Conteudo) => {
      if (!assinanteId) return;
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
        mostrar({ tom: 'sucesso', mensagem: 'Este áudio está disponível para ouvir sem internet.' });
      } catch {
        atualizarDownload(conteudo.id, { situacao: controle.signal.aborted ? 'interrompido' : 'falha', fracao: null, bytes: 0 });
      } finally {
        cancelamentos.current.delete(conteudo.id);
      }
    },
    [assinanteId, mostrar],
  );

  const cancelarDownload = useCallback((conteudoId: string) => cancelamentos.current.get(conteudoId)?.abort(), []);

  const removerDoAparelho = useCallback(
    async (conteudoId: string) => {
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
      mostrar({ tom: 'informacao', mensagem: 'Download removido deste aparelho.' });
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
      downloads,
      arquivoLocal: (id) => urls.get(id) ?? null,
      baixar,
      cancelarDownload,
      removerDoAparelho,
    }),
    [carregado, favoritos, alternarFavorito, progresso, salvarProgresso, praticas, registrarPratica, downloads, urls, baixar, cancelarDownload, removerDoAparelho],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useBibliotecaPessoal(): ValorBiblioteca {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useBibliotecaPessoal precisa estar dentro de ProvedorBibliotecaPessoal.');
  return valor;
}
