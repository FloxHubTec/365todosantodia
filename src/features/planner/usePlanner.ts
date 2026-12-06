import { useCallback } from 'react';
import { useAvisos } from '@/components/feedback/Avisos';
import { useSessao } from '@/contexts/SessaoContext';
import { useConsulta } from '@/hooks/useConsulta';
import { registrarOcorrencia } from '@/services/diagnostico';
import { planner } from '@/services/planner';
import type { Habito, Lembrete, Meta, ObservacaoDia, Tarefa } from '@/types';

/**
 * Dados do planner da pessoa da sessão, carregados juntos, e ações com o mesmo tratamento:
 * salva neste aparelho, recarrega, confirma quando faz sentido e, se falhar, avisa em
 * linguagem simples e registra só o código técnico (sem o texto) para o suporte.
 */
export function usePlanner() {
  const { sessao, assinatura } = useSessao();
  const { mostrar } = useAvisos();
  const assinanteId = sessao?.assinante?.id ?? '';
  const consulta = useConsulta(async () => {
    if (!assinanteId) return { tarefas: [], metas: [], habitos: [], lembretes: [], observacoes: [] };
    const [tarefas, metas, habitos, lembretes, observacoes] = await Promise.all([
      planner.tarefas.listar(assinanteId),
      planner.metas.listar(assinanteId),
      planner.habitos.listar(assinanteId),
      planner.lembretes.listar(assinanteId),
      planner.observacoes.listar(assinanteId),
    ]);
    return { tarefas, metas, habitos, lembretes, observacoes };
  }, [assinanteId]);
  const { recarregar } = consulta;

  const executar = useCallback(
    async (acao: () => Promise<void>, sucesso?: string, codigo = 'planner_salvar') => {
      try {
        await acao();
        recarregar();
        if (sucesso) mostrar({ tom: 'sucesso', mensagem: sucesso });
        return true;
      } catch {
        registrarOcorrencia({ tipo: 'falha_salvamento_local', assinanteId, planoId: assinatura?.planoId ?? null, codigo });
        mostrar({ tom: 'erro', mensagem: 'Não foi possível salvar. Tente novamente.' });
        return false;
      }
    },
    [recarregar, mostrar, assinanteId, assinatura?.planoId],
  );

  return {
    assinanteId,
    ...consulta,
    salvarTarefa: (t: Tarefa, msg?: string) => executar(() => planner.tarefas.salvar(assinanteId, t), msg),
    salvarTarefas: (lista: Tarefa[], msg?: string) => executar(async () => void (await Promise.all(lista.map((t) => planner.tarefas.salvar(assinanteId, t)))), msg),
    excluirTarefa: (id: string) => executar(() => planner.tarefas.excluir(assinanteId, id), 'Tarefa excluída.', 'planner_excluir'),
    salvarMeta: (m: Meta, msg?: string) => executar(() => planner.metas.salvar(assinanteId, m), msg),
    excluirMeta: (id: string) => executar(() => planner.metas.excluir(assinanteId, id), 'Meta excluída.', 'planner_excluir'),
    salvarHabito: (h: Habito, msg?: string) => executar(() => planner.habitos.salvar(assinanteId, h), msg),
    excluirHabito: (id: string) => executar(() => planner.habitos.excluir(assinanteId, id), 'Hábito excluído.', 'planner_excluir'),
    salvarLembrete: (l: Lembrete, msg?: string) => executar(() => planner.lembretes.salvar(assinanteId, l), msg),
    excluirLembrete: (id: string) => executar(() => planner.lembretes.excluir(assinanteId, id), 'Lembrete excluído.', 'planner_excluir'),
    salvarObservacao: (o: ObservacaoDia) => executar(() => planner.observacoes.salvar(assinanteId, o), 'Observação salva neste aparelho.'),
  };
}

export type Planner = ReturnType<typeof usePlanner>;
