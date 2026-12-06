# 365 Todo Santo Dia

Um lugar para cuidar da vida enquanto ela acontece.

Plataforma web responsiva, instalável como aplicativo (PWA), que reúne espiritualidade, saúde emocional e vida cotidiana. Conteúdos sob responsabilidade do Padre Alex. Desenvolvimento e gestão tecnológica: FloxHub.

## Situação

Projeto em planejamento. Nenhuma tela foi implementada até o momento. A documentação de arquitetura, requisitos, regras de negócio e telas está em [docs/](docs/). A situação detalhada fica em [docs/STATUS_DO_PROJETO.md](docs/STATUS_DO_PROJETO.md).

## Ambientes

| Ambiente | Público | Orientação |
|---|---|---|
| Aplicativo do assinante | Assinantes | Mobile-first, instalável, acessível |
| Administração 365 Todo Santo Dia | Equipe do Padre Alex, conforme permissões concedidas pela FloxHub | Desktop-first |
| ADM Master FloxHub | FloxHub | Desktop-first, controle integral |

## Fases

1. **Fase 1, frontend:** todas as telas, navegação e fluxos com dados fictícios e armazenamento local.
2. **Fase 2, backend e integrações:** Supabase, PostgreSQL, autenticação, permissões reais, mídias, gateway de pagamento com split, WhatsApp, e-mail, automações e sincronização.

## Stack planejada

React, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons, PWA com service worker e IndexedDB.

## Executar localmente

Requisitos: Node 24 e npm 11.

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run typecheck  # verificação de tipos
npm run build      # build de produção
```

Por enquanto o endereço local mostra apenas um painel provisório de acompanhamento, que lê `docs/ROADMAP.md` e `docs/STATUS_DO_PROJETO.md`. O aplicativo começa no PROMPT 03.

Repositório: https://github.com/FloxHubTec/365todosantodia

## Estrutura atual

```
365TODOSANTODIA/
├── .claude/           Configuração do agente (exclusão de leitura)
├── CLAUDE.md          Diretrizes permanentes para agentes
├── README.md
├── docs/              Documentação do projeto
├── src/               Código (hoje, só o painel provisório)
├── public/            Arquivos copiados como estão no build (inclui _redirects do Netlify)
└── referencias/       Logotipo e referências visuais autorizadas
```

## Documentação

Comece por [CLAUDE.md](CLAUDE.md) e pelo índice [docs/INDICE.md](docs/INDICE.md).
