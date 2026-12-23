import { PLANO_GRATIS } from '@/utils/acessoInstitucional';
import { CalendarRange, ChevronRight, Circle, CircleCheck, CirclePlay, Clock, Heart, Layers, Lock } from 'lucide-react';
import { CardLink } from '@/components/ui/Card';
import { IndicadorProgresso } from '@/components/ui/IndicadorProgresso';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { acessoAJornada } from '@/services/elegibilidade';
import { resumoJornada, type SituacaoEtapa } from '@/services/jornadas';
import type { EtapaJornada, Jornada } from '@/types';
import { cx } from '@/utils/classes';
import { dataCivil, deDataCivil, formatarData, formatarDiaMes } from '@/utils/formatacao';
import { CapaConteudo } from './CapaConteudo';
import { capaDaJornada } from './capas';
import { ICONE_JORNADA } from './icones';
import { VOCABULARIO } from './rotulos';

/** Endereço canônico de cada coleção: um único lugar, mesmo quando aparece em várias áreas. */
export function rotaDaJornada(j: Pick<Jornada, 'tipo' | 'slug' | 'modulo'>): string {
  if (j.tipo === 'retiro') return `/app/espiritualidade/retiros/${j.slug}`;
  if (j.tipo === 'travessia') return `/app/travessias/${j.slug}`;
  if (j.tipo === 'treinamento' && j.modulo === 'mente') return `/app/mente/treinamentos/${j.slug}`;
  return `/app/escola/series/${j.slug}`;
}

/** Aulas abrem pelo id (A52); etapas de Travessia e retiro, pelo número (A59). */
export const rotaDaEtapa = (j: Pick<Jornada, 'tipo' | 'slug' | 'modulo'>, e: Pick<EtapaJornada, 'id' | 'numero'>) =>
  j.tipo === 'retiro' || j.tipo === 'travessia' ? `${rotaDaJornada(j)}/etapa/${e.numero}` : `/app/escola/aulas/${e.id}`;

export const periodoJornada = (j: Pick<Jornada, 'janela'>) => (j.janela ? `${j.janela.nome}: de ${formatarData(deDataCivil(j.janela.inicio))} a ${formatarData(deDataCivil(j.janela.fim))}` : null);

/** Resumo calculado dos registros do assinante, nunca de percentuais fixos (PROMPT 06, seção 23). */
export function useResumoJornada(j: Jornada) {
  const { participacoes } = useBibliotecaPessoal();
  const { planoAcesso } = useSessao();
  const contexto = { hoje: dataCivil(), planoId: planoAcesso };
  return { resumo: resumoJornada(j, participacoes.get(j.id), contexto), acesso: acessoAJornada(j, contexto), participacao: participacoes.get(j.id) };
}

/** Quantidade e duração em palavras simples: "7 dias", "4 aulas". */
export function tamanhoJornada(j: Jornada): string {
  const v = VOCABULARIO[j.tipo];
  const n = j.etapas.length;
  const partes = [`${n} ${n === 1 ? v.etapa : v.etapas}`];
  if (j.duracaoDias) partes.unshift(`${j.duracaoDias} ${j.duracaoDias === 1 ? 'dia' : 'dias'}`);
  if (j.modulos.length > 0) partes.push(`${j.modulos.length} módulos`);
  return partes.join(' · ');
}

/** Estado da aula ou etapa com ícone e texto, nunca só cor (PROMPT 06, seção 9). */
export function MarcadorEtapa({ situacao, tipo }: { situacao: SituacaoEtapa; tipo: Jornada['tipo'] }) {
  const v = VOCABULARIO[tipo];
  const [Icone, texto, cor] =
    situacao.estado === 'concluida'
      ? [CircleCheck, 'Concluída', 'text-sucesso']
      : situacao.estado === 'fora_do_plano'
        ? [Lock, 'Não incluída no seu plano', 'text-texto-secundario']
        : situacao.estado === 'bloqueada'
          ? [
              Clock,
              situacao.liberaEm
                ? `Disponível em ${formatarDiaMes(situacao.liberaEm)}`
                : situacao.aguarda === 'anterior'
                  ? `Abre quando você concluir a ${v.etapa} anterior`
                  : `Abre ${situacao.etapa.numero - 1} ${situacao.etapa.numero === 2 ? 'dia' : 'dias'} depois que você começar`,
              'text-texto-secundario',
            ]
          : situacao.emAndamento
            ? [CirclePlay, 'Em andamento', 'text-destaque']
            : [Circle, 'Não iniciada', 'text-texto-secundario'];
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-apoio', cor)}>
      <Icone aria-hidden size={18} /> {texto}
    </span>
  );
}

/** Cartão de série, curso, treinamento, Travessia ou retiro (estrutura única, DT-044). */
export function CardJornada({ jornada: j, para }: { jornada: Jornada; para?: string }) {
  const { ehFavorito } = useBibliotecaPessoal();
  const { planoAcesso } = useSessao();
  const { resumo, acesso } = useResumoJornada(j);
  const periodo = periodoJornada(j);
  const v = VOCABULARIO[j.tipo];
  return (
    <CardLink to={para ?? rotaDaJornada(j)} className="flex flex-col gap-4">
      <CapaConteudo url={capaDaJornada(j)} icone={ICONE_JORNADA[j.tipo]} proporcao="larga" />
      <span className="flex flex-col gap-2">
        <span className="sobretitulo text-sobretitulo text-destaque">{v.tipo}</span>
        <span className="flex items-start justify-between gap-3">
          <span className="hyphens-auto break-words font-titulo text-titulo-destaque font-semibold">{j.titulo}</span>
          <ChevronRight aria-hidden size={22} className="mt-1 shrink-0 text-destaque" />
        </span>
        <span className="text-texto-secundario">{j.descricao}</span>
        <span className="flex flex-wrap gap-x-4 gap-y-1 text-apoio text-texto-secundario">
          <span className="inline-flex items-center gap-1.5">
            <Layers aria-hidden size={16} /> {tamanhoJornada(j)}
          </span>
          {periodo && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarRange aria-hidden size={16} /> {periodo}
            </span>
          )}
          {acesso.situacao === 'outro_plano' && (
            <span className="inline-flex items-center gap-1.5">
              <Lock aria-hidden size={16} /> {planoAcesso === PLANO_GRATIS ? 'Disponível para assinantes' : 'Disponível em outro plano'}
            </span>
          )}
          {acesso.situacao === 'antes_do_periodo' && (
            <span className="inline-flex items-center gap-1.5">
              <Clock aria-hidden size={16} /> Começa em {formatarDiaMes(acesso.inicio)}
            </span>
          )}
          {acesso.situacao === 'periodo_encerrado' && (
            <span className="inline-flex items-center gap-1.5">
              <Clock aria-hidden size={16} /> Edição encerrada
            </span>
          )}
          {ehFavorito(j.id) && (
            <span className="inline-flex items-center gap-1.5 text-destaque">
              <Heart aria-hidden size={16} fill="currentColor" /> Favorito
            </span>
          )}
        </span>
        {acesso.situacao === 'liberado' && resumo.concluida ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-sucesso">
            <CircleCheck aria-hidden size={18} /> Concluída
          </span>
        ) : acesso.situacao === 'liberado' && resumo.iniciada ? (
          <IndicadorProgresso rotulo="Seu progresso" atual={resumo.feitas} total={resumo.total} textoValor={`${resumo.feitas} de ${resumo.total} ${v.etapas}`} />
        ) : null}
      </span>
    </CardLink>
  );
}
