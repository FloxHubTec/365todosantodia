# Decisões técnicas

Registro de decisões (ADR resumido). Toda nova dependência entra aqui com finalidade.

| ID | Data | Decisão | Motivo | Situação |
|---|---|---|---|---|
| DT-001 | 05/12/2026 | Stack: React, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons | Definida pela responsável | Confirmada |
| DT-002 | 05/12/2026 | PWA com Web App Manifest e service worker; IndexedDB para dados locais | Definida pela responsável | Confirmada |
| DT-003 | 05/12/2026 | SPA única com três ambientes por prefixo de rota (`/`, `/admin`, `/master`) e carregamento sob demanda | Reaproveita Design System e tipos; mantém o pacote do assinante leve | Proposta |
| DT-004 | 05/12/2026 | Camadas pages → features/components → services → adapters, com padrão repositório | Trocar mock por Supabase sem alterar telas | Proposta |
| DT-005 | 05/12/2026 | Dados simulados centralizados em `src/mocks` | Evitar duplicação e números incoerentes | Confirmada |
| DT-006 | 05/12/2026 | Dinheiro em centavos inteiros | Evitar erro de ponto flutuante | Confirmada |
| DT-007 | 05/12/2026 | Datas em UTC, exibição America/Recife; "dia" = dia civil em Recife | Consistência do áudio do dia | Proposta |
| DT-008 | 05/12/2026 | Indicadores e listas usam a mesma consulta; drill-down por filtros na URL | Garantir totais iguais (RN-06) | Proposta |
| DT-009 | 05/12/2026 | Distribuição híbrida como modo inicial, configurável | Definida pela responsável | Confirmada |
| DT-010 | 05/12/2026 | Asaas como preferência inicial de gateway, com contrato que permite Mercado Pago | Definida pela responsável, sujeita a validação | Confirmada com ressalva |
| DT-011 | 05/12/2026 | Nomes de entidades e rotas em português | Coerência com o domínio e a equipe | Proposta |
| DT-012 | 05/12/2026 | Dependências base: react e react-dom 19.3, vite 8.4, @vitejs/plugin-react 6.3, typescript 7.0, @types/react, @types/react-dom, @types/node | Servidor local pedido pela responsável antes do PROMPT 03. @types/node atende ao `vite.config.ts` | Confirmada |
| DT-013 | 05/12/2026 | Monitoramento de arquivos do Vite por polling (300 ms), desligável com `VITE_POLLING=0` | A máquina atingiu o limite de inotify (ENOSPC) e sem isso a página não atualiza sozinha | Provisória (PD-081) |
| DT-014 | 05/12/2026 | Painel provisório em `src/PainelAcompanhamento.tsx` lendo ROADMAP e STATUS por import `?raw` | Acompanhamento sem duplicar dados. Removido no PROMPT 03 | Provisória |
| DT-015 | 05/12/2026 | Tipografia: Lora (títulos) e Source Sans 3 (texto e interface), variáveis, auto-hospedadas via `@fontsource-variable`, subconjunto latino | Proximidade com as referências, legibilidade, licença OFL, funcionamento offline | Proposta (PD-017) |
| DT-016 | 05/12/2026 | Paleta em 3 camadas (base, semântica, componente) com 48 pares de contraste verificados | Acessibilidade AA e fidelidade às referências | Proposta (PD-017) |
| DT-017 | 05/12/2026 | Tokens em variáveis CSS lidas pelo Tailwind; temas e preferências por atributos `data-ambiente`, `data-texto`, `data-contraste`, `data-movimento` | Uma única fonte de estilo para três ambientes e para Ajustar visualização | Proposta |
| DT-018 | 05/12/2026 | App do assinante com tema escuro; Admin e Master com tema claro, diferenciados pela cor do menu lateral (verde-900 e grafite-900) | Leitura prolongada no admin sem perder a marca; identificação clara do Master | Proposta (PD-016) |
| DT-019 | 05/12/2026 | Sem biblioteca de componentes visuais pronta. Primitivas acessíveis próprias; uma biblioteca de primitivas sem estilo (diálogo, menu) pode ser avaliada no PROMPT 03 | Evitar aparência genérica e peso | Proposta |
| DT-020 | 05/12/2026 | Elemento de áudio no layout do app, fora das páginas, com Media Session API | Continuidade da reprodução durante a navegação | Proposta |

## Dependências complementares a avaliar (não instaladas)

Somente se houver necessidade comprovada no prompt correspondente:

| Necessidade | Opção a avaliar | Prompt |
|---|---|---|
| Geração do service worker e manifest | `vite-plugin-pwa` (Workbox) | 03 ou 15 |
| Acesso a IndexedDB | `idb` (pequena) ou Dexie | 03 ou 07 |
| Formulários e validação | `react-hook-form` e `zod` | 04 |
| Gráficos dos dashboards | a definir (Recharts ou similar) | 09 |
| Testes | Vitest, Testing Library, Playwright, axe-core | 03 e 16 |
| Exportação Excel e PDF | a definir | 12 e 14 |
| Fontes | `@fontsource-variable/lora` 5.3.0 e `@fontsource-variable/source-sans-3` 5.3.1 (DT-015) | 03 |
