import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CircleCheck, ExternalLink, Maximize, Minus, Plus, Undo2 } from 'lucide-react';
import { Alerta } from '@/components/ui/Alerta';
import { Botao, classesBotao } from '@/components/ui/Botao';
import { Carregando } from '@/components/ui/Carregando';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useConexao } from '@/contexts/ConexaoContext';
import { useOrigemArquivo } from '@/hooks/useOrigemArquivo';
import { lerPreferencia, salvarPreferencia } from '@/storage/preferenciasLocais';
import type { Conteudo, ProgressoConteudo } from '@/types';
import { cx } from '@/utils/classes';
import { formatarTamanho, minutosDeLeitura } from '@/utils/texto';

const TAMANHOS = ['normal', 'grande', 'maior'] as const;
type TamanhoLeitura = (typeof TAMANHOS)[number];
const CLASSE_TAMANHO: Record<TamanhoLeitura, string> = { normal: 'text-leitura', grande: 'text-leitura-grande', maior: 'text-leitura-maior' };
const ehTamanho = (v: unknown): v is TamanhoLeitura => TAMANHOS.includes(v as TamanhoLeitura);

/** Progresso de leitura, sem nunca apagar a conclusão já registrada. */
function useGravarLeitura(c: Conteudo) {
  const biblioteca = useBibliotecaPessoal();
  const salvo = biblioteca.progresso.get(c.id);
  const gravar = (extra: Partial<ProgressoConteudo>) => {
    const agora = new Date().toISOString();
    biblioteca.salvarProgresso({
      conteudoId: c.id,
      posicaoSegundos: 0,
      duracaoSegundos: 0,
      iniciadoEm: salvo?.iniciadoEm ?? agora,
      concluidoEm: salvo?.concluidoEm ?? null,
      paginaAtual: salvo?.paginaAtual ?? null,
      fracaoLeitura: salvo?.fracaoLeitura ?? null,
      ...extra,
      atualizadoEm: agora,
    });
  };
  return { salvo, gravar };
}

function ConcluirLeitura({ c }: { c: Conteudo }) {
  const { salvo, gravar } = useGravarLeitura(c);
  return salvo?.concluidoEm ? (
    <p className="inline-flex items-center gap-2 font-semibold text-sucesso" role="status">
      <CircleCheck aria-hidden size={20} /> Você concluiu esta leitura.
    </p>
  ) : (
    <Botao variante="secundario" icone={CircleCheck} className="self-start" onClick={() => gravar({ concluidoEm: new Date().toISOString() })}>
      Marcar como lido
    </Botao>
  );
}

/**
 * Leitura de texto (A31): largura confortável, ajuste de tamanho sem sair da página e volta
 * ao ponto onde a pessoa parou neste aparelho. O ajuste geral fica em Ajustar visualização.
 */
export function LeitorTexto({ conteudo: c }: { conteudo: Conteudo }) {
  const [tamanho, setTamanho] = useState<TamanhoLeitura>(() => lerPreferencia('tamanho-leitura', ehTamanho) ?? 'normal');
  const { salvo, gravar } = useGravarLeitura(c);
  const artigo = useRef<HTMLDivElement>(null);
  const [retomada] = useState(() => (salvo?.fracaoLeitura && salvo.fracaoLeitura > 0.05 && salvo.fracaoLeitura < 0.95 && !salvo.concluidoEm ? salvo.fracaoLeitura : null));
  const gravarRef = useRef(gravar);
  useEffect(() => {
    gravarRef.current = gravar;
  });

  useEffect(() => {
    let ultimo = salvo?.fracaoLeitura ?? 0;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const aoRolar = () => {
      const el = artigo.current;
      if (!el) return;
      const caixa = el.getBoundingClientRect();
      if (caixa.height <= 0) return;
      const fracao = Math.min(1, Math.max(0, (window.innerHeight - caixa.top) / caixa.height));
      if (Math.abs(fracao - ultimo) < 0.05) return;
      ultimo = fracao;
      clearTimeout(espera);
      espera = setTimeout(() => gravarRef.current({ fracaoLeitura: Math.round(fracao * 100) / 100 }), 800);
    };
    window.addEventListener('scroll', aoRolar, { passive: true });
    return () => {
      window.removeEventListener('scroll', aoRolar);
      clearTimeout(espera);
    };
    // A fração inicial só importa na montagem.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.id]);

  const mudar = (passo: 1 | -1) => {
    const novo = TAMANHOS[Math.min(TAMANHOS.length - 1, Math.max(0, TAMANHOS.indexOf(tamanho) + passo))] ?? 'normal';
    setTamanho(novo);
    salvarPreferencia('tamanho-leitura', novo);
  };
  const voltarAoPonto = () => {
    const el = artigo.current;
    if (!el || retomada === null) return;
    const topo = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: topo + el.offsetHeight * retomada - window.innerHeight * 0.6, behavior: 'smooth' });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Tamanho do texto">
        <span className="text-apoio font-semibold">Tamanho do texto</span>
        <Botao variante="secundario" tamanho="compacto" icone={Minus} disabled={tamanho === 'normal'} onClick={() => mudar(-1)}>
          Diminuir
        </Botao>
        <Botao variante="secundario" tamanho="compacto" icone={Plus} disabled={tamanho === 'maior'} onClick={() => mudar(1)}>
          Aumentar
        </Botao>
      </div>
      {c.texto && <p className="text-apoio text-texto-secundario">Leitura de cerca de {minutosDeLeitura(c.texto)} {minutosDeLeitura(c.texto) === 1 ? 'minuto' : 'minutos'}.</p>}
      {retomada !== null && (
        <Botao variante="terciario" tamanho="compacto" icone={Undo2} className="self-start" onClick={voltarAoPonto}>
          Voltar para onde parei
        </Botao>
      )}
      <div ref={artigo} className="flex max-w-leitura flex-col gap-5">
        {(c.texto ?? []).map((p) => (
          <p key={p} className={cx(CLASSE_TAMANHO[tamanho], 'hyphens-auto break-words')}>
            {p}
          </p>
        ))}
      </div>
      {c.fonte && <p className="text-apoio text-texto-secundario">Fonte: {c.fonte}</p>}
      <ConcluirLeitura c={c} />
    </div>
  );
}

/**
 * PDF e e-book (A31) com o leitor de PDF do próprio navegador, sem biblioteca extra (DT-052).
 * Onde o navegador mostra PDF na página, há botões de página e a última página fica salva.
 * Onde não mostra (muitos celulares Android), o material abre no leitor do aparelho.
 */
export function LeitorPdf({ conteudo: c }: { conteudo: Conteudo }) {
  const { arquivoLocal } = useBibliotecaPessoal();
  const { estado: conexao } = useConexao();
  const { salvo, gravar } = useGravarLeitura(c);
  const caixa = useRef<HTMLDivElement>(null);
  const total = c.paginas;
  const [pagina, setPagina] = useState(() => Math.min(Math.max(1, salvo?.paginaAtual ?? 1), total ?? Number.MAX_SAFE_INTEGER));
  const local = arquivoLocal(c.id);
  const arquivo = useOrigemArquivo(local ? null : c.id, local ?? c.arquivoUrl);
  const origem = arquivo.url;
  const naPagina = typeof navigator !== 'undefined' && navigator.pdfViewerEnabled === true;
  const detalhes = [total ? `${total} páginas` : null, c.tamanhoBytes ? formatarTamanho(c.tamanhoBytes) : null].filter(Boolean).join(' · ');

  if (arquivo.situacao === 'carregando') return <Carregando />;
  if (!origem) return <Alerta tom="informacao" titulo="Material indisponível no momento">Este material ainda não está disponível. Tente de novo mais tarde.</Alerta>;
  if (!local && conexao === 'offline')
    return (
      <Alerta tom="informacao" titulo="Disponível quando a internet voltar">
        Este conteúdo ainda não foi baixado para usar sem internet.
      </Alerta>
    );

  const irPara = (n: number) => {
    setPagina(n);
    gravar({ paginaAtual: n });
  };
  const abrir = (
    <a href={origem} target="_blank" rel="noopener noreferrer" className={classesBotao({ variante: 'secundario', tamanho: 'compacto' })}>
      <ExternalLink aria-hidden size={20} /> Abrir o material
      <span className="sr-only"> (abre em outra janela)</span>
    </a>
  );

  if (!naPagina)
    return (
      <div className="flex flex-col items-start gap-3 rounded-grande border border-borda bg-card p-5">
        <p className="font-semibold">{c.titulo}</p>
        {detalhes && <p className="text-apoio text-texto-secundario">{detalhes}</p>}
        <p className="text-texto-secundario">Neste aparelho, o material abre no leitor de PDF do próprio aparelho. Lá você pode passar as páginas e ampliar.</p>
        {abrir}
        <ConcluirLeitura c={c} />
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      {detalhes && <p className="text-apoio text-texto-secundario">{detalhes}</p>}
      <div ref={caixa} className="flex flex-col gap-3 bg-fundo">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Botao variante="secundario" tamanho="compacto" icone={ArrowLeft} disabled={pagina <= 1} onClick={() => irPara(pagina - 1)}>
            Página anterior
          </Botao>
          <p className="font-semibold numeros-tabulares" aria-live="polite">
            Página {pagina}
            {total ? ` de ${total}` : ''}
          </p>
          <Botao variante="secundario" tamanho="compacto" iconeDireita={ArrowRight} disabled={total !== null && pagina >= total} onClick={() => irPara(pagina + 1)}>
            Próxima página
          </Botao>
        </div>
        <iframe key={pagina} src={`${origem}#page=${pagina}`} title={`${c.titulo}, página ${pagina}`} className="altura-leitor w-full rounded-medio border border-borda bg-superficie" />
      </div>
      <div className="flex flex-wrap gap-3">
        {abrir}
        {typeof document !== 'undefined' && document.fullscreenEnabled && (
          <Botao variante="terciario" tamanho="compacto" icone={Maximize} onClick={() => void caixa.current?.requestFullscreen().catch(() => undefined)}>
            Ver em tela cheia
          </Botao>
        )}
      </div>
      <p className="text-apoio text-texto-secundario">Para ampliar, use também os botões de zoom do próprio leitor ou o gesto de pinça.</p>
      <ConcluirLeitura c={c} />
    </div>
  );
}
