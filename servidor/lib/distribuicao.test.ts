import { describe, expect, it } from 'vitest';
import { validarItem, type ItemDistribuicao } from './distribuicao';
import { validarItemFila } from './automacoes';

const uuid = '11111111-1111-4111-8111-111111111111';
const item: ItemDistribuicao = {
  assinanteId: uuid,
  data: '2026-12-14',
  espaco: 'audio_do_dia',
  conteudoId: uuid,
  regra: 'atemporal',
  origem: 'processamento',
  configuracaoVersao: 1,
};

describe('validação da distribuição', () => {
  it('aceita item completo', () => {
    expect(validarItem(item)).toBeNull();
  });

  it('aceita dia sem conteúdo elegível', () => {
    expect(validarItem({ ...item, conteudoId: null, regra: 'sem_inedito' })).toBeNull();
  });

  it('recusa regra incompatível com conteúdo', () => {
    expect(validarItem({ ...item, conteudoId: null, regra: 'atemporal' })).toBe('regra');
    expect(validarItem({ ...item, regra: 'sem_inedito' })).toBe('regra');
  });

  it('recusa data, espaço e versão inválidos', () => {
    expect(validarItem({ ...item, data: '14/12/2026' })).toBe('data');
    expect(validarItem({ ...item, espaco: 'outro' as ItemDistribuicao['espaco'] })).toBe('espaco');
    expect(validarItem({ ...item, configuracaoVersao: 0 })).toBe('versao');
  });
});

describe('validação da fila de automações', () => {
  const base = {
    chave: 'automacao:pessoa:evento-1',
    destinatarioId: uuid,
    canal: 'app' as const,
    evento: { gatilho: 'novo_audio_diario' },
    programadaPara: '2026-12-14T12:00:00.000Z',
  };

  it('aceita item válido', () => {
    expect(validarItemFila(base)).toBeNull();
  });

  it('recusa travessão no evento e dados excessivos', () => {
    expect(validarItemFila({ ...base, evento: { texto: 'a — b' } })).toBe('evento');
    expect(validarItemFila({ ...base, evento: { texto: 'x'.repeat(5000) } })).toBe('evento');
  });

  it('recusa canal desconhecido e chave inválida', () => {
    expect(validarItemFila({ ...base, canal: 'sms' as 'app' })).toBe('canal');
    expect(validarItemFila({ ...base, chave: 'x' })).toBe('chave');
  });
});
