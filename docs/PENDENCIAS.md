# Pendências

Decisões e materiais que dependem da responsável ou de terceiros. Marcar como resolvida com data e decisão, sem apagar a linha.

## Referências e marca

| ID | Pendência | Bloqueia | Situação |
|---|---|---|---|
| PD-001 | Confirmar se `referencias/logotipo/logotipo-dourado-365-todo-santo-dia.png` é o logotipo aprovado | PROMPT 02 | Aberta |
| PD-002 | Enviar imagens originais do aplicativo para `referencias/imagens-do-aplicativo/` | PROMPT 02 | Aberta |
| PD-003 | Paleta oficial, fontes e manual de marca, se existirem | PROMPT 02 | Aberta |
| PD-004 | Logotipo em vetor (SVG ou PDF) e versão simplificada para ícone pequeno | PROMPT 02 e 15 | Aberta |
| PD-005 | Fotografia autorizada do Padre Alex como autor | PROMPT 05 | Aberta |
| PD-006 | Confirmar se `Consultoria Venda 365.pdf` e a planilha de calendário de 365 dias em Downloads devem ser usados como referência | PROMPT 10 | Aberta |

## Produto e acesso

| ID | Pendência | Situação |
|---|---|---|
| PD-010 | Produção: subdomínios (app, admin, master) ou mesmo domínio com rotas | Aberta (Fase 2) |
| PD-011 | Modalidade definitiva de autenticação (e-mail e senha, código por WhatsApp, link mágico) | Aberta (Fase 2) |
| PD-012 | Planos, preços e benefícios comerciais | Aberta |
| PD-013 | Textos dos termos de uso e política de privacidade | Aberta |

## Assinatura

| ID | Pendência | Situação |
|---|---|---|
| PD-020 | Cancelamento mantém acesso até o fim do período pago? | Aberta |
| PD-021 | Carência após vencimento | Aberta |
| PD-022 | Proporcionalidade na troca de plano | Aberta |
| PD-023 | Acesso ao diário e planner com assinatura expirada | Aberta |

## Conteúdo e distribuição

| ID | Pendência | Situação |
|---|---|---|
| PD-030 | Mensagem ao assinante quando não houver áudio inédito elegível | Aberta |
| PD-031 | Indicadores agregados de uso do diário são permitidos? | Aberta |
| PD-032 | Calendário litúrgico: fonte das datas móveis e leituras do Evangelho do dia (direitos de uso do texto bíblico) | Aberta |

## Privacidade e segurança

| ID | Pendência | Situação |
|---|---|---|
| PD-040 | Política de retenção de logs e dados | Aberta |
| PD-041 | Política de backup e recuperação | Aberta (Fase 2) |
| PD-042 | Bases legais LGPD com assessoria jurídica | Aberta |
| PD-043 | Encarregado de dados (DPO) | Aberta |

## Financeiro

| ID | Pendência | Situação |
|---|---|---|
| PD-050 | Quem arca com tarifas, estornos e antecipações | Aberta |
| PD-051 | Comportamento para plano com valor menor que 45 × meses | Aberta |
| PD-052 | Efeito de cupons e descontos no split | Aberta |
| PD-053 | Rateio e arredondamento em parcelamento | Aberta |
| PD-054 | Rateio de reembolso parcial | Aberta |
| PD-055 | Validação definitiva do gateway (Asaas ou Mercado Pago) | Aberta (Fase 2) |

## Offline

| ID | Pendência | Situação |
|---|---|---|
| PD-060 | Expiração de downloads offline | Aberta (Fase 2) |
| PD-061 | Resolução de conflitos de sincronização | Aberta (Fase 2) |
| PD-062 | Criptografia do texto do diário | Aberta (Fase 2) |

## Comunicação

| ID | Pendência | Situação |
|---|---|---|
| PD-070 | Provedor de WhatsApp | Aberta (Fase 2) |
| PD-071 | Provedor de e-mail | Aberta (Fase 2) |

## Infraestrutura do repositório

| ID | Pendência | Situação |
|---|---|---|
| PD-080 | A pasta do projeto não tem repositório git próprio: o git encontrado é o da pasta pessoal inteira (`/home/lucianadelavec`). Recomenda-se `git init` dentro de `365TODOSANTODIA` no PROMPT 03, com autorização | **Resolvida 05/12/2026**: repositório próprio criado e ligado a github.com/FloxHubTec/365todosantodia |
| PD-081 | Limite de monitoramento de arquivos da máquina esgotado (`fs.inotify.max_user_watches` = 65536). Solução definitiva exige sudo; hoje contornado por polling (DT-013) | Aberta |
| PD-082 | `_redirects` (enviado ao GitHub pela FloxHub) está na raiz. Num build Vite ele só chega ao `dist/` se ficar em `public/`. Mover quando o deploy for definido | **Resolvida 05/12/2026**: movido para `public/_redirects` a pedido da responsável |
