import { useSessao } from '@/contexts/SessaoContext';
import { useConsulta } from '@/hooks/useConsulta';
import { listarRegistros } from '@/services/diario';

/** Registros do diário da pessoa da sessão. Outra conta nunca vê estes dados (DT-056). */
export function useRegistrosDiario() {
  const { sessao } = useSessao();
  const assinanteId = sessao?.assinante?.id ?? '';
  const consulta = useConsulta(() => (assinanteId ? listarRegistros(assinanteId) : Promise.resolve([])), [assinanteId]);
  return { assinanteId, ...consulta };
}
