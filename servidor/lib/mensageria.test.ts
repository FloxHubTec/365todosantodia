import { describe, expect, it } from 'vitest';
import { escaparHtml, emailHabilitado, whatsappHabilitado } from './mensageria';

describe('escapar HTML', () => {
  it('transforma caracteres que poderiam injetar marcação', () => {
    expect(escaparHtml('<script> & "aspas"')).toBe('&lt;script&gt; &amp; &quot;aspas&quot;');
  });
});

describe('disponibilidade dos canais', () => {
  it('e-mail permanece desligado sem credenciais', () => {
    const chave = process.env.RESEND_API_KEY;
    const de = process.env.EMAIL_FROM;
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    expect(emailHabilitado()).toBe(false);
    if (chave !== undefined) process.env.RESEND_API_KEY = chave;
    if (de !== undefined) process.env.EMAIL_FROM = de;
  });

  it('WhatsApp permanece desligado até escolha de provedor', () => {
    expect(whatsappHabilitado()).toBe(false);
  });
});
