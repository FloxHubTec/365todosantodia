import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DataCivil } from '@/types';
import { cx } from '@/utils/classes';
import { diaDaSemana, gradeDoMes, mesDe, mesmoMes, nomeDoMes, somarDias, somarMeses, type MesCivil } from '@/utils/datas';
import { formatarDiaMes } from '@/utils/formatacao';
import { Botao } from './Botao';

export interface MarcaDia {
  /** Texto lido pelo leitor de tela e mostrado na área de detalhes (nunca só cor). */
  texto: string;
  /** Sinal visual curto dentro da célula: emoji do humor, ícone ou número. */
  sinal?: ReactNode;
}

interface Props {
  mes: MesCivil;
  aoMudarMes: (mes: MesCivil) => void;
  selecionado: DataCivil | null;
  aoSelecionar: (data: DataCivil) => void;
  hoje: DataCivil;
  marca?: (data: DataCivil) => MarcaDia | null;
  /** Nome do calendário para leitores de tela, por exemplo "Calendário emocional". */
  rotulo: string;
}

const SEMANA = [
  ['D', 'domingo'],
  ['S', 'segunda-feira'],
  ['T', 'terça-feira'],
  ['Q', 'quarta-feira'],
  ['Q', 'quinta-feira'],
  ['S', 'sexta-feira'],
  ['S', 'sábado'],
] as const;

/**
 * Calendário mensal compartilhado pelo Diário e pelo Planner (PROMPT 07, seção 43). Cada dia é
 * um botão com o nome completo e a marca em texto; setas do teclado andam pelos dias,
 * Home e End vão ao início e ao fim da semana. Os detalhes do dia ficam fora da grade, numa
 * área de leitura fácil (seção 18). Abaixo de 360 px a célula tem cerca de 44 px; quem
 * preferir usa a lista, sempre oferecida junto (PD-119).
 */
export function CalendarioMensal({ mes, aoMudarMes, selecionado, aoSelecionar, hoje, marca, rotulo }: Props) {
  const grade = gradeDoMes(mes);
  const caixa = useRef<HTMLDivElement>(null);
  const foco = selecionado && mesmoMes(selecionado, mes) ? selecionado : mesmoMes(hoje, mes) ? hoje : (grade.flat().find(Boolean) ?? hoje);

  const irPara = (data: DataCivil) => {
    if (!mesmoMes(data, mes)) aoMudarMes(mesDe(data));
    aoSelecionar(data);
    // Depois de renderizar, o foco segue o dia escolhido.
    requestAnimationFrame(() => caixa.current?.querySelector<HTMLButtonElement>(`[data-dia="${data}"]`)?.focus());
  };
  const teclas = (e: KeyboardEvent<HTMLButtonElement>, data: DataCivil) => {
    const passo = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (passo) {
      e.preventDefault();
      irPara(somarDias(data, passo));
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      irPara(somarDias(data, e.key === 'Home' ? -diaDaSemana(data) : 6 - diaDaSemana(data)));
    }
  };

  return (
    <div ref={caixa} className="flex flex-col gap-3" role="group" aria-label={rotulo}>
      <p className="font-titulo text-titulo-destaque font-semibold first-letter:uppercase" aria-live="polite">
        {nomeDoMes(mes)}
      </p>
      <div className="flex flex-wrap justify-between gap-2">
        <Botao variante="secundario" tamanho="compacto" icone={ChevronLeft} onClick={() => aoMudarMes(somarMeses(mes, -1))}>
          Mês anterior
        </Botao>
        <Botao variante="secundario" tamanho="compacto" iconeDireita={ChevronRight} onClick={() => aoMudarMes(somarMeses(mes, 1))}>
          Próximo mês
        </Botao>
      </div>
      <table className="w-full table-fixed border-separate border-spacing-1">
        <caption className="sr-only">
          {rotulo}, {nomeDoMes(mes)}. Use as setas do teclado para mudar de dia.
        </caption>
        <thead>
          <tr>
            {SEMANA.map(([letra, nome]) => (
              <th key={nome} scope="col" className="text-legenda font-semibold text-texto-secundario">
                <abbr title={nome} className="no-underline">
                  {letra}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grade.map((semana, i) => (
            <tr key={i}>
              {semana.map((data, j) =>
                data ? (
                  <td key={data} className="p-0">
                    <DiaCalendario data={data} marca={marca?.(data) ?? null} selecionado={data === selecionado} ehHoje={data === hoje} focavel={data === foco} aoEscolher={() => aoSelecionar(data)} aoTeclar={(e) => teclas(e, data)} />
                  </td>
                ) : (
                  <td key={`vazio-${i}-${j}`} aria-hidden />
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DiaCalendario({ data, marca, selecionado, ehHoje, focavel, aoEscolher, aoTeclar }: { data: DataCivil; marca: MarcaDia | null; selecionado: boolean; ehHoje: boolean; focavel: boolean; aoEscolher: () => void; aoTeclar: (e: KeyboardEvent<HTMLButtonElement>) => void }) {
  const rotulo = [formatarDiaMes(data), ehHoje ? 'hoje' : null, marca?.texto ?? 'sem registro'].filter(Boolean).join(', ');
  return (
    <button
      type="button"
      data-dia={data}
      tabIndex={focavel ? 0 : -1}
      aria-label={rotulo}
      aria-pressed={selecionado}
      aria-current={ehHoje ? 'date' : undefined}
      onClick={aoEscolher}
      onKeyDown={aoTeclar}
      className={cx(
        'flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-medio border-[1.5px] py-1 text-apoio font-semibold numeros-tabulares foco-visivel transicao-rapida',
        selecionado ? 'border-destaque bg-card-selecionado text-destaque' : marca ? 'border-borda bg-card hover:bg-card-selecionado' : 'border-transparent hover:bg-card',
        ehHoje && !selecionado && 'border-borda-controle',
      )}
    >
      <span>{Number(data.slice(8))}</span>
      {marca?.sinal && (
        <span aria-hidden className="text-legenda leading-none">
          {marca.sinal}
        </span>
      )}
    </button>
  );
}
