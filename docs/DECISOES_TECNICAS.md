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
| DT-012 | 05/12/2026 | Dependências base: react e react-dom 19.3, vite 8.4, @vitejs/plugin-react 6.3, typescript 7.0, @types/react, @types/react-dom, @types/node | Servidor local pedido pela responsável antes do PROMPT 03. @types/node atende ao `vite.config.ts` | Revista no PROMPT 03: TypeScript passou para 6.0 (DT-022) |
| DT-013 | 05/12/2026 | Monitoramento de arquivos do Vite por polling (300 ms), desligável com `VITE_POLLING=0` | A máquina atingiu o limite de inotify (ENOSPC) e sem isso a página não atualiza sozinha | Provisória (PD-081) |
| DT-014 | 05/12/2026 | Painel provisório em `src/PainelAcompanhamento.tsx` lendo ROADMAP e STATUS por import `?raw` | Acompanhamento sem duplicar dados. Removido no PROMPT 03 | Encerrada: arquivo removido no PROMPT 03 |
| DT-015 | 05/12/2026 | Tipografia: Lora (títulos) e Source Sans 3 (texto e interface), variáveis, auto-hospedadas via `@fontsource-variable`, subconjunto latino | Proximidade com as referências, legibilidade, licença OFL, funcionamento offline | Proposta (PD-017) |
| DT-016 | 05/12/2026 | Paleta em 3 camadas (base, semântica, componente) com 48 pares de contraste verificados | Acessibilidade AA e fidelidade às referências | Proposta (PD-017) |
| DT-017 | 05/12/2026 | Tokens em variáveis CSS lidas pelo Tailwind; temas e preferências por atributos `data-ambiente`, `data-texto`, `data-contraste`, `data-movimento` | Uma única fonte de estilo para três ambientes e para Ajustar visualização | Proposta |
| DT-018 | 05/12/2026 | App do assinante com tema escuro; Admin e Master com tema claro, diferenciados pela cor do menu lateral (verde-900 e grafite-900) | Leitura prolongada no admin sem perder a marca; identificação clara do Master | Proposta (PD-016) |
| DT-019 | 05/12/2026 | Sem biblioteca de componentes visuais pronta. Primitivas acessíveis próprias; uma biblioteca de primitivas sem estilo (diálogo, menu) pode ser avaliada no PROMPT 03 | Evitar aparência genérica e peso | Proposta |
| DT-020 | 05/12/2026 | Elemento de áudio no layout do app, fora das páginas, com Media Session API | Continuidade da reprodução durante a navegação | Proposta |
| DT-021 | 05/12/2026 | Tailwind CSS 4.3 via `@tailwindcss/vite`, configuração no CSS (`@theme inline`) lendo `src/styles/tokens.css`. Paleta, fontes, raios, sombras e pontos de quebra padrão do Tailwind foram zerados | Só existem classes geradas a partir dos tokens; cor ou tamanho fora do Design System não compila em classe | Confirmada |
| DT-022 | 05/12/2026 | TypeScript ~6.0.3 (em vez de 7.0) e ESLint ~9.39 (em vez de 10) | `typescript-eslint` exige TypeScript abaixo de 6.1 e `eslint-plugin-jsx-a11y` ainda não aceita ESLint 10. Rever quando os plugins acompanharem | Confirmada |
| DT-023 | 05/12/2026 | `react-router` 8.5 (pacote único), `createBrowserRouter`, árvore única em `src/routes/rotas.tsx`, cada tela carregada sob demanda. Catálogo descritivo das rotas (título, módulo, prompt) em `src/config/rotas.ts`, usado pelo menu | Uma fonte para rotas e outra para menu sem repetir regras de permissão | Confirmada |
| DT-024 | 05/12/2026 | Telas autenticadas do assinante com prefixo `/app` (`/app/hoje`, `/app/explorar`, `/app/diario`, `/app/perfil`). Telas públicas ficam na raiz (`/`, `/entrar`) | Separa público e protegido por prefixo, simplifica a guarda e evita colisão com rotas públicas futuras | Proposta (PD-084) |
| DT-025 | 05/12/2026 | Diálogos e gavetas com `<dialog>` nativo (`showModal`), devolução de foco implementada no componente | Foco preso, Esc e camada superior nativos, sem dependência | Confirmada |
| DT-026 | 05/12/2026 | IndexedDB via `idb` 8.0, com migrações versionadas, repositório local genérico por coleção e fila de sincronização. `localStorage` com prefixo `365tsd.v1.` só para preferências e o identificador da sessão demonstrativa | Base offline única para diário, planner e progresso; sem dado sensível em `localStorage` | Confirmada |
| DT-027 | 05/12/2026 | Estado com Context e hooks nativos (sessão, preferências, conexão, avisos) e hook `useConsulta` para carregamento com estados explícitos | Proporcional à Fase 1; sem biblioteca de estado ou cache | Confirmada |
| DT-028 | 05/12/2026 | Ferramentas internas (perfis de demonstração, simulação offline, catálogo `/dev/design-system`) condicionadas diretamente a `import.meta.env.DEV` | Verificado no PROMPT 03: o build de produção não contém esses módulos | Confirmada |
| DT-029 | 05/12/2026 | Testes: Vitest 5, jsdom, Testing Library, fake-indexeddb, axe-core. Testes visuais com Playwright 1.65 usando o Chrome instalado no sistema (`channel: 'chrome'`), sem baixar navegadores | Cobertura de regras, componentes, rotas, acessibilidade e responsividade sem dependências pesadas | Confirmada |
| DT-030 | 05/12/2026 | ESLint com `typescript-eslint` strict, `react-hooks` 7 e `jsx-a11y`, mais regra que impede importar `src/adapters` fora de `src/services` | Acessibilidade e separação de camadas verificadas automaticamente. Prettier não foi adotado (PD-083) | Confirmada |
| DT-031 | 05/12/2026 | Verificação de tipos em dois projetos: `tsconfig.json` (app, tipos de navegador) e `tsconfig.node.json` (Vite, Playwright e testes visuais, tipos Node) | Impede uso acidental de APIs Node no código do aplicativo | Confirmada |
| DT-032 | 05/12/2026 | Favicon (64 px), ícone Apple (180 px) e cópia WebP de 256 px gerados a partir do logotipo candidato; original intacto | Uso provisório até o logotipo aprovado e o vetor (PD-001, PD-004) | Provisória |
| DT-033 | 06/12/2026 | Cadastro e login demonstrativos numa base local (IndexedDB) que faz o papel do servidor: contas, senhas, fotos e situações simuladas. Coleções de demonstração ficam fora da fila de sincronização (opção `sincronizar: false` em `criarRepositorioLocal`) | Permite testar os fluxos completos sem backend. Fase 2 troca o adaptador por Supabase Auth mantendo os contratos | Confirmada para a Fase 1 |
| DT-034 | 06/12/2026 | Senhas das contas de demonstração guardadas só como derivação PBKDF2-SHA256 (100 mil iterações, sal aleatório), nunca em texto. Perfis fixos usam a senha pública `demonstracao365`, que existe só no adaptador simulado | Cumpre "não armazenar senhas reais". Exceção da Fase 1 à ARQUITETURA seção 5, porque a base local substitui o servidor. Não é segurança real | Confirmada para a Fase 1 |
| DT-035 | 06/12/2026 | Sessão demonstrativa: "Manter minha conta conectada" grava o identificador em `localStorage`; desmarcado, em `sessionStorage` (some ao fechar o navegador). Sessão com usuário inexistente, inativo ou valor corrompido é encerrada com aviso | Comportamento esperado pelo assinante. Fase 2 usa os tokens do Supabase Auth | Confirmada para a Fase 1 |
| DT-036 | 06/12/2026 | Número público gerado na criação da conta, com `crypto.getRandomValues`, nova tentativa em colisão e sem relação com data ou ordem. Conta e assinatura são separadas: conta nova nasce sem assinatura | RN-01.2 e RN-01.4. Momento da atribuição a validar (PD-087) | Proposta |
| DT-037 | 06/12/2026 | Regras de acesso por situação da assinatura numa função pura (`services/acessoAssinatura.ts`), usada pela guarda `ExigirAcessoConteudo` em Hoje e Explorar. Diário fica aberto (proposta RN-02.8) | Fonte única para guardas, avisos e Minha assinatura. Fase 2: o servidor decide (RN-02.7) | Proposta (PD-020, PD-021, PD-023) |
| DT-038 | 06/12/2026 | Formulários do PROMPT 04 com estado React e validações próprias em `utils/validacao.ts`; `react-hook-form` e `zod` (previstos na tabela abaixo) não foram instalados | Poucos campos, mensagens específicas em pt-BR e nenhuma dependência nova. Reavaliar nos formulários administrativos (PROMPTS 09 e 10) | Confirmada |
| DT-039 | 06/12/2026 | Foto do perfil reduzida no aparelho para 384 px em JPEG (canvas) e guardada no IndexedDB, entrando na fila de sincronização. Sem foto, iniciais | Arquivo pequeno, pronto para o Supabase Storage na Fase 2. Nunca usa foto do Padre Alex | Confirmada para a Fase 1 |
| DT-040 | 06/12/2026 | Convite de instalação: o evento `beforeinstallprompt` é guardado e só usado quando a pessoa toca em "Instalar no meu celular". Instalação só é declarada após `appinstalled` ou modo aplicativo | Evita afirmar instalação sem confirmação técnica. O evento só ocorre após manifest e service worker (PROMPT 15) | Confirmada |
| DT-041 | 06/12/2026 | Mídias de demonstração geradas pelo script `scripts/gerar-midias-demo.mjs`: sons ambientes próprios (WebAudio no Chrome, gravados em WebM/Opus de 48 kbps), sem voz, com a duração gravada no arquivo (elemento EBML Duration). Três arquivos em `public/midias-demo/` | Não havia codificador de áudio na máquina. Nada de voz, nada atribuído ao Padre Alex, nada protegido. Safari antigo pode não tocar WebM/Opus (PD-097). Substituídos pelas gravações oficiais (PD-093) | Confirmada para a Fase 1 |
| DT-042 | 06/12/2026 | Player centralizado num único `new Audio()` no `ProvedorPlayer`, acima das rotas do app: continua na navegação interna, nunca toca dois áudios, nada começa sem toque. Mini player fixo acima da navegação inferior. Controles do aparelho pela Media Session. Velocidade lembrada em `velocidade-audio`. Progresso salvo a cada 5 s, ao pausar e ao terminar | Fecha DT-020. Reprodução com a tela bloqueada depende do navegador e do sistema; o service worker (PROMPT 15) não muda isso. Fechar ou recarregar a página interrompe o áudio, mas a posição fica salva | Confirmada |
| DT-043 | 06/12/2026 | Regra de conclusão: um áudio está concluído ao chegar a 90% (`LIMIAR_CONCLUSAO` em `services/uso.ts`) ou ao fim; texto e prática, por toque explícito ("Marcar como lido", "Marcar como realizada", "Concluir prática"). Abrir uma página nunca conclui. Retomada a partir da posição salva | Uma fonte para a regra; o limiar é configurável (PD-094) | Proposta |
| DT-044 | 06/12/2026 | Retiros, Travessias e treinamentos (Fortemente) usam uma única estrutura `Jornada` em etapas, com uma página comum (A25 e A29). A experiência completa de jornadas fica no PROMPT 06 | Evita três implementações paralelas. Classificação e planos do Fortemente a validar (PD-098) | Proposta |
| DT-045 | 06/12/2026 | Uso pessoal numa fonte única, `BibliotecaPessoalContext`: favoritos, progresso, práticas e downloads. Todos os módulos e o futuro "Meus favoritos" (PROMPT 08) leem dali. Humor fica fora do contexto, lido só pelo seletor | Sem listas paralelas e divergentes. Na Fase 2 o adaptador sincroniza com o servidor | Confirmada |
| DT-046 | 06/12/2026 | Motor de distribuição como função pura (`adapters/mock/motorDistribuicao.ts`), na ordem: idempotência, data específica, calendário editorial, sazonal na janela, atemporal ou exclusivo reutilizável (mais antigo primeiro), senão "sem inédito" sem repetir. Distribuição gravada por assinante, dia e espaço; ocorrências sem inédito registradas para a Central inteligente (PROMPT 11) | Testável e determinístico. Na Fase 2 a decisão vai para o servidor com chave única (RN-04.9) | Proposta, com RN-04 |
| DT-047 | 06/12/2026 | Downloads reais: o arquivo é baixado com `fetch`, com progresso, cancelamento e estados (baixando, concluído, interrompido, falha, removido), e guardado como ArrayBuffer no IndexedDB, fora da fila de sincronização. O player usa o arquivo local quando existe. Nada é declarado baixado sem o arquivo | Cumpre "não simular arquivos". Cota de armazenamento, limpeza e cache de mídia ficam com o PROMPT 15 | Confirmada para a Fase 1 |
| DT-048 | 06/12/2026 | `CardLink` não aplica `block` quando recebe `flex` ou `grid`, e `CapaConteudo` só usa largura total se não receber uma largura própria | As duas classes juntas conflitavam e deixavam o conteúdo sair do card a 320 px | Confirmada |

## Dependências instaladas no PROMPT 03

| Pacote | Versão | Tipo | Finalidade |
|---|---|---|---|
| `react-router` | 8.5 | aplicação | Rotas, guardas e carregamento sob demanda (DT-023) |
| `lucide-react` | 1.88 | aplicação | Ícones (DESIGN_SYSTEM seção 12) |
| `idb` | 8.0 | aplicação | IndexedDB com promessas (DT-026) |
| `@fontsource-variable/lora`, `@fontsource-variable/source-sans-3` | 5.3 | aplicação | Fontes auto-hospedadas, funcionam offline (DT-015) |
| `tailwindcss`, `@tailwindcss/vite` | 4.3 | desenvolvimento | Estilos a partir dos tokens (DT-021) |
| `eslint`, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `globals` | 9.39, 8.74, 7.1, 6.10 | desenvolvimento | Lint de código, hooks, acessibilidade e camadas (DT-030) |
| `vitest`, `jsdom` | 5.1, 31 | desenvolvimento | Testes unitários e de componentes |
| `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` | 16.3, 14.6, 8.0 | desenvolvimento | Testes pelo ponto de vista da pessoa usuária |
| `fake-indexeddb` | 6.2 | desenvolvimento | IndexedDB em memória para testes |
| `axe-core` | 4.14 | desenvolvimento | Verificação automática WCAG |
| `@playwright/test` | 1.65 | desenvolvimento | Testes visuais e responsivos com o Chrome do sistema (DT-029) |

`npm audit` em 05/12/2026: ver registro em [TESTES.md](TESTES.md) seção 4.

## Dependências complementares a avaliar (não instaladas)

Somente se houver necessidade comprovada no prompt correspondente:

| Necessidade | Opção a avaliar | Prompt |
|---|---|---|
| Geração do service worker e manifest | `vite-plugin-pwa` (Workbox) | 15 |
| Acesso a IndexedDB | `idb` 8.0, **instalada no PROMPT 03** (DT-026) | 03 |
| Formulários e validação | `react-hook-form` e `zod`. **Não instalados no PROMPT 04** (DT-038) | 09 e 10 |
| Gráficos dos dashboards | a definir (Recharts ou similar) | 09 |
| Testes | Vitest, Testing Library, Playwright, axe-core, **instalados no PROMPT 03** (DT-029) | 03 e 16 |
| Exportação Excel e PDF | a definir | 12 e 14 |
| Fontes | `@fontsource-variable/lora` 5.3.0 e `@fontsource-variable/source-sans-3` 5.3.1 (DT-015), **instaladas no PROMPT 03** | 03 |
