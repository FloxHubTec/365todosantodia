import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { audioSimulado, instalarAudioSimulado } from './audio';

// Espera padrão de 1 s do Testing Library é curta nesta máquina: telas inteiras
// no jsdom passam disso sob carga e falhavam sem erro real (PD-152). Continua
// falhando de verdade se a tela não resolver em 5 s.
configure({ asyncUtilTimeout: 5000 });

// jsdom não implementa <dialog> modal nem matchMedia.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

if (!window.matchMedia) {
  window.matchMedia = vi.fn().mockImplementation((consulta: string) => ({
    matches: false,
    media: consulta,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

instalarAudioSimulado();


afterEach(() => {
  cleanup();
  audioSimulado.reiniciar();
  localStorage.clear();
  sessionStorage.clear();
  document.documentElement.removeAttribute('data-texto');
  document.documentElement.removeAttribute('data-contraste');
  document.documentElement.removeAttribute('data-movimento');
});
