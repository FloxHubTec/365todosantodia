# Changelog

Formato: data, prompt, alterações. Mais recente primeiro.

## 05/12/2026 · PROMPT 03

- Fundação do frontend: Tailwind CSS 4 a partir dos tokens, React Router com telas sob demanda, Lucide, idb, fontes auto-hospedadas, ESLint e ferramentas de teste (DT-021 a DT-032).
- Estrutura `src/` por camadas: app, routes, layouts, pages, features, components, hooks, contexts, services, adapters, storage, types, utils, mocks, styles, config, tests.
- Tokens do Design System em `src/styles/tokens.css` e `global.css`; temas assinante, admin e master; contraste ampliado, três tamanhos de texto e redução de movimento.
- 35 componentes de interface reutilizáveis (lista em STATUS seção 5), três layouts, guardas por ambiente e por módulo, sessão demonstrativa com três perfis e autorização centralizada (auditoria exclusiva do Master).
- Armazenamento local: IndexedDB versionado com fila de sincronização; preferências em `localStorage`.
- Visualizações iniciais: abertura, entrar, Hoje, Explorar, Diário, Perfil, Ajustar visualização, painel e assinantes da Administração 365, Painel Master, Logs e auditoria, páginas de acesso negado e não encontrada. Catálogo interno em `/dev/design-system` (só desenvolvimento).
- Removido o painel provisório `src/PainelAcompanhamento.tsx` (DT-014). Favicon e ícone Apple provisórios a partir do logotipo candidato.
- Testes: 57 automatizados e 51 verificações visuais no Chrome (TESTES seção 4).
- Pendências PD-083 a PD-086.

## 05/12/2026 · PROMPT 02

- 5 imagens de referência das telas encontradas em Downloads, copiadas para `referencias/imagens-do-aplicativo/` e analisadas.
- `DESIGN_SYSTEM.md` reescrito como versão 1.0: análise das referências, paleta com 48 pares de contraste verificados, tipografia, espaçamentos, tokens, três ambientes, acessibilidade, Ajustar visualização, estados, player, offline, ícones, imagens, dados e finanças, responsividade, UX writing e especificações conceituais de 6 telas.
- Criado `DESIGN_COMPONENTES.md` com a especificação dos componentes.
- Decisões DT-015 a DT-020; pendências PD-007 a PD-009 e PD-014 a PD-017; PD-002 resolvida.
- Nenhuma tela implementada, nenhuma dependência instalada.

## 05/12/2026 · Move _redirects

- `_redirects` movido da raiz para `public/`.

## 05/12/2026 · Repositório e servidor local (pedido da responsável)

- Repositório git próprio criado e ligado a github.com/FloxHubTec/365todosantodia, preservando o `_redirects` já existente no remoto.
- Criados `.gitignore`, `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/PainelAcompanhamento.tsx`.
- Instaladas as dependências base (DT-012). `npm audit`: 0 vulnerabilidades.
- Servidor local em http://127.0.0.1:5173 com painel provisório de acompanhamento.

## 05/12/2026 · PROMPT 01-A (complementar)

- Criado `docs/TOKEN_EFFICIENCY.md` com a estratégia de eficiência de contexto.
- Criado `docs/INDICE.md`, índice central com a fonte oficial de cada assunto.
- Criado `.claude/settings.json` bloqueando a leitura de pastas geradas (node_modules, dist, coverage, caches).
- `CLAUDE.md` passou a referenciar o índice e a diretriz de eficiência.
- `STATUS_DO_PROJETO.md` ganhou protocolo de retomada de sessão.

## 05/12/2026 · PROMPT 01

- Diretório inspecionado: estava vazio.
- Criados `CLAUDE.md`, `README.md` e os 15 documentos obrigatórios em `docs/`.
- Criada a pasta `referencias/` com subpastas e inventário.
- Copiado logotipo candidato de `~/Downloads` para `referencias/logotipo/` (aprovação pendente).
- Registrada a diretriz permanente de comunicação e UX writing.
- Nenhuma tela implementada. Nenhuma dependência instalada. Nenhuma integração realizada.
