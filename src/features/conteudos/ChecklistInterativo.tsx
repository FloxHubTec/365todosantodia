import { useState } from 'react';
import { CircleCheck, RotateCcw } from 'lucide-react';
import { Botao } from '@/components/ui/Botao';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { IndicadorProgresso } from '@/components/ui/IndicadorProgresso';
import { lerPreferencia, salvarPreferencia } from '@/storage/preferenciasLocais';
import type { Conteudo } from '@/types';

const ehLista = (v: unknown): v is number[] => Array.isArray(v) && v.every((n) => Number.isInteger(n));

/**
 * Checklist das ferramentas práticas. As marcações ficam neste aparelho; ao marcar todos os
 * itens, a ferramenta conta como concluída. Preparado para ligar ao Planner (PROMPT 07).
 */
export function ChecklistInterativo({ conteudo, aoConcluir, concluido }: { conteudo: Conteudo; aoConcluir: () => void; concluido: boolean }) {
  const itens = conteudo.checklist ?? [];
  const chave = `checklist-${conteudo.id}`;
  const [marcados, setMarcados] = useState<number[]>(() => lerPreferencia(chave, ehLista) ?? []);
  const alternar = (i: number) => {
    const novo = marcados.includes(i) ? marcados.filter((n) => n !== i) : [...marcados, i];
    setMarcados(novo);
    salvarPreferencia(chave, novo);
    if (novo.length === itens.length && !concluido) aoConcluir();
  };
  return (
    <section aria-labelledby={`checklist-${conteudo.id}`} className="flex flex-col gap-4">
      <h2 id={`checklist-${conteudo.id}`} className="font-titulo text-titulo-secao font-semibold">
        Checklist
      </h2>
      <IndicadorProgresso rotulo="Itens marcados" atual={marcados.length} total={itens.length} textoValor={`${marcados.length} de ${itens.length}`} />
      <ul className="flex flex-col gap-1 rounded-grande border border-borda bg-card px-4 py-2">
        {itens.map((item, i) => (
          <li key={item}>
            <CaixaSelecao rotulo={item} checked={marcados.includes(i)} onChange={() => alternar(i)} />
          </li>
        ))}
      </ul>
      {concluido && (
        <p className="inline-flex items-center gap-2 font-semibold text-sucesso" role="status">
          <CircleCheck aria-hidden size={20} /> Você concluiu este checklist.
        </p>
      )}
      {marcados.length > 0 && (
        <Botao
          variante="terciario"
          tamanho="compacto"
          icone={RotateCcw}
          className="self-start"
          onClick={() => {
            setMarcados([]);
            salvarPreferencia(chave, []);
          }}
        >
          Desmarcar todos
        </Botao>
      )}
      <p className="text-apoio text-texto-secundario">As marcações ficam salvas neste aparelho.</p>
    </section>
  );
}
