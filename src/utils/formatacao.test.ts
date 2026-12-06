import { describe, expect, it } from 'vitest';
import { formatarData, formatarDuracaoCurta, formatarMoeda, formatarTempoPlayer, iniciais, periodoDoDia, primeiroNome, saudacao } from './formatacao';
import { ehNumeroAssinanteValido } from './assinante';

describe('formatação pt-BR', () => {
  it('formata centavos inteiros em reais', () => {
    expect(formatarMoeda(12000)).toBe('R$ 120,00');
    expect(formatarMoeda(123456789)).toBe('R$ 1.234.567,89');
    expect(formatarMoeda(0)).toBe('R$ 0,00');
    expect(formatarMoeda(-4500)).toBe('−R$ 45,00');
  });

  it('usa o fuso America/Recife nas datas', () => {
    // 02:30 UTC de 06/12 ainda é 05/12 em Recife (UTC−3).
    expect(formatarData('2026-12-06T02:30:00.000Z')).toBe('05/12/2026');
  });

  it('define o período do dia pelo horário de Recife', () => {
    expect(periodoDoDia(new Date('2026-12-05T11:00:00Z'))).toBe('manha'); // 08h
    expect(periodoDoDia(new Date('2026-12-05T15:00:00Z'))).toBe('tarde'); // 12h
    expect(periodoDoDia(new Date('2026-12-05T21:00:00Z'))).toBe('noite'); // 18h
    expect(saudacao(new Date('2026-12-05T11:00:00Z'))).toBe('Bom dia');
  });

  it('formata durações e tempo do player', () => {
    expect(formatarDuracaoCurta(300)).toBe('5 min');
    expect(formatarTempoPlayer(75)).toBe('1:15');
  });

  it('extrai nome e iniciais', () => {
    expect(primeiroNome('  Maria Aparecida Souza ')).toBe('Maria');
    expect(iniciais('Maria Aparecida Souza')).toBe('MS');
    expect(iniciais('Carla')).toBe('C');
  });

  it('valida o número público do assinante', () => {
    expect(ehNumeroAssinanteValido('365-12345678')).toBe(true);
    expect(ehNumeroAssinanteValido('365-02345678')).toBe(false);
    expect(ehNumeroAssinanteValido('365-1234567')).toBe(false);
  });
});
