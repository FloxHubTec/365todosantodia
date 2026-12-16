/**
 * Limites de taxa em memória, por rota sensível e identificador.
 *
 * Em produção com várias instâncias, o limite precisa ser compartilhado
 * (por exemplo, no banco). Registrado como pendência de infraestrutura.
 */
interface Janela {
  ate: number;
  contagem: number;
}

const janelas = new Map<string, Janela>();

export interface ResultadoLimite {
  permitido: boolean;
  restantes: number;
}

export function verificarLimite(
  rota: string,
  identificador: string,
  limite: number,
  intervaloMs: number,
  agora = Date.now(),
): ResultadoLimite {
  const chave = `${rota}:${identificador}`;
  const atual = janelas.get(chave);
  if (!atual || atual.ate <= agora) {
    janelas.set(chave, { ate: agora + intervaloMs, contagem: 1 });
    return { permitido: true, restantes: limite - 1 };
  }
  if (atual.contagem >= limite) return { permitido: false, restantes: 0 };
  atual.contagem++;
  return { permitido: true, restantes: limite - atual.contagem };
}

/** Somente para testes: limpa as janelas entre casos. */
export function reiniciarLimites(): void {
  janelas.clear();
}
