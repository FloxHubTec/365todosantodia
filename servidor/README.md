# Servidor 365 Todo Santo Dia

Aplicação Next.js (App Router) usada somente como servidor e API da Fase 2. O frontend continua na SPA em Vite, na raiz do repositório, e não é afetado por esta pasta.

Nesta etapa o servidor só tem a fundação: rota de saúde, leitura de ambiente, erro padronizado e log técnico. Nada se conecta ao Supabase ou ao Asaas ainda.

## Requisitos

- Node.js 20 ou superior.
- npm.

## Como rodar

```powershell
cd servidor
npm install
Copy-Item .env.example .env.local
npm run dev
```

Abra http://localhost:3000/api/saude. A resposta é `{ "situacao": "ok", "servico": "365-servidor", "horario": "..." }`.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor local com recarga automática |
| `npm run build` | Compila para produção |
| `npm start` | Executa o build compilado |
| `npm run lint` | ESLint |
| `npm run typecheck` | Verificação de tipos |
| `npm run verificar` | Tipos, lint e build em sequência |

## Variáveis de ambiente

Arquivo `.env.local`, nunca versionado. Modelo em `.env.example`.

| Variável | Uso |
|---|---|
| `SUPABASE_URL` | Endereço do projeto Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave privilegiada, somente no servidor |
| `ASAAS_BASE_URL` | Endereço do Asaas, Sandbox por padrão |
| `ASAAS_API_KEY` | Chave da conta Asaas, somente no servidor |
| `ASAAS_WEBHOOK_TOKEN` | Token que valida a origem dos webhooks |

A leitura é feita por `lib/ambiente.ts`, que falha com mensagem clara quando uma variável obrigatória falta. Nenhuma chave chega ao navegador.

## Estrutura

```
app/api/saude/route.ts   rota de saúde
lib/ambiente.ts          leitura das variáveis, com falha clara
lib/erros.ts             ErroApi e resposta padronizada
lib/log.ts               log técnico sem dados pessoais
```

## Deploy

- Vercel: importe o repositório, defina a pasta raiz do projeto como `servidor`, mantenha o framework Next.js e cadastre as variáveis no projeto. Cada branch gera uma pré-visualização.
- Cloudflare Pages não executa Next.js. Na Cloudflare, o Next.js roda em Workers com `@opennextjs/cloudflare`. Por isso a recomendação atual é SPA no Cloudflare Pages e servidor na Vercel, ou tudo na Vercel.

## Limites desta etapa

- Sem conexão com banco, autenticação ou gateway.
- Sem suíte de testes própria ainda. A verificação é por tipos, lint, build e a rota de saúde.
