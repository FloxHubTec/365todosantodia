import { CalendarRange, ChevronRight, Layers, Lock } from 'lucide-react';
import { CardLink } from '@/components/ui/Card';
import { IndicadorProgresso } from '@/components/ui/IndicadorProgresso';
import { useBibliotecaPessoal } from '@/contexts/BibliotecaPessoalContext';
import { useSessao } from '@/contexts/SessaoContext';
import { liberadoNoPlano } from '@/services/conteudos';
import type { Jornada } from '@/types';
import { deDataCivil, formatarData } from '@/utils/formatacao';
import { CapaConteudo } from './CapaConteudo';
import { ICONE_MODULO } from './icones';

/** Etapas concluídas: todas as peças da etapa concluídas pela regra de conclusão. */
export function useProgressoJornada(j: Jornada) {
  const { progresso } = useBibliotecaPessoal();
  const feitas = j.etapas.filter((e) => e.conteudoIds.every((id) => progresso.get(id)?.concluidoEm)).length;
  return { feitas, total: j.etapas.length };
}

export const periodoJornada = (j: Jornada) => (j.janela ? `${j.janela.nome}: de ${formatarData(deDataCivil(j.janela.inicio))} a ${formatarData(deDataCivil(j.janela.fim))}` : null);

/** Cartão de retiro, Travessia ou treinamento (estrutura única, DT-044). */
export function CardJornada({ jornada: j, para }: { jornada: Jornada; para: string }) {
  const { assinatura } = useSessao();
  const { feitas, total } = useProgressoJornada(j);
  const liberado = liberadoNoPlano(j, assinatura?.planoId ?? null);
  const periodo = periodoJornada(j);
  return (
    <CardLink to={para} className="flex flex-col gap-4">
      <CapaConteudo url={j.capaUrl} icone={ICONE_MODULO[j.modulo]} proporcao="larga" />
      <span className="flex flex-col gap-2">
        <span className="flex items-start justify-between gap-3">
          <span className="font-titulo text-titulo-destaque font-semibold">{j.titulo}</span>
          <ChevronRight aria-hidden size={22} className="mt-1 shrink-0 text-destaque" />
        </span>
        <span className="text-texto-secundario">{j.descricao}</span>
        <span className="flex flex-wrap gap-x-4 gap-y-1 text-apoio text-texto-secundario">
          <span className="inline-flex items-center gap-1.5">
            <Layers aria-hidden size={16} /> {total} {total === 1 ? 'etapa' : 'etapas'}
          </span>
          {periodo && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarRange aria-hidden size={16} /> {periodo}
            </span>
          )}
          {!liberado && (
            <span className="inline-flex items-center gap-1.5">
              <Lock aria-hidden size={16} /> Disponível em outros planos
            </span>
          )}
        </span>
        {liberado && feitas > 0 && <IndicadorProgresso rotulo="Seu progresso" atual={feitas} total={total} textoValor={`${feitas} de ${total} etapas`} />}
      </span>
    </CardLink>
  );
}
