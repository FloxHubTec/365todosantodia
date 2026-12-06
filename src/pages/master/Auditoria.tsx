import { ScrollText } from 'lucide-react';
import { Alerta } from '@/components/ui/Alerta';
import { CabecalhoPagina } from '@/components/ui/Cabecalhos';
import { EstadoVazio } from '@/components/ui/Estados';

/** C23 (visualização da fundação). A central completa chega no PROMPT 14. */
export function Auditoria() {
  return (
    <>
      <CabecalhoPagina variante="admin" sobretitulo="ADM Master FloxHub" titulo="Logs e auditoria" />
      <Alerta tom="informacao" titulo="Área exclusiva do ADM Master" className="mb-6">
        Esta área não pode ser liberada a outros administradores. Registros do diário e de humor nunca aparecem aqui.
      </Alerta>
      <EstadoVazio icone={ScrollText} titulo="Nenhum registro por enquanto" descricao="Os registros de auditoria começam a aparecer quando a operação real for ativada." />
    </>
  );
}
