/**
 * Normalização do registro de operações administrativas.
 *
 * O servidor grava em `dados_administrativos` (módulo governanca, coleção operacoes)
 * um formato mais simples que o contrato da tela. Registros antigos têm só
 * `por` (nome ou e-mail de quem fez) e não têm `autor` nem `modulo`. Aqui os dois
 * formatos viram `RegistroAdministrativo`, sem inventar identificador que não existe.
 */
import { MODULOS } from '@/config/modulos';
import type { ModuloChave, RegistroAdministrativo } from '@/types';

/** Linha crua como está gravada, antes da normalização. */
export interface OperacaoGravada {
  id?: unknown;
  em?: unknown;
  por?: unknown;
  autor?: { id?: unknown; nome?: unknown; perfil?: unknown } | null;
  modulo?: unknown;
  acao?: unknown;
  alvo?: { tipo?: unknown; id?: unknown; rotulo?: unknown } | null;
  detalhe?: unknown;
}

const texto = (valor: unknown, padrao = ''): string => (typeof valor === 'string' ? valor : valor === null || valor === undefined ? padrao : String(valor));

const moduloValido = (valor: unknown): ModuloChave => {
  const modulo = texto(valor);
  return (modulo in MODULOS ? modulo : 'governanca') as ModuloChave;
};

export function normalizarOperacao(o: OperacaoGravada): RegistroAdministrativo {
  const autor = o.autor ?? {};
  const alvo = o.alvo ?? {};
  return {
    id: texto(o.id),
    em: texto(o.em),
    autor: {
      id: texto(autor.id),
      // Registro antigo: o campo `por` guardava o nome (ou o e-mail) do responsável.
      nome: texto(autor.nome) || texto(o.por) || 'Responsável não identificado',
      perfil: autor.perfil === 'master' ? 'master' : 'administrador',
    },
    modulo: moduloValido(o.modulo),
    acao: texto(o.acao),
    alvo: {
      tipo: texto(alvo.tipo, 'administrador') as RegistroAdministrativo['alvo']['tipo'],
      id: alvo.id ? String(alvo.id) : null,
      rotulo: texto(alvo.rotulo),
    },
    detalhe: texto(o.detalhe),
  };
}

/**
 * A operação pertence à pessoa?
 * Pelo id quando o registro tem `autor.id`. Nos registros antigos, o nome guardado
 * era o e-mail do administrador: comparar com o e-mail da ficha evita perder o histórico.
 */
export function operacaoDaPessoa(o: RegistroAdministrativo, usuarioId: string, email: string): boolean {
  if (o.autor.id) return o.autor.id === usuarioId;
  return email.trim() !== '' && o.autor.nome.trim().toLowerCase() === email.trim().toLowerCase();
}
