import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { conferirAssinatura, conferirVerificacao, extrairEventos } from './whatsappWebhooks';

const aviso = {
  object: 'whatsapp_business_account',
  entry: [
    {
      id: '102290129340398',
      changes: [
        {
          field: 'messages',
          value: {
            messages: [{ id: 'wamid.1', from: '5511999999999', type: 'text', text: { body: 'conteúdo íntimo' } }],
            statuses: [{ id: 'wamid.2', status: 'delivered' }],
          },
        },
        {
          field: 'message_template_status_update',
          value: { event: 'APPROVED', message_template_id: '123', message_template_name: 'aviso_vencimento' },
        },
      ],
    },
  ],
};

afterEach(() => {
  delete process.env.META_APP_SECRET;
  delete process.env.META_WEBHOOK_VERIFY_TOKEN;
});

describe('avisos do WhatsApp', () => {
  it('guarda só metadados, nunca o texto nem o telefone', () => {
    const eventos = extrairEventos(aviso);
    expect(eventos).toEqual([
      { eventoId: 'msg:wamid.1', campo: 'messages', tipo: 'text', status: 'recebido', modelo: null, motivo: null },
      { eventoId: 'st:wamid.2:delivered', campo: 'messages', tipo: null, status: 'delivered', modelo: null, motivo: null },
      { eventoId: 'tpl:123:APPROVED', campo: 'message_template_status_update', tipo: null, status: 'APPROVED', modelo: 'aviso_vencimento', motivo: null },
    ]);
    const serializado = JSON.stringify(eventos);
    expect(serializado).not.toContain('conteúdo íntimo');
    expect(serializado).not.toContain('5511999999999');
  });

  it('ignora o que não é do WhatsApp e recusa corpo inválido', () => {
    expect(extrairEventos({ object: 'outra_coisa', entry: [] })).toEqual([]);
    expect(() => extrairEventos(null)).toThrow();
  });

  it('confere a assinatura do aplicativo em tempo constante', async () => {
    process.env.META_APP_SECRET = 'segredo-de-teste';
    const corpo = JSON.stringify({ object: 'whatsapp_business_account' });
    const assinatura = `sha256=${createHmac('sha256', 'segredo-de-teste').update(corpo).digest('hex')}`;
    await expect(conferirAssinatura(corpo, assinatura)).resolves.toBeUndefined();
    await expect(conferirAssinatura(corpo, 'sha256=00')).rejects.toThrow();
    await expect(conferirAssinatura(`${corpo} `, assinatura)).rejects.toThrow();
  });

  it('só aceita a verificação com o token combinado', async () => {
    process.env.META_WEBHOOK_VERIFY_TOKEN = 'token-de-teste';
    await expect(conferirVerificacao('subscribe', 'token-de-teste')).resolves.toBeUndefined();
    await expect(conferirVerificacao('subscribe', 'outro')).rejects.toThrow();
    await expect(conferirVerificacao(null, 'token-de-teste')).rejects.toThrow();
  });
});
