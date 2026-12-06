import { createContext, useContext, type ReactNode } from 'react';
import { Lock } from 'lucide-react';

/**
 * Sessão de suporte do ADM Master (PERMISSOES seção 6; consolidada no PROMPT 14). Quando ativa,
 * as telas reais do assinante continuam iguais, mas todo conteúdo íntimo aparece mascarado:
 * textos do diário, reflexões, gratidão, humor e itens pessoais do planner. O Master vê a
 * estrutura e os estados técnicos, nunca o conteúdo (PROMPT 07, seções 14 e 38).
 */
const Contexto = createContext(false);

export function ProvedorModoSuporte({ ativo, children }: { ativo: boolean; children: ReactNode }) {
  return <Contexto.Provider value={ativo}>{children}</Contexto.Provider>;
}

export const useModoSuporte = () => useContext(Contexto);

export const TEXTO_MASCARADO = 'Conteúdo pessoal protegido';

/** Mostra o texto pessoal ou, na sessão de suporte, a máscara com cadeado. */
export function TextoPrivado({ children, curto }: { children: ReactNode; curto?: boolean }) {
  if (!useModoSuporte()) return <>{children}</>;
  return (
    <span className="inline-flex items-center gap-1.5 text-texto-secundario">
      <Lock aria-hidden size={16} className="shrink-0" />
      {curto ? 'Protegido' : TEXTO_MASCARADO}
    </span>
  );
}
