import { latenciaSimuladaMs } from '@/config/ambiente';

/** Responde com uma cópia, depois da latência simulada, como faria um servidor. */
export const esperar = <T,>(valor: T): Promise<T> =>
  new Promise((resolver) => setTimeout(() => resolver(structuredClone(valor)), latenciaSimuladaMs));
