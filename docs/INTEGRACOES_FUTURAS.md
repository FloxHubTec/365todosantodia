# Integrações futuras (Fase 2)

Nenhuma integração foi realizada. As credenciais das integrações ficam cifradas no cofre do banco e são gerenciadas em `/master/integracoes`; nenhum valor é exibido no navegador.

## Cofre de credenciais (16/12/2026)

A Fase 2 ganhou o cofre de credenciais das integrações, em `/master/integracoes`, exclusivo do ADM Master. Os valores ficam cifrados em `integracoes_credenciais` (AES-256-GCM no servidor, chave mestra em `CRIPTO_CHAVE_ATIVA`), nunca em texto puro e nunca no navegador. O servidor lê o cofre primeiro e a variável de ambiente depois, então trocar uma chave não exige nova publicação. O teste de conexão só consulta um endereço de leitura do Asaas, do Resend ou da Meta com a credencial informada. A mesma tela escolhe o ambiente do Asaas (Sandbox ou Produção), mostra o endereço do webhook e os eventos recomendados de cada gateway e reúne a verificação das capacidades do provedor.

Os Canais de comunicação (`/master/integracoes/comunicacao`, C13) usam o mesmo cofre para WhatsApp e e-mail. O webhook do WhatsApp fica em `/api/webhooks/whatsapp`: a verificação usa o token do cofre e cada aviso é conferido pela assinatura `X-Hub-Signature-256` com o segredo do aplicativo. A tabela `whatsapp_eventos` guarda só metadados (identificador, tipo, situação e nome do modelo), nunca o texto da mensagem, o telefone ou o conteúdo bruto. O envio pela Cloud API da Meta acontece apenas com token, identificador do número, modelo aprovado e consentimento da pessoa; sem essas condições, a fila continua pendente ou recusa o envio. Em 19/12/2026, a mesma tela ganhou a sincronização sob demanda com a WABA: `POST /api/integracoes/whatsapp/modelos` lê `GET /{api_version}/{waba_id}/message_templates` no servidor, atualiza nos modelos locais só situação, qualidade, identificador, motivo da recusa e data, e lista os templates que existem só na Meta sem criá-los automaticamente. A partir dessa lista, o ADM Master pode trazer um template para o aplicativo como modelo em rascunho, ligando cada parâmetro da Meta a uma variável autorizada; o modelo só é usado nas automações depois de ativado em Modelos de mensagem. O editor de modelo de mensagem também envia um modelo local para a WABA com `POST /{api_version}/{waba_id}/message_templates`: os componentes (cabeçalho, corpo, rodapé e botões) saem do texto guardado, com exemplos das variáveis, e a Meta analisa antes de aprovar. A situação volta pela sincronização. Na lista de Modelos de mensagem, a ação "Verificar na Meta" consulta `GET /message_templates?name=...` para um modelo só e mostra situação, qualidade e motivo da recusa; um modelo recusado é corrigido e reenviado com `POST /{template_id}`, depois de o servidor confirmar na Meta que ele está mesmo recusado.

| Integração | Finalidade | Adaptador previsto | Observações |
|---|---|---|---|
| Supabase Auth | Autenticação e sessões | `adapters/supabase/auth` | Projeto Supabase já existe, não conectar na Fase 1 |
| PostgreSQL (Supabase) | Dados e RLS | `adapters/supabase/*` | Modelo em [MODELO_DE_DADOS.md](MODELO_DE_DADOS.md) |
| Supabase Storage | Áudios, vídeos, PDFs, fotos | `adapters/supabase/storage` | URLs assinadas para conteúdo restrito |
| Edge Functions ou serviço dedicado | Número do assinante, split, distribuição, webhooks, automações | servidor | Fonte de verdade das regras críticas |
| Asaas | Pagamentos, PIX, cartão, recorrência, split, saques | `adapters/pagamentos/asaas` | Preferência técnica inicial, sujeita a validação. Docs: https://docs.asaas.com/docs/visao-geral |
| Mercado Pago | Alternativa de pagamento | `adapters/pagamentos/mercadopago` | Docs: https://www.mercadopago.com.br/developers/pt/docs |
| WhatsApp | Comunicações das automações | `adapters/mensagens/whatsapp` | Cloud API da Meta, com envio por modelo aprovado e webhook em `/api/webhooks/whatsapp`. Faltam número oficial, token e modelos aprovados (PD-070, PD-148) |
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

A interface do usuário depende só desse contrato. A escolha do provedor é configuração do ADM Master (C11).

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

## Backlog técnico da Fase 2 (PROMPT 16, seção 34)

Nada abaixo foi executado. Prioridade: P1 é pré-requisito do lançamento; P2 vem logo depois; P3 pode seguir em ondas. Cada item implementa o contrato que já existe em `src/adapters/contratos.ts`, sem mudar as telas (DT-004).

| Item | O que fazer | Depende de | Contrato ou base da Fase 1 | Prioridade |
|---|---|---|---|---|
| Supabase (projeto e ambientes) | Ambientes de teste e produção, variáveis fora do código | Decisão de hospedagem | `config/ambiente.ts` | P1 |
| Banco e migrações | Esquema a partir de MODELO_DE_DADOS, migrações versionadas, sementes só de teste | Supabase | `types/*`, MODELO_DE_DADOS | P1 |
| Autenticação | E-mail e senha, recuperação por e-mail, sessão revogável, segundo fator do ADM Master | Banco, e-mail | `AutenticacaoAdapter` | P1 |
| RLS e permissões efetivas | Mesma regra de resolução de `utils/permissoes.ts` no banco e no servidor; diário e registros emocionais só do titular | Banco, autenticação | PERMISSOES, RN-19.3 | P1 |
| Armazenamento de mídias e proteção de conteúdos | Buckets, URLs assinadas com validade, varredura de arquivos, política de validade sem internet | Banco | `DownloadsRepository`, PD-060, PD-171 | P1 |
| Distribuição real | Motor no servidor com agendamento diário e histórico | Banco | `DistribuicaoRepository`, RN-16 | P2 |
| Sincronização | Fila local enviada ao servidor, resolução de conflitos com as duas versões | Banco, autenticação | `fila_sincronizacao`, `utils/sincronizacao.ts`, PD-061 | P2 |
| Gateway (Asaas ou o aprovado) | Cobranças PIX e cartão, recorrência, estornos, contestações | Contrato do provedor, validações acima | `PagamentosRepository`, `FinanceiroRepository` | P1 |
| Webhooks | Endereço no servidor, assinatura verificada, reprocessamento idempotente | Gateway | PD-158 | P1 |
| Split | Divisão por valor fixo por mês contratado no provedor, versões da regra | Gateway, beneficiários validados | `SplitRepository`, RN-18, PD-160 a PD-166 | P1 |
| Conciliação | Registros externos reais por parcela, divergências e ajustes | Webhooks | `RegistroExterno`, RN-17.9 | P2 |
| Saques | Saque por subconta com confirmação reforçada e limites aprovados | Split, segurança | PD-163 | P2 |
| WhatsApp | Número oficial, modelos aprovados, consentimento | Provedor (PD-070) | `RelacionamentoRepository`, PD-148 | P2 |
| E-mail | Provedor, domínio autenticado, remetente | Provedor (PD-071) | PD-148 | P1 |
| Notificações push | Chaves do servidor, permissão por pessoa, iOS só com app instalado | Service worker (PROMPT 15) | PD-173 | P3 |
| Automações | Agendadores no servidor para fila e distribuição | Banco, canais | PD-149 | P2 |
| Monitoramento | Observabilidade sem dados pessoais, alertas para a FloxHub | Hospedagem | C27 | P2 |
| Logs protegidos | Auditoria imutável, retenção aprovada, exportação Excel e PDF nativos | Banco | `GovernancaRepository`, PD-156, PD-167 | P1 |
| Backup e recuperação | Cópias periódicas, teste de restauração, plano de desastre | Banco | C10S | P1 |
| Segurança | Revisão de RLS, cabeçalhos, limites de taxa, segredos em cofre | Todos acima | SEGURANCA_E_PRIVACIDADE seção 2 | P1 |
| Infraestrutura | Domínio 365todosantodia.com.br, HTTPS, CDN, ambientes | Hospedagem | Nenhum contrato: configuração externa | P1 |
| Testes integrados | Testes de contrato dos adaptadores reais contra sandbox | Cada integração | Suítes por prompt (TESTES) | P1 |
| Publicação | Homologação humana aprovada, celulares físicos (PD-172), lojas não se aplicam (PWA) | Todos os P1 | HOMOLOGACAO_FASE_1 | P1 |
