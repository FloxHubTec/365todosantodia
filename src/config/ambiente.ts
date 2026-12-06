/** Configuração do ambiente de execução. Nenhum segredo aqui (SEGURANCA_E_PRIVACIDADE). */
export const ehDesenvolvimento = import.meta.env.DEV;
export const ehTeste = import.meta.env.MODE === 'test';

/** Latência simulada dos adaptadores mock, para exercitar estados de carregamento. */
export const latenciaSimuladaMs = ehTeste ? 0 : ehDesenvolvimento ? 250 : 0;

/** Fase 1 usa apenas adaptadores simulados (DT-004). */
export const provedorDados = 'mock' as const;

export const LOCALIDADE = 'pt-BR';
export const FUSO_HORARIO = 'America/Recife';
export const MOEDA = 'BRL';
