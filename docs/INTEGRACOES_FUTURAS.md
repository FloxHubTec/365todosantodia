# Integrações futuras (Fase 2)

Nenhuma integração foi realizada. Nenhuma credencial deve ser solicitada ou armazenada na Fase 1.

| Integração | Finalidade | Adaptador previsto | Observações |
|---|---|---|---|
| Supabase Auth | Autenticação e sessões | `adapters/supabase/auth` | Projeto Supabase já existe, não conectar na Fase 1 |
| PostgreSQL (Supabase) | Dados e RLS | `adapters/supabase/*` | Modelo em [MODELO_DE_DADOS.md](MODELO_DE_DADOS.md) |
| Supabase Storage | Áudios, vídeos, PDFs, fotos | `adapters/supabase/storage` | URLs assinadas para conteúdo restrito |
| Edge Functions ou serviço dedicado | Número do assinante, split, distribuição, webhooks, automações | servidor | Fonte de verdade das regras críticas |
| Asaas | Pagamentos, PIX, cartão, recorrência, split, saques | `adapters/pagamentos/asaas` | Preferência técnica inicial, sujeita a validação. Docs: https://docs.asaas.com/docs/visao-geral |
| Mercado Pago | Alternativa de pagamento | `adapters/pagamentos/mercadopago` | Docs: https://www.mercadopago.com.br/developers/pt/docs |
| WhatsApp | Comunicações das automações | `adapters/mensagens/whatsapp` | Provedor a definir (PD-070) |
| E-mail | Comunicações e recuperação de senha | `adapters/mensagens/email` | Provedor a definir (PD-071) |
| Web Push | Notificações e lembretes | service worker | Em iOS exige app instalado na tela inicial |

## Contrato único de pagamento [P]

```ts
interface ProvedorPagamento {
  criarCobranca(pedido: PedidoCobranca): Promise<Cobranca>;         // PIX ou cartão
  criarAssinaturaRecorrente(pedido: PedidoRecorrente): Promise<AssinaturaGateway>;
  consultarCobranca(idExterno: string): Promise<Cobranca>;
  solicitarSaque(carteira: string, valorCentavos: number, destino: ContaDestino): Promise<Saque>;
}
```

A interface do usuário depende só desse contrato. A escolha do provedor é configuração do ADM Master (C12).

## Validações obrigatórias antes de implementar

1. Confirmar na documentação oficial vigente se o provedor permite split por valor fixo multiplicado por meses, em parcelado e em recorrente.
2. Prazos de liquidação e antecipação por meio de pagamento.
3. Quem paga tarifas no split (PD-050).
4. Funcionamento de saques por subconta ou carteira.
5. Assinatura e verificação de webhooks.
6. Ambiente de testes (sandbox) disponível.
