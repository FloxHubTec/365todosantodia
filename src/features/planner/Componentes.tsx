import { ArrowDown, ArrowUp, CalendarDays, CalendarRange, ChevronLeft, ChevronRight, Pencil, Star } from 'lucide-react';
import { Link } from 'react-router';
import { Botao, BotaoLink } from '@/components/ui/Botao';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { TextoPrivado } from '@/features/privacidade/ModoSuporte';
import { alternarConclusao, type OcorrenciaTarefa } from '@/services/planner';
import type { DataCivil, Tarefa } from '@/types';
import { cx } from '@/utils/classes';
import { formatarDiaMes } from '@/utils/formatacao';
import type { Planner } from './usePlanner';

const RECORRENCIA = { nenhuma: null, diaria: 'Todos os dias', semanal: 'Toda semana', mensal: 'Todo mês' } as const;

/** Linha de detalhes em texto: horário, tipo, prioridade, repetição, reprogramação. */
export function detalhesTarefa(t: Tarefa, concluida: boolean): string {
  return [
    t.horario,
    t.tipo === 'compromisso' ? 'Compromisso' : null,
    t.prioridade ? 'Prioridade' : null,
    RECORRENCIA[t.recorrencia],
    t.dataOriginal && t.status === 'reprogramada' ? `Reprogramada de ${formatarDiaMes(t.dataOriginal)}` : null,
    concluida ? 'Realizada' : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/**
 * Tarefa ou compromisso com caixa "Marcar como realizada". No modo "Organizar meu dia"
 * aparecem Subir, Descer e Prioridade: alternativa acessível ao arrastar (seção 39).
 */
export function ItemTarefa({ ocorrencia: { tarefa: t, data, concluida }, p, organizar, aoMover }: { ocorrencia: OcorrenciaTarefa; p: Planner; organizar?: boolean; aoMover?: (direcao: -1 | 1) => void }) {
  return (
    <li className={cx('flex flex-col gap-2 rounded-grande border bg-card p-3', t.prioridade ? 'border-destaque' : 'border-borda')}>
      <div className="flex items-start gap-2 texto-ampliado:flex-wrap">
        {t.prioridade && <Star aria-hidden size={18} className="mt-3 shrink-0 text-destaque" />}
        <div className="min-w-0 flex-1 texto-ampliado:basis-full">
          <CaixaSelecao
            rotulo={
              <>
                <span className="sr-only">Marcar como realizada: </span>
                <span className={cx('hyphens-auto break-words', concluida && 'text-texto-secundario')}>
                  <TextoPrivado curto>{t.titulo}</TextoPrivado>
                </span>
              </>
            }
            descricao={detalhesTarefa(t, concluida) || undefined}
            checked={concluida}
            onChange={() => void p.salvarTarefa(alternarConclusao(t, data))}
          />
        </div>
        <Link to={`/app/planner/tarefas/${t.id}`} className="inline-flex toque-minimo shrink-0 items-center gap-1 rounded-medio px-2 font-semibold text-link foco-visivel">
          <Pencil aria-hidden size={18} />
          <span>
            Editar<span className="sr-only">: {t.titulo}</span>
          </span>
        </Link>
      </div>
      {organizar && (
        <div className="flex flex-wrap gap-2 pl-1">
          <Botao variante="secundario" tamanho="compacto" icone={ArrowUp} onClick={() => aoMover?.(-1)} aria-label={`Subir ${t.titulo}`}>
            Subir
          </Botao>
          <Botao variante="secundario" tamanho="compacto" icone={ArrowDown} onClick={() => aoMover?.(1)} aria-label={`Descer ${t.titulo}`}>
            Descer
          </Botao>
          <Botao variante="secundario" tamanho="compacto" icone={Star} aria-pressed={t.prioridade} onClick={() => void p.salvarTarefa({ ...t, prioridade: !t.prioridade, atualizadaEm: new Date().toISOString() })}>
            {t.prioridade ? 'Tirar da prioridade' : 'Marcar como prioridade'}
          </Botao>
        </div>
      )}
    </li>
  );
}

/** Dia, Semana e Mês, com o dia escolhido preservado no endereço. */
export function VisaoPlanner({ atual, data }: { atual: 'dia' | 'semana' | 'mes'; data: DataCivil }) {
  const itens = [
    { chave: 'dia', texto: 'Meu dia', para: `/app/planner?data=${data}`, icone: CalendarDays },
    { chave: 'semana', texto: 'Minha semana', para: `/app/planner/semana?data=${data}`, icone: CalendarRange },
    { chave: 'mes', texto: 'Meu mês', para: `/app/planner/mes?data=${data}`, icone: CalendarDays },
  ] as const;
  return (
    <nav aria-label="Ver o planner por">
      <ul className="flex flex-wrap gap-2">
        {itens.map(({ chave, texto, para, icone: Icone }) => (
          <li key={chave}>
            <Link
              to={para}
              aria-current={atual === chave ? 'page' : undefined}
              className={cx(
                'inline-flex toque-minimo items-center gap-2 rounded-total border-[1.5px] px-4 font-semibold foco-visivel pressionavel',
                atual === chave ? 'border-destaque bg-card-selecionado text-destaque' : 'border-borda-controle hover:bg-card-selecionado',
              )}
            >
              <Icone aria-hidden size={18} /> {texto}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Anterior, hoje e próximo, com texto (nunca só seta). */
export function NavegarPeriodo({ anterior, proximo, hoje, textoAnterior, textoProximo, textoHoje }: { anterior: string; proximo: string; hoje: string | null; textoAnterior: string; textoProximo: string; textoHoje: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      <BotaoLink to={anterior} variante="secundario" tamanho="compacto" icone={ChevronLeft}>
        {textoAnterior}
      </BotaoLink>
      {hoje && (
        <BotaoLink to={hoje} variante="secundario" tamanho="compacto">
          {textoHoje}
        </BotaoLink>
      )}
      <BotaoLink to={proximo} variante="secundario" tamanho="compacto" iconeDireita={ChevronRight}>
        {textoProximo}
      </BotaoLink>
    </div>
  );
}
