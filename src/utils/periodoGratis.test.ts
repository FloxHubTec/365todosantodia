import type { Assinatura, EventoAssinatura } from '@/types';
import { faltaEntrarNoGrupo } from './acesso';
import { estaVoltando } from './comercial';
import { describe, expect, it } from 'vitest';
import type { Assinatura } from '@/types';
import { avaliarAcesso } from './acesso';
import { PLANO_GRATIS, planoLibera } from './acessoInstitucional';
import { operacaoPara } from './comercial';
import { formatarData } from './formatacao';

const gratis = { planoId: PLANO_GRATIS, situacao: 'ativa', inicio: '2026-12-23', vencimento: '2026-12-25', reativadaEm: null } as Assinatura;
const em = (iso: string) => avaliarAcesso(gratis, new Date(iso));

describe('período grátis de 3 dias', () => {
  it('quem entra em 23 usa 23, 24 e 25 até o fim do dia e em 26 precisa contratar', () => {
    expect(em('2026-12-23T10:00:00-03:00')).toMatchObject({ condicao: 'periodo_gratis', acessoConteudo: true, diasParaVencer: 3 });
    expect(em('2026-12-25T23:30:00-03:00')).toMatchObject({ condicao: 'periodo_gratis', acessoConteudo: true, diasParaVencer: 1 });
    expect(em('2026-12-26T00:05:00-03:00')).toMatchObject({ condicao: 'periodo_gratis_encerrado', acessoConteudo: false });
  });

  it('só abre o que foi marcado, sem tirar nada de quem paga', () => {
    expect(planoLibera([], PLANO_GRATIS)).toBe(false);
    expect(planoLibera([PLANO_GRATIS], PLANO_GRATIS)).toBe(true);
    expect(planoLibera([PLANO_GRATIS], 'mensal')).toBe(true);
    expect(planoLibera([PLANO_GRATIS, 'anual'], 'mensal')).toBe(false);
  });

  it('contratar durante ou depois do grátis é primeira contratação', () => {
    expect(operacaoPara(gratis, 'mensal', new Date('2026-12-24T12:00:00Z'))).toBe('contratacao');
    expect(operacaoPara(gratis, 'mensal', new Date('2027-01-10T12:00:00Z'))).toBe('contratacao');
  });

  it('mostra a data do banco no dia certo', () => expect(formatarData('2026-12-25')).toContain('25'));
});

describe('quem já teve acesso e contrata', () => {
  const ev = (id: string, tipo: EventoAssinatura['tipo'], em: string, assinanteId = 'a'): EventoAssinatura => ({ id, assinanteId, tipo, em, planoDe: null, planoPara: null, pagamentoId: null });
  const compra = ev('2', 'contratacao', '2026-12-26T10:00:00Z');

  it('recebe a mensagem de volta quando fez o período grátis', () => {
    expect(estaVoltando(compra, [ev('1', 'periodo_gratis', '2026-12-23T10:00:00Z'), compra])).toBe(true);
  });

  it('recebe as boas-vindas comuns quando é a primeira vez', () => {
    expect(estaVoltando(compra, [compra, ev('1', 'periodo_gratis', '2026-12-23T10:00:00Z', 'outra')])).toBe(false);
  });
});

describe('grupo do WhatsApp nos 3 dias grátis', () => {
  const gratis = { planoId: '30000000-0000-4000-8000-000000000000', situacao: 'ativa', inicio: '2026-12-23', vencimento: '2026-12-25' } as Assinatura;
  const agora = new Date('2026-12-24T12:00:00-03:00');

  it('vem antes do aplicativo só durante o grátis e até a confirmação', () => {
    expect(faltaEntrarNoGrupo(gratis, agora)).toBe(true);
    expect(faltaEntrarNoGrupo({ ...gratis, grupoConfirmadoEm: '2026-12-23T23:00:00Z' }, agora)).toBe(false);
    expect(faltaEntrarNoGrupo({ ...gratis, planoId: 'mensal' }, agora)).toBe(false);
    expect(faltaEntrarNoGrupo(gratis, new Date('2026-12-26T12:00:00-03:00'))).toBe(false);
  });
});
