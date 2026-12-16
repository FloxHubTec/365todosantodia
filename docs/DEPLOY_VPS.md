# Deploy na VPS (Ubuntu, nginx e systemd)

Guia para publicar as duas aplicações deste repositório numa VPS Ubuntu, sem Vercel.

| Parte | Onde roda | Como |
|---|---|---|
| Frontend (SPA Vite) | nginx | arquivos estáticos de `dist/` com fallback para `index.html` |
| API (Next.js) | systemd | `npm start` na porta 3000, atrás do nginx |
| HTTPS | nginx + certbot | certificado Let's Encrypt |
| Agendador | systemd timer | chamada diária a `/api/agendador/rodada` |

Nos exemplos abaixo:

- Usuário da VPS: `deploy` (troque pelo seu, por exemplo `ubuntu`).
- Domínio do aplicativo: `app.seudominio.com.br`.
- Pasta do projeto: `/var/www/365/app`.

## 1. Requisitos

- Ubuntu 22.04 ou 24.04, com acesso SSH e sudo.
- Domínio ou subdomínio apontando para o IP da VPS (registro A).
- Portas 80 e 443 liberadas no provedor da VPS.

## 2. Preparar o sistema

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl nginx certbot python3-certbot-nginx ufw
sudo timedatectl set-timezone America/Recife
```

O projeto usa o fuso `America/Recife`. Com ele, o timer do agendador respeita o horário da operação.

## 3. Node.js

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs build-essential
node -v
npm -v
```

O projeto pede Node 20 ou superior. A versão 22 é LTS e atende.

## 4. Código

```bash
sudo mkdir -p /var/www/365
sudo chown -R "$USER":"$USER" /var/www/365
cd /var/www/365
git clone git@github.com:FloxHubTec/365todosantodia.git app
cd app
```

Para repositório privado, cadastre uma chave de deploy no GitHub ou clone por HTTPS com token. Nunca salve token no repositório.

Instale as dependências das duas aplicações:

```bash
cd /var/www/365/app
npm ci
cd servidor
npm ci
```

## 5. Variáveis de ambiente

### Frontend (`/var/www/365/app/.env`)

Lidas no build. Depois de mudar, refaça o build.

```dotenv
VITE_PROVEDOR_DADOS=supabase
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
VITE_SERVIDOR_URL=https://app.seudominio.com.br
VITE_SINCRONIZACAO_AUTOMATICA=false
```

A `VITE_SERVIDOR_URL` é o mesmo domínio do aplicativo porque o nginx encaminha `/api` para a API. A anon key é pública por desenho.

### Servidor (`/var/www/365/app/servidor/.env.local`)

```dotenv
SUPABASE_URL=https://SEU-PROJETO.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-chave-de-servico

ASAAS_BASE_URL=https://api-sandbox.asaas.com/v3
ASAAS_API_KEY=
ASAAS_WEBHOOK_TOKEN=
ASAAS_CLIENTE_TESTE=
ASAAS_WALLET_ID=

ORIGEM_PERMITIDA=https://app.seudominio.com.br
SERVICO_AGENDADOR_TOKEN=gere-um-segredo-longo
CRON_SECRET=
RESEND_API_KEY=
EMAIL_FROM=
```

Proteja o arquivo, porque contém a chave de serviço:

```bash
chmod 600 /var/www/365/app/servidor/.env.local
```

Gere um segredo forte para o agendador com `openssl rand -hex 32`. A chave de serviço nunca vai para o `.env` do frontend.

## 6. Build

```bash
cd /var/www/365/app
npm run build

cd /var/www/365/app/servidor
npm run build
```

O frontend gera `/var/www/365/app/dist`. A API gera `.next`.

## 7. Serviço da API (systemd)

Crie `/etc/systemd/system/365-api.service`:

```ini
[Unit]
Description=365 Todo Santo Dia - API Next.js
After=network.target

[Service]
Type=simple
User=deploy
Group=deploy
WorkingDirectory=/var/www/365/app/servidor
Environment=NODE_ENV=production
Environment=PORT=3000
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

Ajuste `User`, `Group` e o caminho do `npm` conforme a máquina (`command -v npm`).

Ative e teste:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now 365-api
systemctl status 365-api
curl -s http://127.0.0.1:3000/api/saude
```

A resposta esperada é `{"situacao":"ok","servico":"365-servidor",...}`.

## 8. nginx

Crie `/etc/nginx/sites-available/365`:

```nginx
server {
    listen 80;
    server_name app.seudominio.com.br;

    root /var/www/365/app/dist;
    index index.html;

    # Upload de mídia passa pela API.
    client_max_body_size 55m;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```

Ative:

```bash
sudo ln -s /etc/nginx/sites-available/365 /etc/nginx/sites-enabled/365
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

O `try_files` com `/index.html` é o que faz links diretos como `/admin/conteudos/lista` abrirem sem 404.

### Alternativa com dois subdomínios

Se preferir a API em `api.seudominio.com.br`, use dois blocos de servidor: o do aplicativo sem o `location /api/`, e outro com `server_name api.seudominio.com.br` e `location / { proxy_pass http://127.0.0.1:3000; }`. Nesse caso `VITE_SERVIDOR_URL` recebe o endereço da API, `ORIGEM_PERMITIDA` recebe o do aplicativo e o CORS passa a valer.

## 9. HTTPS

```bash
sudo certbot --nginx -d app.seudominio.com.br
```

O certbot ajusta o nginx e renova o certificado automaticamente. Confira com:

```bash
sudo systemctl list-timers | grep certbot
```

## 10. Firewall

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

Não abra a porta 3000: a API fica acessível só pelo nginx, em `127.0.0.1`.

## 11. Agendador diário (systemd timer)

Crie `/etc/365/agendador.env`:

```dotenv
SERVICO_AGENDADOR_TOKEN=o-mesmo-segredo-do-env-do-servidor
```

```bash
sudo mkdir -p /etc/365
sudo chmod 700 /etc/365
# grave o arquivo acima com um editor e proteja:
sudo chmod 600 /etc/365/agendador.env
```

`/etc/systemd/system/365-agendador.service`:

```ini
[Unit]
Description=Rodada diaria do agendador 365

[Service]
Type=oneshot
EnvironmentFile=/etc/365/agendador.env
ExecStart=/usr/bin/curl -fsS -H "x-servico-token: ${SERVICO_AGENDADOR_TOKEN}" https://app.seudominio.com.br/api/agendador/rodada
```

`/etc/systemd/system/365-agendador.timer`:

```ini
[Unit]
Description=Rodada diaria do agendador 365

[Timer]
OnCalendar=*-*-* 00:00:00
Persistent=true

[Install]
WantedBy=timers.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now 365-agendador.timer
systemctl list-timers | grep 365
# Teste imediato:
sudo systemctl start 365-agendador.service
journalctl -u 365-agendador.service -n 30
```

A rota aceita `x-servico-token` ou `Authorization: Bearer` com o `CRON_SECRET`.

## 12. Atualização

Depois de um push no `main`, na VPS:

```bash
cd /var/www/365/app
git pull
npm ci
npm run build
cd servidor
npm ci
npm run build
sudo systemctl restart 365-api
sudo systemctl reload nginx   # só se o nginx mudou
```

Faça os builds antes do restart para reduzir o tempo fora do ar. Se quiser, transforme isso num script `atualizar.sh` fora do repositório.

## 13. Verificação

1. Abrir `https://app.seudominio.com.br` e entrar como ADM Master.
2. Abrir `/admin` e conferir o menu.
3. Criar, editar e publicar um conteúdo.
4. Enviar uma mídia e abrir o arquivo.
5. Recarregar `/admin/conteudos/lista` direto na barra de endereço.
6. Abrir `/master` e conferir os módulos exclusivos.
7. Abrir `https://app.seudominio.com.br/api/saude`.

## 14. Serviços externos

- Supabase → Authentication → URL Configuration: Site URL `https://app.seudominio.com.br` e Redirect URLs `https://app.seudominio.com.br/**`.
- Asaas → webhook para `https://app.seudominio.com.br/api/webhooks/asaas`, com o mesmo `ASAAS_WEBHOOK_TOKEN` do servidor.

## 15. Diagnóstico

| Sintoma | Causa provável | Correção |
|---|---|---|
| 502 no aplicativo | API parada | `systemctl status 365-api` e `journalctl -u 365-api -n 100` |
| 404 ao recarregar rota | nginx sem fallback | Conferir `try_files ... /index.html` |
| Tela abre sem dados | `.env` ausente no build | Conferir `VITE_*` e refazer `npm run build` |
| Gravação com erro de conexão | `VITE_SERVIDOR_URL` errado | Conferir a variável e `/api/saude` |
| CORS nas chamadas | Dois domínios sem `ORIGEM_PERMITIDA` correto | Ajustar e reiniciar `365-api` |
| Upload falha | limite do nginx | Conferir `client_max_body_size` |
| Variável ignorada | `VITE_` embutida no build | Refazer o build |
| API com erro de configuração | falta variável em `.env.local` | A mensagem diz o nome da variável |

Logs úteis:

```bash
journalctl -u 365-api -f
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log
```

## 16. Manutenção

- Backup: mantenha os dados principais no Supabase e faça backup do `.env.local` e de `/etc/365` em local seguro. O backup do banco depende do painel do Supabase (PD-041).
- Atualizações de segurança: `sudo apt upgrade` regularmente, ou habilite `unattended-upgrades`.
- Disco: build do Next e caches ocupam espaço; monitore com `df -h`.
- Não coloque a chave de serviço em `/var/www/365/app/.env`.
