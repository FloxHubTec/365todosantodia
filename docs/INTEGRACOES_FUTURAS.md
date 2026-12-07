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

### Preparação feita no PROMPT 08

- O app do assinante já fala com `PagamentosRepository` (iniciar, consultar, pagar com cartão, retorno do PIX, reembolso). Na Fase 2 o adaptador real chama o servidor, que usa o `ProvedorPagamento`; a tela não muda.
- `chaveIdempotencia` e `idExterno` existem em cada pagamento. O servidor deve aceitar a mesma chave sem cobrar duas vezes e conciliar pelo `idExterno`.
- A confirmação vem do webhook do provedor (RN-02.7). Na Fase 1 ela é a simulação identificada em "Simulação do banco"; nunca porque a pessoa disse que pagou.
- Cartão: os dados serão digitados no componente seguro do provedor. O 365 não guarda número nem código de segurança (DT-065).
- Condições congeladas (`condicoes`) levam a versão da regra financeira (RN-11.3), usada no split da Fase 2 e nunca mostrada ao assinante.
- Comprovante oficial: virá do provedor; o da Fase 1 é demonstrativo, sem validade financeira e sem ser nota fiscal.
- Notificações por e-mail e WhatsApp: as preferências por categoria e canal já existem (A74); o envio depende do PROMPT 11 e da Fase 2 (PD-125).

## Validações obrigatórias antes de implementar

1. Confirmar na documentação oficial vigente se o provedor permite split por valor fixo multiplicado por meses, em parcelado e em recorrente.
2. Prazos de liquidação e antecipação por meio de pagamento.
3. Quem paga tarifas no split (PD-050).
4. Funcionamento de saques por subconta ou carteira.
5. Assinatura e verificação de webhooks.
6. Ambiente de testes (sandbox) disponível.
