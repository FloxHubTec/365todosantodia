/**
 * Split por valor fixo multiplicado pelos meses contratados (RN-18.1).
 * Regra pura: a mesma entrada dá sempre a mesma saída, em centavos inteiros.
 * A versão vigente é escolhida pela data da venda e nunca é recalculada depois.
 */
export interface RegraSplit {
  versao: number;
  valorFixoCentavos: number;
  vigenteDesde: string;
  vigenteAte: string | null;
}

export interface ResultadoSplit {
  versao: number;
  meses: number;
  valorFixoCentavos: number;
  /** Remuneração da FloxHub = valor fixo × meses contratados. */
  remuneracaoCentavos: number;
  /** O 365 fica com o restante do líquido. */
  centavos365: number;
}

export function regraVigente(regras: RegraSplit[], data: string): RegraSplit | null {
  const instante = Date.parse(`${data}T12:00:00Z`);
  return (
    regras
      .filter((r) => Date.parse(r.vigenteDesde) <= instante && (r.vigenteAte === null || Date.parse(r.vigenteAte) > instante))
      .sort((a, b) => b.versao - a.versao)[0] ?? null
  );
}

export function calcularSplit(regra: RegraSplit, mes: number, valorLiquidoCentavos: number, meses: number): ResultadoSplit | null {
  if (!Number.isInteger(meses) || meses < 1) return null;
  if (!Number.isInteger(valorLiquidoCentavos) || valorLiquidoCentavos < 0) return null;
  if (regra.versao !== mes) return null;
  const remuneracaoCentavos = regra.valorFixoCentavos * meses;
  if (remuneracaoCentavos > valorLiquidoCentavos) return null;
  return {
    versao: regra.versao,
    meses,
    valorFixoCentavos: regra.valorFixoCentavos,
    remuneracaoCentavos,
    centavos365: valorLiquidoCentavos - remuneracaoCentavos,
  };
}

/** Retorna null quando a regra não cobre o mês ou o valor é insuficiente. */
export function calcularSplitPorData(
  regras: RegraSplit[],
  data: string,
  mes: number,
  valorLiquidoCentavos: number,
  meses: number,
): ResultadoSplit | null {
  const regra = regraVigente(regras, data);
  return regra ? calcularSplit(regra, mes, valorLiquidoCentavos, meses) : null;
}
