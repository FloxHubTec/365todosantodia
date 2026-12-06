# Changelog

Formato: data, prompt, alterações. Mais recente primeiro.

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
