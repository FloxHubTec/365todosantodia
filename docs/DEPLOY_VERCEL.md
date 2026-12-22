# Deploy na Vercel

Duas aplicações vivem neste repositório e viram **dois projetos** na Vercel, porque o Root Directory é configuração de cada projeto.

| Projeto | Pasta raiz | Framework | Saída |
|---|---|---|---|
| Frontend (SPA) | `.` (raiz do repositório) | Vite | `dist` |
| Servidor e API | `servidor` | Next.js | build do Next |

O `vercel.json` da raiz garante que links diretos e recarregamentos da SPA abram o aplicativo. O `servidor/vercel.json` mantém o agendador diário às 03:00 UTC.

## Ordem do deploy

1. Servidor primeiro, para ter a URL da API.
2. Frontend depois, já apontando para a API.
3. Voltar ao servidor e liberar a origem do frontend.
4. Redeploy final dos dois.

## 1. Projeto do servidor

Na Vercel, importe o repositório e configure:

- Root Directory: `servidor`
- Framework Preset: Next.js
- Build e Output: padrão detectado

Environment Variables (Production e Preview):

| Variável | Uso | Obrigatória |
|---|---|---|
| `SUPABASE_URL` | Endereço do projeto Supabase | sim |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave privilegiada, só no servidor | sim |
| `ORIGEM_PERMITIDA` | URL do frontend (CORS). Aceita várias, separadas por vírgula; a primeira é a oficial | sim em produção |
| `ASAAS_BASE_URL` | `https://api-sandbox.asaas.com/v3` | para pagamentos |
| `ASAAS_API_KEY` | Chave do Asaas Sandbox | para pagamentos |
| `ASAAS_WEBHOOK_TOKEN` | Token do header do webhook | para pagamentos |
| `ASAAS_CLIENTE_TESTE` | Cliente de teste do Sandbox | para pagamentos |
| `CRON_SECRET` | Valida a rodada agendada | sim, com cron |
| `SERVICO_AGENDADOR_TOKEN` | Alternativa local ao segredo do cron | opcional |
| `RESEND_API_KEY` | Envio de e-mail | para e-mail |
| `EMAIL_FROM` | Remetente autenticado | para e-mail |

Depois do deploy, abra `https://<servidor>.vercel.app/api/saude`. A resposta esperada é `{"situacao":"ok","servico":"365-servidor",...}`.

Nunca cadastre essas variáveis no projeto do frontend. A chave de serviço não pode chegar ao navegador.

`SERVICO_AGENDADOR_TOKEN` e `CRON_SECRET` são segredos longos e diferentes entre si: gere cada um com `openssl rand -hex 32` (ou outro gerador aleatório) e cadastre-os no projeto do servidor. Com `CRON_SECRET` presente, a Vercel autentica a rodada do cron (`/api/agendador/rodada`, diária às 03:00 UTC pelo `servidor/vercel.json`); `SERVICO_AGENDADOR_TOKEN` permite disparar a mesma rodada ou os processamentos da fila manualmente, com o cabeçalho `x-servico-token`.

## 2. Projeto do frontend

Importe o mesmo repositório de novo e configure:

- Root Directory: `.` (raiz)
- Framework Preset: Vite
- Build Command: `npm run build`
- Output Directory: `dist`

Environment Variables (Production e Preview):

| Variável | Uso | Exemplo |
|---|---|---|
| `VITE_PROVEDOR_DADOS` | Adaptadores reais | `supabase` |
| `VITE_SUPABASE_URL` | Projeto Supabase | `https://xxxx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Chave pública | a chave anon |
| `VITE_SERVIDOR_URL` | URL do projeto do servidor | `https://<servidor>.vercel.app` |
| `VITE_SINCRONIZACAO_AUTOMATICA` | Envio da fila | `false` ou `true` |

As variáveis `VITE_` são embutidas no build. Alterar uma exige novo deploy.

## 3. Fechar o CORS

Com as duas URLs em mãos:

1. No projeto do servidor, ajuste `ORIGEM_PERMITIDA` para a URL do frontend, por exemplo `https://365todosantodia.vercel.app`.
2. Faça redeploy do servidor.
3. Confirme que `VITE_SERVIDOR_URL` no frontend é a URL do servidor e faça redeploy do frontend.

## 4. Supabase Auth

No painel do Supabase, em Authentication → URL Configuration:

- Site URL: a URL do frontend.
- Redirect URLs: inclua `https://<frontend>.vercel.app/**` e, se usar pré-visualizações, `https://*-<equipe>.vercel.app/**`.

Isso é necessário para recuperação de senha e confirmação de e-mail.

## 5. Verificação

1. Abrir a URL do frontend e entrar como ADM Master.
2. Abrir `/admin` e conferir o menu completo.
3. Criar, editar e publicar um conteúdo.
4. Enviar uma mídia e abrir o arquivo.
5. Recarregar `/admin/conteudos/lista` direto pela barra de endereço e confirmar que não dá 404.
6. Abrir `/master` e conferir os módulos exclusivos.

## Problemas comuns

| Sintoma | Causa provável | Correção |
|---|---|---|
| Só aparece a pasta `servidor` | Root Directory do projeto está em `servidor` | Para o frontend, use um projeto com Root Directory na raiz |
| Tela branca ou 404 ao recarregar uma rota | Sem rewrite de SPA | Garantir o `vercel.json` da raiz no deploy |
| Erro de CORS nas chamadas à API | `ORIGEM_PERMITIDA` diferente da URL do frontend | Ajustar e fazer redeploy do servidor |
| Aplicativo entra mas não carrega dados | `VITE_SUPABASE_URL` ou `VITE_SUPABASE_ANON_KEY` ausente no build | Cadastrar e fazer novo deploy |
| Gravações falham com erro de conexão | `VITE_SERVIDOR_URL` errado ou servidor fora do ar | Conferir a URL e `/api/saude` |
| Variável alterada não faz efeito | `VITE_` embutida no build | Fazer novo deploy |
