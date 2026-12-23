/**
 * Peças compartilhadas da Administração 365 (PROMPT 09): operador conectado, filtros do painel
 * na URL, rótulos de situação e o selo de situação da assinatura. Fonte única para as telas.
 */
import { PLANO_GRATIS } from '@/utils/acessoInstitucional';
import { diasAte } from '@/utils/crm';
import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { Botao } from '@/components/ui/Botao';
import { Campo, Seletor } from '@/components/ui/Campo';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { useSessao } from '@/contexts/SessaoContext';
import { SITUACAO_ASSINATURA } from '@/features/assinaturas/situacao';
import { operadorDa, type Operador } from '@/services/gestao';
import type { Assinatura, Id, Plano, Segmento, SituacaoAssinatura } from '@/types';
import type { FiltroPainel } from '@/utils/indicadores';
import { descreverPeriodo, OPCOES_PERIODO, periodoDaBusca, periodoNaBusca, resolverPeriodo, type ChavePeriodo } from '@/utils/periodos';
import { dataCivil, formatarData } from '@/utils/formatacao';

/** Quem opera o painel agora. Null fora dos ambientes administrativos. */
export function useOperador(): Operador | null {
  const { sessao, autorizacao } = useSessao();
  return useMemo(() => operadorDa(sessao, autorizacao), [sessao, autorizacao]);
}

export type SituacaoCRM = SituacaoAssinatura | 'sem_assinatura';

export const ROTULOS_SITUACAO: Record<SituacaoCRM, string> = {
  ...(Object.fromEntries(Object.entries(SITUACAO_ASSINATURA).map(([k, v]) => [k, v.texto])) as Record<SituacaoAssinatura, string>),
  sem_assinatura: 'Sem assinatura',
};

export const OPCOES_SITUACAO = (Object.keys(ROTULOS_SITUACAO) as SituacaoCRM[]).map((valor) => ({ valor, texto: ROTULOS_SITUACAO[valor] }));
const ehSituacao = (v: string | null): v is SituacaoCRM => !!v && v in ROTULOS_SITUACAO;

export function SeloSituacao({ assinatura }: { assinatura: (Pick<Assinatura, 'situacao'> & Partial<Pick<Assinatura, 'planoId' | 'vencimento'>>) | null }) {
  if (!assinatura) return <SeloStatus tom="neutro" tamanho="admin">Sem assinatura</SeloStatus>;
  if (assinatura.planoId === PLANO_GRATIS && assinatura.situacao === 'ativa' && assinatura.vencimento) {
    const faltam = diasAte(assinatura.vencimento);
    return (
      <SeloStatus tom={faltam >= 0 ? 'informacao' : 'neutro'} tamanho="admin">
        {faltam < 0 ? 'Grátis encerrado' : faltam === 0 ? 'Grátis, último dia' : `Grátis, faltam ${faltam + 1} dias`}
      </SeloStatus>
    );
  }
  const s = SITUACAO_ASSINATURA[assinatura.situacao];
  return (
    <SeloStatus tom={s.tom} tamanho="admin">
      {s.texto}
    </SeloStatus>
  );
}

/** Filtro do painel guardado na URL: voltar, compartilhar e abrir listas sem perder o contexto. */
export function useFiltroPainel(padrao: ChavePeriodo = '30d'): FiltroPainel {
  const [p] = useSearchParams();
  const chave = p.toString();
  return useMemo(() => {
    const busca = new URLSearchParams(chave);
    const situacao = busca.get('situacao');
    return {
      periodo: periodoDaBusca(busca, new Date(), padrao),
      planoId: busca.get('planoId') || undefined,
      situacao: ehSituacao(situacao) ? situacao : undefined,
      segmentoId: busca.get('segmentoId') || undefined,
    };
  }, [chave, padrao]);
}

/** Parâmetros do filtro para levar adiante em links (lista, ficha e volta ao painel). */
export function buscaDoFiltro(f: FiltroPainel): string {
  const p = periodoNaBusca(f.periodo);
  if (f.planoId) p.set('planoId', f.planoId);
  if (f.situacao) p.set('situacao', f.situacao);
  if (f.segmentoId) p.set('segmentoId', f.segmentoId);
  return p.toString();
}

interface FiltrosProps {
  planos?: Plano[];
  segmentos?: Segmento[];
  /** Situação só faz sentido onde há assinaturas na lista. */
  comSituacao?: boolean;
  /** Indicadores de posição usam a data de hoje; eventos, o período. */
  avisoPosicao?: boolean;
  /** Período quando a URL não traz escolha (central financeira: "Este ano"). */
  padrao?: ChavePeriodo;
  /** Texto no lugar do aviso de posição (ex.: critério de data das listas financeiras). */
  observacao?: string;
}

/** Filtros globais (seção 9): período, plano, situação e segmento, com limpar filtros. */
export function FiltrosPainel({ planos = [], segmentos = [], comSituacao = true, avisoPosicao = true, padrao = '30d', observacao }: FiltrosProps) {
  const [parametros, setParametros] = useSearchParams();
  const filtro = useFiltroPainel(padrao);
  const [de, setDe] = useState(filtro.periodo.de);
  const [ate, setAte] = useState(filtro.periodo.ate);
  const personalizado = filtro.periodo.chave === 'personalizado';

  const alterar = (mudar: (p: URLSearchParams) => void) => {
    const novos = new URLSearchParams(parametros);
    mudar(novos);
    setParametros(novos, { replace: true });
  };
  const definir = (chave: string, valor: string) => alterar((p) => (valor ? p.set(chave, valor) : p.delete(chave)));
  const mudarPeriodo = (chave: ChavePeriodo) => {
    const periodo = resolverPeriodo(chave, new Date(), { de, ate });
    setDe(periodo.de);
    setAte(periodo.ate);
    alterar((p) => periodoNaBusca(periodo, p));
  };
  const temFiltro = ['periodo', 'planoId', 'situacao', 'segmentoId'].some((k) => parametros.has(k));

  return (
    <section aria-label="Filtros" className="mb-6 flex flex-col gap-3 rounded-grande border border-borda bg-superficie p-4">
      <div className="grid gap-3 tablet:grid-cols-2 notebook:grid-cols-4">
        <Seletor tamanho="admin" rotulo="Período" opcoes={OPCOES_PERIODO} value={filtro.periodo.chave} onChange={(e) => mudarPeriodo(e.target.value as ChavePeriodo)} />
        {planos.length > 0 && <Seletor tamanho="admin" rotulo="Plano" opcoes={planos.map((p) => ({ valor: p.id, texto: p.nome }))} opcaoVazia="Todos os planos" value={filtro.planoId ?? ''} onChange={(e) => definir('planoId', e.target.value)} />}
        {comSituacao && <Seletor tamanho="admin" rotulo="Situação da assinatura" opcoes={OPCOES_SITUACAO} opcaoVazia="Todas" value={filtro.situacao ?? ''} onChange={(e) => definir('situacao', e.target.value)} />}
        {segmentos.length > 0 && <Seletor tamanho="admin" rotulo="Segmento" opcoes={segmentos.map((s) => ({ valor: s.id, texto: s.nome }))} opcaoVazia="Toda a base" value={filtro.segmentoId ?? ''} onChange={(e) => definir('segmentoId', e.target.value)} />}
      </div>
      {personalizado && (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            alterar((p) => periodoNaBusca(resolverPeriodo('personalizado', new Date(), { de, ate }), p));
          }}
        >
          <Campo tamanho="admin" rotulo="De" type="date" value={de} max={ate || undefined} onChange={(e) => setDe(e.target.value)} required />
          <Campo tamanho="admin" rotulo="Até" type="date" value={ate} min={de || undefined} onChange={(e) => setAte(e.target.value)} required />
          <Botao type="submit" tamanho="admin" variante="secundario">
            Aplicar período
          </Botao>
        </form>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-admin-legenda text-texto-secundario">
          <span className="font-semibold text-texto">{descreverPeriodo(filtro.periodo)}.</span>
          {avisoPosicao && ` Situações e totais são a posição de hoje, ${formatarData(new Date())}; eventos seguem o período.`}
          {observacao && ` ${observacao}`}
        </p>
        {temFiltro && (
          <Botao
            tamanho="adminPequeno"
            variante="terciario"
            icone={RotateCcw}
            onClick={() => {
              setDe(dataCivil());
              setAte(dataCivil());
              alterar((p) => ['periodo', 'de', 'ate', 'planoId', 'situacao', 'segmentoId'].forEach((k) => p.delete(k)));
            }}
          >
            Limpar filtros
          </Botao>
        )}
      </div>
    </section>
  );
}

/** Nome do plano pelo id, com o texto certo quando a pessoa não tem plano. */
export const nomeDoPlano = (planos: Plano[], id: Id | null | undefined) => planos.find((p) => p.id === id)?.nome ?? 'Sem plano';
