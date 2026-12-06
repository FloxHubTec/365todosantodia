/**
 * jsdom não reproduz mídia. Este simulador implementa o mínimo do elemento de áudio
 * (play, pause, paused, currentTime, duration) e guarda o último elemento usado, para os
 * testes dispararem eventos como "ended".
 */
const tocando = new WeakSet<HTMLMediaElement>();
const tempos = new WeakMap<HTMLMediaElement, number>();
let ultimo: HTMLMediaElement | null = null;
let recusar: 'nenhum' | 'midia' = 'nenhum';

export function instalarAudioSimulado() {
  const proto = HTMLMediaElement.prototype;
  Object.defineProperty(proto, 'paused', { configurable: true, get(this: HTMLMediaElement) { return !tocando.has(this); } });
  Object.defineProperty(proto, 'duration', { configurable: true, get: () => 60 });
  Object.defineProperty(proto, 'ended', { configurable: true, get: () => false });
  Object.defineProperty(proto, 'currentTime', {
    configurable: true,
    get(this: HTMLMediaElement) {
      return tempos.get(this) ?? 0;
    },
    set(this: HTMLMediaElement, v: number) {
      tempos.set(this, v);
    },
  });
  proto.play = function play(this: HTMLMediaElement) {
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- guarda o elemento para o teste disparar eventos
    ultimo = this;
    if (recusar === 'midia') return Promise.reject(new Error('arquivo com defeito'));
    tocando.add(this);
    this.dispatchEvent(new Event('playing'));
    return Promise.resolve();
  };
  proto.pause = function pause(this: HTMLMediaElement) {
    if (tocando.delete(this)) this.dispatchEvent(new Event('pause'));
  };
  proto.load = () => undefined;
}

export const audioSimulado = {
  ultimo: () => ultimo,
  /** Faz a próxima reprodução falhar como arquivo indisponível. */
  falharMidia(ativo = true) {
    recusar = ativo ? 'midia' : 'nenhum';
  },
  terminar() {
    if (!ultimo) return;
    tocando.delete(ultimo);
    ultimo.dispatchEvent(new Event('ended'));
  },
  reiniciar() {
    ultimo = null;
    recusar = 'nenhum';
  },
};
