import { describe, expect, it } from 'vitest';
import { lerModeloEmailParaTeste, problemaNoDestino, renderizarComExemplos } from './emailModelos';

const modeloEmail = {
  canal: 'email',
  nome: 'Boas-vindas por e-mail',
  titulo: 'Sua assinatura do 365 está ativa',
  texto: 'Olá, {{primeiro_nome}}.\n\nSua assinatura do {{plano}} está ativa.',
  status: 'ativo',
};

describe('prévia do modelo de e-mail', () => {
  it('troca as variáveis autorizadas pelos valores de exemplo', () => {
    expect(renderizarComExemplos('Olá, {{primeiro_nome}}. Plano: {{ plano }}.')).toBe('Olá, Maria. Plano: Plano Anual.');
  });

  it('mantém um texto claro para uma variável desconhecida', () => {
    expect(renderizarComExemplos('Token {{token_xyz}}')).toBe('Token Exemplo de token_xyz');
  });
});

describe('destino do teste de e-mail', () => {
  it('aceita um endereço comum', () => {
    expect(problemaNoDestino('maria@exemplo.com')).toBeNull();
  });

  it('recusa vazio, sem domínio e sem arroba', () => {
    expect(problemaNoDestino('')).toMatch(/Informe/);
    expect(problemaNoDestino('maria@')).toMatch(/Confira/);
    expect(problemaNoDestino('maria.exemplo.com')).toMatch(/Confira/);
  });
});

describe('leitura do modelo de e-mail antes do teste', () => {
  it('devolve nome, assunto e texto de um modelo válido', () => {
    expect(lerModeloEmailParaTeste(modeloEmail)).toEqual({
      ok: true,
      modelo: { nome: 'Boas-vindas por e-mail', titulo: 'Sua assinatura do 365 está ativa', texto: modeloEmail.texto },
    });
  });

  it('recusa modelo de outro canal, arquivado, sem assunto ou sem texto', () => {
    expect(lerModeloEmailParaTeste({ ...modeloEmail, canal: 'whatsapp' })).toMatchObject({ ok: false });
    expect(lerModeloEmailParaTeste({ ...modeloEmail, status: 'arquivado' })).toMatchObject({ ok: false, motivo: expect.stringMatching(/arquivado/) });
    expect(lerModeloEmailParaTeste({ ...modeloEmail, titulo: '' })).toMatchObject({ ok: false, motivo: expect.stringMatching(/assunto/) });
    expect(lerModeloEmailParaTeste({ ...modeloEmail, texto: '  ' })).toMatchObject({ ok: false, motivo: expect.stringMatching(/texto/) });
    expect(lerModeloEmailParaTeste(null)).toMatchObject({ ok: false });
  });
});
