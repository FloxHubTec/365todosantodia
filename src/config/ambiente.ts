/** Configuração do ambiente de execução. Nenhum segredo aqui (SEGURANCA_E_PRIVACIDADE). */
export const ehDesenvolvimento = import.meta.env.DEV;
export const ehTeste = import.meta.env.MODE === 'test';

/** Latência simulada dos adaptadores mock, para exercitar estados de carregamento. */
export const latenciaSimuladaMs = ehTeste ? 0 : ehDesenvolvimento ? 250 : 0;

/** Fase 2 usa o adaptador escolhido no ambiente; sem valor, a demonstração (DT-004). */
export type ProvedorDados = 'mock' | 'supabase';
export const provedorDados: ProvedorDados = import.meta.env.VITE_PROVEDOR_DADOS === 'supabase' ? 'supabase' : 'mock';

/**
 * Envio da fila local ao servidor Next.js. Desligado por padrão: o aplicativo
 * funciona sem o servidor e não deve gerar erro de conexão no console.
 */
export const sincronizacaoAutomatica = import.meta.env.VITE_SINCRONIZACAO_AUTOMATICA === 'true';

/** Endereço público da API do servidor Next.js, sem barra no fim. Vazio quando não há servidor configurado. */
export const servidorUrl = (import.meta.env.VITE_SERVIDOR_URL ?? '').trim().replace(/\/$/, '');

export const LOCALIDADE = 'pt-BR';
export const FUSO_HORARIO = 'America/Recife';
export const MOEDA = 'BRL';

/** Domínio público de produção, usado quando não há navegador para informar a origem. */
export const ORIGEM_PUBLICA_PADRAO = 'https://365todosantodia.com.br';

/**
 * Origem pública do aplicativo em uso, base dos links das mensagens.
 * No navegador é a origem aberta; sem `window` (testes em Node, SSR), o domínio de produção.
 */
export const origemAplicativo = (): string => (typeof window === 'undefined' ? ORIGEM_PUBLICA_PADRAO : window.location.origin);
