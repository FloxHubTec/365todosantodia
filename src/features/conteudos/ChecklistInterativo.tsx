import { useState } from 'react';
import { CalendarPlus, CircleCheck, RotateCcw } from 'lucide-react';
import { Link } from 'react-router';
import { useAvisos } from '@/components/feedback/Avisos';
import { useSessao } from '@/contexts/SessaoContext';
import { novoId } from '@/services/diario';
import { planner } from '@/services/planner';
import { dataCivil } from '@/utils/formatacao';
import { Botao } from '@/components/ui/Botao';
import { CaixaSelecao } from '@/components/ui/Escolhas';
import { IndicadorProgresso } from '@/components/ui/IndicadorProgresso';
import { lerPreferencia, salvarPreferencia } from '@/storage/preferenciasLocais';
import type { Conteudo } from '@/types';

const ehLista = (v: unknown): v is number[] => Array.isArray(v) && v.every((n) => Number.isInteger(n));

/**
 * Checklist das ferramentas práticas. As marcações ficam neste aparelho; ao marcar todos os
 * itens, a ferramenta conta como concluída. "Adicionar ao meu planner" cria tarefas pessoais
 * para hoje, independentes do conteúdo editorial e com a origem guardada (PROMPT 07, seção 28).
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
      <LevarParaPlanner conteudo={conteudo} />
      <p className="text-apoio text-texto-secundario">As marcações ficam salvas neste aparelho.</p>
    </section>
  );
}

function LevarParaPlanner({ conteudo }: { conteudo: Conteudo }) {
  const { sessao } = useSessao();
  const { mostrar } = useAvisos();
  const [feito, setFeito] = useState(false);
  const assinanteId = sessao?.assinante?.id;
  if (!assinanteId) return null;
  const levar = async () => {
    const hoje = dataCivil();
    const agora = new Date().toISOString();
    const origem = { jornadaId: null, etapaId: null, conteudoId: conteudo.id, titulo: conteudo.titulo, rota: `/app/conteudo/${conteudo.id}` };
    try {
      await Promise.all(
        (conteudo.checklist ?? []).map((titulo, i) =>
          planner.tarefas.salvar(assinanteId, { id: novoId(), tipo: 'tarefa', titulo, descricao: null, data: hoje, horario: null, prioridade: false, ordem: 200 + i, categoria: null, status: 'pendente', recorrencia: 'nenhuma', ocorrenciasConcluidas: {}, dataOriginal: null, origem, criadaEm: agora, atualizadaEm: agora, concluidaEm: null }),
        ),
      );
      setFeito(true);
      mostrar({ tom: 'sucesso', mensagem: 'Itens adicionados ao seu planner de hoje.' });
    } catch {
      mostrar({ tom: 'erro', mensagem: 'Não foi possível salvar. Tente novamente.' });
    }
  };
  return feito ? (
    <Link to="/app/planner" className="inline-flex toque-minimo items-center gap-2 self-start font-semibold text-link underline underline-offset-4 foco-visivel">
      <CalendarPlus aria-hidden size={18} /> Ver no meu planner
    </Link>
  ) : (
    <Botao variante="secundario" tamanho="compacto" icone={CalendarPlus} className="self-start" onClick={() => void levar()}>
      Adicionar ao meu planner
    </Botao>
  );
}
