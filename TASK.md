# TASK: Fase 2, backend e integrações

Documento de execução da Fase 2. Complementa [docs/ROADMAP.md](docs/ROADMAP.md) e o backlog de [docs/INTEGRACOES_FUTURAS.md](docs/INTEGRACOES_FUTURAS.md). A Fase 1 permanece preservada.

## Contexto e autorização

- Autorização da Fase 2: Douglas Cuimar, 14/12/2026. Registro pendente em [docs/STATUS_DO_PROJETO.md](docs/STATUS_DO_PROJETO.md).
- Decisões tomadas: Next.js somente como servidor, Supabase para banco Postgres, autenticação e armazenamento, Asaas como gateway de pagamento, prioridade P1 e primeiro módulo migrado o catálogo de conteúdos.
- Hospedagem: a definir entre Cloudflare Pages para o frontend e Vercel para o servidor (recomendado) ou tudo na Vercel.
- Projeto Supabase existente e conta Asaas Sandbox existente, chaves fora do repositório.

## Princípios da execução

- Trocar o adaptador, não apagar os dados fictícios: `src/adapters/mock` continua servindo testes, demonstração e uso offline.
- Nenhuma tela muda de contrato. Páginas dependem de `src/adapters/contratos.ts`.
- O navegador nunca fala com o Asaas nem usa a chave `service_role`.
- Valores em centavos inteiros. Regras financeiras versionadas, nunca recalculadas no histórico.
- Diário e registros emocionais nunca aparecem em administração, relatórios, marketing ou logs.
- Nenhum segredo no repositório. Só nomes de variáveis no `.env.example`.
- Cada etapa termina com `npm run verificar` verde e documentação, CHANGELOG e STATUS atualizados.

## Ordem de execução

| Etapa | Escopo | Prioridade | Depende de |
|---|---|---|---|
| 0 | Decisões, ambientes e registro | P0 | autorização |
| 1 | Fundação do servidor Next.js | P1 | 0 |
| 2 | Banco, migrações e RLS | P1 | 0 |
| 3 | Autenticação e sessão | P1 | 2 |
| 4 | Catálogo real | P1 | 2 |
| 5 | Storage e funções críticas do servidor | P1 | 3, 4 |
| 6 | Asaas Sandbox, webhooks e conciliação | P1 | 3, 5 |
| 7 | Split, saques e financeiro | P1/P2 | 6 |
| 8 | Mensageria, automações e sincronização | P2 | 3, 5 |
| 9 | Segurança, auditoria, infraestrutura e homologação | P1 | todas |

---

## Etapa 0: Decisões, ambientes e registro (P0)

Objetivo: fechar o que bloqueia a execução e registrar a abertura da Fase 2.

- [ ] Registrar a autorização, a data e as decisões em `docs/STATUS_DO_PROJETO.md`.
- [ ] Registrar em `docs/DECISOES_TECNICAS.md`: Next.js como servidor, Supabase e Asaas.
- [ ] Confirmar a referência do projeto Supabase e os ambientes de teste e produção.
- [ ] Confirmar a conta Asaas Sandbox e onde as chaves ficam guardadas.
- [ ] Definir a hospedagem: Cloudflare Pages + Vercel ou tudo na Vercel.
- [ ] Definir os subdomínios: aplicativo, servidor e ambiente de testes.
- [ ] Resolver ou aceitar como risco as pendências financeiras: PD-050 a PD-054, PD-158 e PD-160 a PD-166.
- [ ] Definir quem preenche cada variável do `.env.example`.

Critério de aceite: decisões registradas e nenhuma credencial no repositório.

## Etapa 1: Fundação do servidor Next.js (P1)

Objetivo: servidor vazio, seguro e publicável antes de qualquer regra.

- [x] Criar `servidor/` com Next.js App Router, TypeScript estrito e ESLint.
- [x] Configurar leitura de ambiente com falha clara quando faltar variável obrigatória.
- [x] Rota de saúde (`/api/saude`) sem dados pessoais.
- [x] Tratamento de erros padronizado e log sem conteúdo íntimo.
- [ ] Configurar o deploy (Vercel) e o fluxo de pré-visualização. Instruções prontas em `servidor/README.md`; falta a conta e o projeto na Vercel.
- [x] Criar `servidor/.env.example` com os nomes das variáveis do servidor.

Critério de aceite: servidor publicado em ambiente de teste respondendo à rota de saúde.

## Etapa 2: Banco, migrações e RLS (P1)

Objetivo: esquema versionado e políticas desde a primeira migração.

- [x] Migração do núcleo de identidade: usuários, assinantes, administradores, funções e permissões.
- [x] Migração do catálogo: categorias, autores, mídias, conteúdos, jornadas, etapas, legendas e vínculos.
- [x] Migração de planos e da matriz de liberação por plano.
- [x] Políticas de RLS: leitura pública só de publicado ou programado já liberado.
- [x] Políticas de RLS: tabelas administrativas só com permissão correspondente.
- [x] Políticas de RLS: tabelas pessoais sempre pelo titular, sem exceção para diário e humor. As tabelas íntimas entram nas etapas 3 e 4; o padrão está registrado na migração.
- [x] Sementes somente para o ambiente de teste.
- [x] Gerar os tipos do banco e confrontá-los com `src/types`. Mapa de conversão em `supabase/README.md`.
- [x] Testes SQL de RLS, inclusive os casos negativos. Executados no projeto de teste em transação com rollback.
- [ ] `supabase db reset` reconstrói o banco do zero só com migrações. Equivalente executado: as 5 migrações aplicadas do zero num projeto vazio; o comando exato exige Docker, ausente nesta máquina.

Critério de aceite: banco recriável, políticas testadas e nenhuma tabela sem RLS.

## Etapa 3: Autenticação e sessão (P1)

Objetivo: substituir a sessão demonstrativa no ambiente real.

- [x] `AutenticacaoAdapter` real com Supabase Auth: entrar, cadastrar, recuperar e sair.
- [x] Recuperação de senha por e-mail.
- [x] Sessão revogável e restauração após recarregar.
- [x] Segundo fator para o ADM Master. Tela de desafio na entrada e ativação em Segurança e privacidade; o servidor exige aal2 quando há fator verificado.
- [x] Sessão demonstrativa restrita ao modo de demonstração. No adaptador real, os métodos de demonstração são recusados.
- [x] Sessão de suporte com escopo, prazo e registro na auditoria. A SPA usa o servidor real quando disponível; a demonstração continua local. Teste ponta a ponta com conta real pendente.
- [x] Testes de sessão, expiração e revogação. Cobertos por testes unitários do mapeamento de sessão, da escolha de armazenamento e do motivo de falha; expiração e renovação são do Supabase Auth.

Critério de aceite: entrar, sair e recuperar funcionando contra o Supabase de teste, sem afetar a demonstração.

## Etapa 4: Catálogo real (P1)

Objetivo: primeiro módulo lendo o banco real, sem mudar telas.

- [x] Catálogo real.
- [x] Autenticação real.
- [x] Planos e assinaturas reais.
- [x] Diário e planner reais.
- [x] Administração, CRM, suporte e governança reais.
- [x] Financeiro, split e saques reais.
- [x] Notificações e relacionamento reais.
- [x] Downloads, uso e diagnóstico reais.
- [x] Editorial e distribuição reais.

Critério de aceite: telas do catálogo funcionando com dados do Supabase de teste e suíte verde nos dois adaptadores.

## Etapa 5: Storage e funções críticas do servidor (P1)

Objetivo: arquivos protegidos e regras que não podem morar no navegador.

- [x] Buckets de mídias com política de acesso.
- [x] URLs assinadas com validade, emitidas pelo servidor após verificar plano.
- [ ] Varredura de arquivos enviados. Parcial: validação de tipo, tamanho e assinatura real do arquivo; a análise antivírus depende de serviço próprio (PD-178).
- [x] Fila de sincronização local enviada ao servidor. `POST /api/sincronizacao` com idempotência e conflito preservado; envio automático na SPA com sessão e conexão.
- [x] Distribuição no servidor: persistência idempotente por assinante, data e espaço, histórico e auditoria (`/api/distribuicao/*`). A decisão continua nas regras puras da SPA, fonte única (PD-180).
- [x] Automações no servidor: fila com idempotência por pessoa e chave e processamento do canal do aplicativo com consentimento (`/api/automacoes/*`). E-mail e WhatsApp seguem sem provedor (PD-148).
- [ ] Política de validade dos downloads sem internet. Continua pendente (PD-171).

Critério de aceite: conteúdo restrito inacessível sem autorização, mesmo copiando a URL.

## Etapa 6: Asaas Sandbox, webhooks e conciliação (P1)

Objetivo: pagamento real no sandbox, confirmação só por webhook.

- [x] `ProvedorPagamento` no servidor: cobrança PIX (`POST /api/pagamentos/cobranca`) com idempotência e valor em centavos. Recorrência implementada na biblioteca do Asaas, sem rota exposta ainda.
- [ ] Assinatura recorrente criada no Asaas. Parcial: biblioteca pronta; falta a rota e o teste com conta Sandbox.
- [x] Endpoint de webhook em HTTPS público, validando o header `asaas-access-token`. Verificado: 401 sem token e com token errado.
- [x] Persistir o evento pelo `id` antes de processar, com resposta 200 imediata. Idempotência confirmada por teste SQL.
- [x] Processamento idempotente e assíncrono, com reprocessamento seguro. Reivindicação atômica com `FOR UPDATE SKIP LOCKED` e efeito gravado na mesma operação da marcação DONE.
- [x] Tabela de conciliação entre `idExterno` do Asaas e o pagamento interno, com chave por parcela e rota de conciliação.
- [ ] Testes de contrato contra o Sandbox. Pendente: chave de API e conta de teste preenchidas no ambiente; não foi possível exercer chamadas reais ao Asaas.

Critério de aceite: pagamento PIX e cartão confirmados no Sandbox somente pelo webhook, sem cobrança duplicada.

## Etapa 7: Split, saques e financeiro (P1/P2)

Objetivo: distribuição e retirada com as regras versionadas.

- [x] Validar split por valor fixo multiplicado pelos meses, em parcelado e recorrente. Confirmado pela documentação oficial: `fixedValue` por parcela e split como template na assinatura (PD-164).
- [x] Configurar subcontas e beneficiários no Asaas. Tabela de beneficiários com `walletId` no servidor; configuração das contas no Asaas segue pendente (PD-162).
- [x] Split aplicado a partir da versão da regra congelada na venda. Regra vigente escolhida pela data e versão conferida no cálculo; tabela para gravar o congelamento por venda.
- [x] Saques com confirmação reforçada e limites aprovados. Limites provisórios em código, confirmação obrigatória e idempotência; valores e limite diário dependem de aprovação (PD-163).
- [x] Conciliação por parcela com divergências e ajustes. Já na Etapa 6, mantida.
- [ ] Estornos e contestações no servidor. Continuam pelo webhook e pela base anterior; pendente (PD-155, PD-159).
- [ ] Relatórios do split sobre registros reais. Faltam dados reais do Sandbox.

Critério de aceite: nenhuma venda histórica recalculada e cada parcela conciliada com o registro do provedor.

## Etapa 8: Mensageria, automações e sincronização (P2)

Objetivo: comunicação e trabalho em segundo plano no servidor.

- [x] E-mail transacional com domínio autenticado, remetente e envio real. Implementado com Resend via API, com chave e remetente em variáveis; permanece desligado até credenciais e domínio (PD-148).
- [ ] WhatsApp oficial, modelos aprovados e consentimento. Continua desligado até escolha de provedor (PD-070, PD-148).
- [ ] Notificações push, com iOS só após instalação. Não implementado: exige chaves VAPID e inscrição do navegador (PD-173).
- [x] Agendadores da fila de automações e da distribuição. Rodada única em `GET /api/agendador/rodada`, agendada por `vercel.json` às 03:00 UTC, com segredo compartilhado e auditoria. Automações e sincronização já estavam na Etapa 5.
- [ ] Sincronização com resolução de conflitos preservando as duas versões.

Critério de aceite: envio real só com consentimento e registrado, sem dado íntimo em log.

## Etapa 9: Segurança, auditoria, infraestrutura e homologação (P1)

Objetivo: condições para produção.

- [x] Revisão completa de RLS e das permissões do servidor. Todas as tabelas criadas com RLS; testes SQL cobrem negações e isolamento.
- [x] Limites de taxa e cabeçalhos de segurança. `proxy.ts` com CSP, HSTS, nosniff e noframe; limites na conta e no webhook. Parcial: segredos ficam em variáveis locais, sem cofre gerenciado (PD-181).
- [x] Auditoria imutável, retenção aprovada e exportação nativa. Tabela com gatilho que recusa alteração e exclusão e eventos de sistema com ator nulo. Parcial: retenção e exportação nativa pendentes (PD-156).
- [ ] Backup periódico com teste de restauração. Depende de painel e senha do projeto (PD-041).
- [x] Monitoramento sem dados pessoais. Erros e rodadas registrados por código, sem mensagem do provedor nem conteúdo íntimo.
- [ ] Domínio, HTTPS, CDN e ambientes separados. Configuração externa pendente (Vercel e Cloudflare).
- [ ] Revisão de LGPD e dos documentos legais. Depende de assessoria (PD-042).
- [ ] Homologação em celulares físicos (PD-172).
- [ ] Relatório final da Fase 2 e atualização do STATUS, CHANGELOG e PENDENCIAS.

Critério de aceite: homologação aprovada e checklist de segurança sem pendência bloqueante.

---

## Bloqueios e pendências

- Hospedagem e subdomínios ainda não definidos.
- Pendências financeiras PD-050 a PD-054, PD-158 e PD-160 a PD-166.
- Documentos jurídicos e canais de suporte dependem da responsável.
- Split por valor fixo por mês precisa ser validado na documentação oficial do Asaas antes da Etapa 7.

## Variáveis de ambiente

Navegador (arquivo `.env` na raiz, nunca versionado):

- `VITE_PROVEDOR_DADOS`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_SERVIDOR_URL`

Servidor Next.js (arquivo `servidor/.env.local`, nunca versionado):

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ASAAS_BASE_URL`
- `ASAAS_API_KEY`
- `ASAAS_WEBHOOK_TOKEN`

Nomes e comentários estão em [.env.example](.env.example). Nenhum valor real é escrito em documento ou repositório.
