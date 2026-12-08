/**
 * Simulação do Motor de Distribuição 365 na Fase 1. A regra pura está em `utils/distribuicao.ts`
 * (PROMPT 11), a mesma usada pelo simulador administrativo. Na Fase 2 a decisão acontece no
 * servidor, que grava a distribuição com chave única (RN-04.9).
 */
export { decidirDistribuicao, type DecisaoMotor, type EntradaMotor } from '@/utils/distribuicao';
