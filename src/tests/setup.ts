import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { clienteConsulta } from '@/lib/consulta';
import { audioSimulado, instalarAudioSimulado } from './audio';

// Espera padrão de 1 s do Testing Library é curta nesta máquina: telas inteiras
// no jsdom passam disso sob carga e falhavam sem erro real (PD-152). Continua
// falhando de verdade se a tela não resolver em 5 s.
configure({ asyncUtilTimeout: 8000 });

// Nos testes cada leitura busca de novo: o cache é curto em produção, mas um teste não
// pode depender do tempo entre duas ações para enxergar a gravação que acabou de fazer.
clienteConsulta.setDefaultOptions({
  // Sem repetição: uma falha esperada termina na hora, em vez de somar segundos de espera.
  queries: { ...clienteConsulta.getDefaultOptions().queries, staleTime: 0, retry: 0 },
});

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
  // O cache é por arquivo de teste: um teste não pode herdar a leitura do anterior.
  clienteConsulta.clear();
  audioSimulado.reiniciar();
  localStorage.clear();
  sessionStorage.clear();
  document.documentElement.removeAttribute('data-texto');
  document.documentElement.removeAttribute('data-contraste');
  document.documentElement.removeAttribute('data-movimento');
});
