import { describe, expect, it } from 'vitest';
import { lerPedidoWhatsapp, telefoneParaWhatsapp } from './automacoes';

describe('envio pelo WhatsApp', () => {
  it('normaliza o telefone do cadastro para o formato da Meta', () => {
    expect(telefoneParaWhatsapp('(11) 99999-9999')).toBe('5511999999999');
    expect(telefoneParaWhatsapp('+55 11 99999-9999')).toBe('5511999999999');
    expect(telefoneParaWhatsapp('')).toBeNull();
    expect(telefoneParaWhatsapp('123')).toBeNull();
  });

  it('só aceita o pedido com modelo, idioma e parâmetros válidos', () => {
    expect(lerPedidoWhatsapp({})).toBeNull();
    expect(lerPedidoWhatsapp({ whatsapp: { modelo: 'Modelo Inválido', idioma: 'pt_BR', parametros: [] } })).toBeNull();
    expect(lerPedidoWhatsapp({ whatsapp: { modelo: 'aviso_vencimento', idioma: 'pt-BR', parametros: [] } })).toBeNull();
    expect(lerPedidoWhatsapp({ whatsapp: { modelo: 'aviso_vencimento', idioma: 'pt_BR', parametros: [{ nome: 'Primeiro Nome', texto: 'Ana' }] } })).toBeNull();
    expect(
      lerPedidoWhatsapp({
        whatsapp: { modelo: 'aviso_vencimento', idioma: 'pt_BR', formato: 'nomeado', parametros: [{ nome: 'primeiro_nome', texto: 'Ana' }] },
      }),
    ).toEqual({ modelo: 'aviso_vencimento', idioma: 'pt_BR', formato: 'nomeado', parametros: [{ nome: 'primeiro_nome', texto: 'Ana' }] });
  });
});
