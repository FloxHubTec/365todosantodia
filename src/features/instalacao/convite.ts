/**
 * Guarda o convite de instalação que alguns navegadores oferecem (evento
 * beforeinstallprompt). Só Chrome e derivados oferecem; Safari e Firefox não.
 * O evento só ocorre quando houver manifesto e service worker (PROMPT 15).
 */
interface EventoConviteInstalacao extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let convite: EventoConviteInstalacao | null = null;
let instalado = false;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

export function iniciarConviteInstalacao() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // Sem faixa automática: a pessoa escolhe quando instalar.
    convite = e as EventoConviteInstalacao;
    avisar();
  });
  window.addEventListener('appinstalled', () => {
    instalado = true;
    convite = null;
    avisar();
  });
}

export const conviteDisponivel = () => convite !== null;
export const instalacaoConfirmada = () => instalado;

export function aoMudarConvite(f: () => void) {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
}

/** Abre o convite do navegador. Retorna a escolha da pessoa. */
export async function abrirConvite(): Promise<'aceito' | 'recusado' | 'indisponivel'> {
  if (!convite) return 'indisponivel';
  const atual = convite;
  await atual.prompt();
  const { outcome } = await atual.userChoice;
  convite = null;
  avisar();
  return outcome === 'accepted' ? 'aceito' : 'recusado';
}
