# 365 Todo Santo Dia

Um lugar para cuidar da vida enquanto ela acontece.

Plataforma web responsiva, instalável como aplicativo (PWA), que reúne espiritualidade, saúde emocional e vida cotidiana. Conteúdos sob responsabilidade do Padre Alex. Desenvolvimento e gestão tecnológica: FloxHub.

## Situação

Fase 1, frontend demonstrativo com dados fictícios. Concluídos até o PROMPT 06: entrada do assinante, Hoje, Minha Espiritualidade, Minha Mente, Preciso de uma Pausa, Explorar, Escola da Vida, Travessias, bibliotecas, players de áudio e vídeo e leitor de textos e PDF. A documentação de arquitetura, requisitos, regras de negócio e telas está em [docs/](docs/). A situação detalhada fica em [docs/STATUS_DO_PROJETO.md](docs/STATUS_DO_PROJETO.md).

## Ambientes

| Ambiente | Público | Orientação |
|---|---|---|
| Aplicativo do assinante | Assinantes | Mobile-first, instalável, acessível |
| Administração 365 Todo Santo Dia | Equipe do Padre Alex, conforme permissões concedidas pela FloxHub | Desktop-first |
| ADM Master FloxHub | FloxHub | Desktop-first, controle integral |

## Fases

1. **Fase 1, frontend:** todas as telas, navegação e fluxos com dados fictícios e armazenamento local.
2. **Fase 2, backend e integrações:** Supabase, PostgreSQL, autenticação, permissões reais, mídias, gateway de pagamento com split, WhatsApp, e-mail, automações e sincronização.

## Stack

React 19, TypeScript 6, Vite 8, Tailwind CSS 4, React Router 8, Lucide, idb (IndexedDB). PWA com service worker previsto para o PROMPT 15. Versões e finalidades em [docs/DECISOES_TECNICAS.md](docs/DECISOES_TECNICAS.md).

## Executar localmente

Requisitos: Node 24 e npm 11.

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run typecheck  # verificação de tipos
npm run lint       # lint, acessibilidade e camadas
npm run test       # testes automatizados
npm run build      # build de produção
npm run verificar  # tudo acima, em sequência
npm run test:visual # testes visuais com o Chrome instalado (usa o servidor local)
```

Endereços locais:

| Endereço | Conteúdo |
|---|---|
| `/` | Abertura (leva a Boas-vindas ou ao início do perfil) |
| `/boas-vindas` | Boas-vindas, com Entrar e Criar conta |
| `/entrar` | Entrar com e-mail e senha; em desenvolvimento, acesso de demonstração recolhido no fim da tela |
| `/cadastro` | Criar conta em 3 etapas, depois foto opcional e tutorial |
| `/recuperar-senha`, `/recuperar-acesso` | Recuperação simulada (nenhum e-mail é enviado) |
| `/tutorial` | Apresentação em 9 etapas |
| `/instalar`, `/ajuda`, `/visualizacao`, `/termos`, `/privacidade` | Instalação, Ajuda, visualização, documentos demonstrativos |
| `/app/perfil/assinatura`, `/app/perfil/foto` | Minha assinatura e Minha foto |
| `/app/hoje`, `/app/avisos`, `/app/espiritualidade`, `/app/mente`, `/app/pausa`, `/app/apoio`, `/app/explorar`, `/app/diario`, `/app/perfil` | Aplicativo do assinante |
| `/app/perfil/visualizacao` | Ajustar visualização (tamanho do texto, contraste, animações) |
| `/admin`, `/admin/assinantes` | Administração 365 |
| `/master`, `/master/auditoria` | ADM Master FloxHub |
| `/dev/design-system` | Catálogo do Design System (só em desenvolvimento) |

Perfis de demonstração entram com a senha `demonstracao365` (por exemplo, `maria.aparecida.souza@exemplo.invalid`). Contas criadas em `/cadastro` ficam só neste navegador. Em desenvolvimento, o botão "Desenvolvimento" troca o perfil (assinante, administrador, Master), simula a situação da assinatura e simula falta de internet. Nada disso existe no build de produção. A sessão é demonstrativa e não é segurança: a autorização real chega na Fase 2.

Repositório: https://github.com/FloxHubTec/365todosantodia

## Estrutura atual

```
365TODOSANTODIA/
├── .claude/           Configuração do agente (exclusão de leitura)
├── CLAUDE.md          Diretrizes permanentes para agentes
├── README.md
├── docs/              Documentação do projeto
├── src/               Código do aplicativo (camadas em docs/ARQUITETURA.md seção 9)
├── tests-visuais/     Testes visuais e responsivos (Playwright)
├── public/            Arquivos copiados como estão no build (inclui _redirects do Netlify)
└── referencias/       Logotipo e referências visuais autorizadas
```

## Documentação

Comece por [CLAUDE.md](CLAUDE.md) e pelo índice [docs/INDICE.md](docs/INDICE.md).
