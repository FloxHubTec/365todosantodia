import { repositorios } from '@/adapters';

/** Aviso exibido nos painéis administrativos (C10). Qualquer conta da equipe lê; só o ADM Master muda. */
export async function obterAvisoEquipe(): Promise<string> {
  try {
    return (await repositorios.governanca.obterConfiguracao()).avisoEquipe;
  } catch {
    return '';
  }
}
