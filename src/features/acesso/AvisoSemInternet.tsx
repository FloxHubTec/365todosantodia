import { Alerta } from '@/components/ui/Alerta';
import { useConexao } from '@/contexts/ConexaoContext';

/** Explica, antes de a pessoa tentar, que a ação precisa de internet. */
export function AvisoSemInternet({ mensagem }: { mensagem: string }) {
  const { estado } = useConexao();
  if (estado === 'online') return null;
  return (
    <Alerta tom="atencao" titulo="Você está sem internet" className="mb-6">
      {mensagem}
    </Alerta>
  );
}
