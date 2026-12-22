import { ArrowRight, CircleHelp } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { BotaoLink } from '@/components/ui/Botao';
import { BotaoVoltar } from '@/components/ui/BotaoVoltar';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { EsqueletoLista } from '@/components/ui/Carregando';
import { EstadoErro, EstadoVazio } from '@/components/ui/Estados';
import { SeloStatus } from '@/components/ui/SeloStatus';
import { useSessao } from '@/contexts/SessaoContext';
import { AvisoDemonstracao } from '@/features/acesso/AvisoDemonstracao';
import { ListaBeneficios, SemContratacaoNaEquipe, ValoresPlano, textoCobranca } from '@/features/comercial/Comercial';
import { useConsulta } from '@/hooks/useConsulta';
import { preverCupom, inclusoNoPlano, listarPlanosAtivos, operacaoPara, type InclusoNoPlano } from '@/services/comercial';
import { listarConteudos, listarJornadas } from '@/services/conteudos';
import type { Assinatura, OperacaoAssinatura, Plano } from '@/types';
import { formatarMoeda } from '@/utils/formatacao';

const ACAO: Record<OperacaoAssinatura, string> = {
  contratacao: 'Escolher este plano',
  renovacao: 'Renovar este plano',
  alteracao: 'Trocar para este plano',
  reativacao: 'Reativar com este plano',
};

const GRUPOS: Array<{ chave: keyof Omit<InclusoNoPlano, 'exclusivos'>; titulo: string }> = [
  { chave: 'travessias', titulo: 'Travessias' },
  { chave: 'retiros', titulo: 'Retiros' },
  { chave: 'treinamentos', titulo: 'Treinamentos' },
  { chave: 'cursos', titulo: 'Séries e cursos' },
];

/**
 * A66 Planos disponíveis: lidos da base de planos, nunca fixados na tela. Sem contador de
 * urgência, desconto fictício ou plano "mais popular" (PROMPT 08, seção 18).
 */
export function Planos() {
  const { sessao, assinatura } = useSessao();
  const [params] = useSearchParams();
  const renovar = params.get('acao') === 'renovar';
  const consulta = useConsulta(async () => {
    const [planos, jornadas, conteudos] = await Promise.all([listarPlanosAtivos(), listarJornadas(), listarConteudos({})]);
    return { planos, jornadas, conteudos };
  }, []);

  const titulo = renovar ? 'Renovar assinatura' : assinatura && operacaoPara(assinatura, assinatura.planoId) === 'reativacao' ? 'Reativar assinatura' : 'Planos disponíveis';
  const cabecalho = (
    <CabecalhoPagina
      antes={<BotaoVoltar destinoPadrao="/app/perfil/assinatura" />}
      titulo={titulo}
      descricao="Compare o valor total, a duração e o que cada plano inclui. Seu número de assinante continua o mesmo em qualquer plano."
    />
  );
  if (sessao && !sessao.assinante)
    return (
      <>
        {cabecalho}
        <SemContratacaoNaEquipe />
      </>
    );

  return (
    <>
      {cabecalho}
      {consulta.situacao === 'erro' ? (
        <EstadoErro titulo="Não foi possível carregar os planos" aoTentarNovamente={consulta.recarregar} />
      ) : !consulta.dados ? (
        <EsqueletoLista linhas={3} rotulo="Carregando planos" />
      ) : consulta.dados.planos.length === 0 ? (
        <EstadoVazio titulo="Nenhum plano disponível agora" descricao="Volte mais tarde ou fale com a Ajuda com o aplicativo." />
      ) : (
        <div className="flex flex-col gap-6">
          {renovar && assinatura && <p>Renovar no mesmo plano mantém suas condições. Você também pode escolher outro plano.</p>}
          <ul aria-label="Planos" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {ordenar(consulta.dados.planos, assinatura, renovar).map((plano) => (
              <li key={plano.id}>
                <CartaoPlano plano={plano} assinatura={assinatura} incluso={inclusoNoPlano(plano, consulta.dados?.jornadas ?? [], consulta.dados?.conteudos ?? [])} />
              </li>
            ))}
          </ul>
          {consulta.dados.planos.some((p) => p.ilustrativo) && (
            <AvisoDemonstracao>Os valores são ilustrativos e servem só para conhecer o aplicativo. Nenhuma cobrança é feita nesta versão.</AvisoDemonstracao>
          )}
        </div>
      )}
      <div className="mt-8">
        <BotaoLink to="/app/ajuda/contratar" variante="secundario" icone={CircleHelp} larguraTotal>
          Ajuda para escolher e contratar
        </BotaoLink>
      </div>
    </>
  );
}

/** Plano atual primeiro ao renovar; nos demais casos, a ordem configurada na base. */
function ordenar(planos: Plano[], assinatura: Assinatura | null, renovar: boolean): Plano[] {
  if (!renovar || !assinatura) return planos;
  return [...planos].sort((a, b) => Number(b.id === assinatura.planoId) - Number(a.id === assinatura.planoId));
}

function CartaoPlano({ plano, assinatura, incluso }: { plano: Plano; assinatura: Assinatura | null; incluso: InclusoNoPlano }) {
  const operacao = operacaoPara(assinatura, plano.id);
  const ofertaPix = useConsulta(async () => (plano.metodos.includes('pix') ? await preverCupom(plano.id, '', 'pix').catch(() => null) : null), [plano.id]);
  const atual = assinatura?.planoId === plano.id && operacao === 'renovacao';
  const grupos = GRUPOS.filter((g) => incluso[g.chave].length > 0);
  const tituloId = `plano-${plano.id}`;
  return (
    <article aria-labelledby={tituloId} className="flex h-full flex-col gap-4 rounded-grande border border-borda bg-card p-5">
      <header className="flex flex-col gap-2">
        {atual && <SeloStatus tom="sucesso">Seu plano atual</SeloStatus>}
        <h2 id={tituloId} className="font-titulo text-titulo-secao font-semibold">
          {plano.nome}
        </h2>
        <p className="text-texto-secundario">{plano.descricao}</p>
      </header>
      <ValoresPlano plano={plano} />
      {ofertaPix.dados?.valido && <p className="font-semibold numeros-tabulares">À vista no PIX: {formatarMoeda(ofertaPix.dados.finalCentavos)}.</p>}
      <p className="text-apoio">{textoCobranca(plano)}</p>
      <section aria-label={`Benefícios do plano ${plano.nome}`} className="flex flex-col gap-2">
        <h3 className="font-semibold">O que está incluído</h3>
        <ListaBeneficios beneficios={plano.beneficios} rotulo={`Benefícios do plano ${plano.nome}`} />
      </section>
      {grupos.length > 0 && (
        <section aria-label={`Jornadas do plano ${plano.nome}`} className="flex flex-col gap-2">
          <h3 className="font-semibold">Jornadas e cursos neste plano</h3>
          <dl className="flex flex-col gap-2 text-apoio">
            {grupos.map((g) => (
              <div key={g.chave}>
                <dt className="font-semibold">{g.titulo}</dt>
                <dd className="text-texto-secundario">{incluso[g.chave].map((j) => j.titulo).join(', ')}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <p className="text-apoio text-texto-secundario">{plano.renovacao}</p>
      <div className="mt-auto pt-2">
        <BotaoLink to={`/app/checkout/${plano.id}`} variante={atual ? 'primario' : 'secundario'} iconeDireita={ArrowRight} larguraTotal aria-label={`${ACAO[operacao]}: ${plano.nome}`}>
          {ACAO[operacao]}
        </BotaoLink>
      </div>
    </article>
  );
}
