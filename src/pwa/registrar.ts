/**
 * Service worker e atualização (PROMPT 15, seções 7 e 23). Só registra no build de produção: em
 * desenvolvimento nada fica guardado no cache. Uma nova versão fica esperando até a pessoa
 * escolher "Atualizar agora"; a página só recarrega nesse caso, para nunca interromper uma
 * anotação em andamento. Os registros pessoais ficam na base local e não mudam com a atualização.
 */
let registro: ServiceWorkerRegistration | null = null;
let disponivel = false;
let aplicando = false;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

function marcarDisponivel() {
  disponivel = true;
  avisar();
}

export function registrarServiceWorker() {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (aplicando) window.location.reload();
  });
  const registrar = () =>
    navigator.serviceWorker
      .register(`/sw.js?v=${encodeURIComponent(__VERSAO_BUILD__)}`)
      .then((r) => {
        registro = r;
        if (r.waiting && navigator.serviceWorker.controller) marcarDisponivel();
        r.addEventListener('updatefound', () => {
          const novo = r.installing;
          novo?.addEventListener('statechange', () => {
            if (novo.state === 'installed' && navigator.serviceWorker.controller) marcarDisponivel();
          });
        });
      })
      .catch(() => undefined);
  if (document.readyState === 'complete') void registrar();
  else window.addEventListener('load', () => void registrar(), { once: true });
}

export const atualizacaoDisponivel = () => disponivel;

export function aoMudarAtualizacao(f: () => void) {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
}

/** Ativa a versão nova. A página recarrega quando ela assumir. */
export function aplicarAtualizacao() {
  if (!registro?.waiting) return false;
  aplicando = true;
  registro.waiting.postMessage('ATUALIZAR');
  return true;
}

export interface EstadoAplicacaoInstalavel {
  suportado: boolean;
  ativo: boolean;
  versao: string | null;
  caches: string[];
  instalado: boolean;
}

/** Só o que o navegador informa neste aparelho (diagnóstico, seção 25). */
export async function estadoAplicacaoInstalavel(): Promise<EstadoAplicacaoInstalavel> {
  const suportado = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  const instalado = typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
  if (!suportado) return { suportado, ativo: false, versao: null, caches: [], instalado };
  const controlador = navigator.serviceWorker.controller;
  const caches_ = typeof caches === 'undefined' ? [] : (await caches.keys().catch(() => [])).filter((n) => n.startsWith('365-'));
  const versao = controlador ? (new URL(controlador.scriptURL).searchParams.get('v') ?? null) : null;
  return { suportado, ativo: controlador !== null, versao, caches: caches_, instalado };
}
