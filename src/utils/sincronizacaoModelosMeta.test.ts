/**
 * Sincronização dos modelos do WhatsApp com a WABA: casamento por nome e
 * idioma, mudanças só nos campos da Meta e comparação do corpo sem exigir o
 * mesmo formato de variável.
 */
import { describe, expect, it } from 'vitest';
import type { ModeloMensagem, ModeloWhatsAppNaMeta } from '@/types';
import { casarModelosComMeta, corpoDivergeDaMeta, metaDoModelo, textoComParametrosMapeados } from './relacionamento';

function local(meta: Partial<NonNullable<ModeloMensagem['meta']>> = {}, extra: Partial<ModeloMensagem> = {}): ModeloMensagem {
  const base: ModeloMensagem = {
    id: 'mod-1',
    nome: 'Vencimento pelo WhatsApp',
    categoria: 'renovacao',
    canal: 'whatsapp',
    titulo: '',
    texto: 'Olá, {{primeiro_nome}}. Sua assinatura vence em {{vencimento}}.',
    status: 'rascunho',
    versao: 1,
    atualizadoEm: '2026-12-18T00:00:00.000Z',
    atualizadoPor: 'Operação FloxHub',
  };
  const comMeta: ModeloMensagem = { ...base, ...extra, meta: { ...metaDoModelo(base), ...meta } };
  return comMeta;
}

function remoto(parcial: Partial<ModeloWhatsAppNaMeta> = {}): ModeloWhatsAppNaMeta {
  return {
    idMeta: '123',
    nome: 'aviso_vencimento',
    idioma: 'pt_BR',
    categoria: 'utilidade',
    situacao: 'aprovado',
    qualidade: 'alta',
    motivoRecusa: null,
    formatoParametros: 'nomeado',
    cabecalho: '',
    corpo: 'Olá, {{primeiro_nome}}. Sua assinatura vence em {{vencimento}}.',
    rodape: '',
    parametros: ['primeiro_nome', 'vencimento'],
    atualizadoEm: '2026-12-18T12:00:00+0000',
    ...parcial,
  };
}

describe('sincronização dos modelos do WhatsApp', () => {
  it('casa pelo nome e idioma da Meta e calcula só o que mudou', () => {
    const { casados, semModeloLocal } = casarModelosComMeta([local({ nome: 'aviso_vencimento' })], [remoto()]);
    expect(semModeloLocal).toEqual([]);
    expect(casados).toHaveLength(1);
    expect(casados[0]?.mudancas).toEqual({
      idMeta: '123',
      situacao: 'aprovado',
      qualidade: 'alta',
      atualizadoEm: '2026-12-18T12:00:00+0000',
    });
  });

  it('não propõe mudança quando o modelo local já está igual à Meta', () => {
    const igual = local({ nome: 'aviso_vencimento', idMeta: '123', situacao: 'aprovado', qualidade: 'alta', atualizadoEm: '2026-12-18T12:00:00+0000' });
    expect(casarModelosComMeta([igual], [remoto()]).casados[0]?.mudancas).toEqual({});
  });

  it('ignora modelos de outro canal e idioma, e lista uma vez o que só existe na Meta', () => {
    const email = local({ nome: 'aviso_vencimento' }, { canal: 'email', meta: undefined });
    const outroIdioma = local({ nome: 'aviso_vencimento', idioma: 'en_US' });
    const { casados, semModeloLocal } = casarModelosComMeta([email, outroIdioma], [remoto(), remoto({ idMeta: '456' })]);
    expect(casados).toEqual([]);
    expect(semModeloLocal.map((m) => m.nome)).toEqual(['aviso_vencimento']);
  });

  it('compara o corpo tratando variável posicional e nomeada como iguais', () => {
    const modelo = local();
    expect(corpoDivergeDaMeta(modelo, remoto({ corpo: 'Olá, {{1}}. Sua assinatura vence em {{2}}.' }))).toBe(false);
    expect(corpoDivergeDaMeta(modelo, remoto({ corpo: 'Olá, {{primeiro_nome}}. Seu plano vence em {{vencimento}}.' }))).toBe(true);
    expect(corpoDivergeDaMeta(modelo, remoto({ corpo: '' }))).toBe(false);
  });

  it('troca os parâmetros mapeados mantendo a ordem e o que não foi escolhido', () => {
    const texto = 'Olá, {{1}}. Seu plano {{2}} vence em {{1}}.';
    expect(
      textoComParametrosMapeados(texto, [
        { origem: '1', destino: 'primeiro_nome' },
        { origem: '2', destino: '' },
      ]),
    ).toBe('Olá, {{primeiro_nome}}. Seu plano {{2}} vence em {{primeiro_nome}}.');
    expect(textoComParametrosMapeados('Sem variável.', [])).toBe('Sem variável.');
  });
});
