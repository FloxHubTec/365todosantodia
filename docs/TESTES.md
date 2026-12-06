# Testes e homologação

Nenhum teste foi executado até o momento (não há código).

## 1. Estratégia

| Nível | Ferramenta (instalada no PROMPT 03) | Alvo |
|---|---|---|
| Tipagem e lint | `tsc --noEmit`, ESLint | Todo o código, a cada prompt |
| Unitário | Vitest | `services/` (split, distribuição, número do assinante, datas, centavos, permissões simuladas) |
| Componente | Testing Library | Fluxos críticos e estados (carregando, vazio, erro) |
| Ponta a ponta | Playwright | Jornadas principais dos três ambientes |
| Acessibilidade | axe-core automatizado + verificação manual com leitor de tela | Todas as telas |
| PWA | Lighthouse e testes manuais em Android e iOS | PROMPT 15 |

Política incremental: em cada prompt, testar o módulo alterado e sua regressão direta. Suíte completa nos marcos (PROMPT 08, 14 e 16). Detalhes em [TOKEN_EFFICIENCY.md](TOKEN_EFFICIENCY.md).

## 2. Casos obrigatórios de regra de negócio

| Regra | Casos |
|---|---|
| Split (RN-11) | Mensal 12000 → 4500/7500; trimestral 30000 → 13500/16500; anual 144000 → 54000/90000; regra nova não altera transação antiga; plano abaixo de 45 × meses bloqueado |
| Número do assinante (RN-01) | Formato `365-` + 8 dígitos; unicidade; inalterado após renovação, troca, cancelamento, reativação |
| Distribuição (RN-04) | Não repete conteúdo recebido; data específica tem prioridade; idempotência no mesmo dia; acervo esgotado não repete e gera ocorrência; reativado mantém histórico; plano restringe exclusivos |
| Indicadores (RN-06) | Total do card igual ao total da lista com o mesmo filtro |
| Permissões | Administrador 365 nunca acessa auditoria, governança, split, integrações, mesmo com função personalizada |
| Privacidade (RN-05) | Nenhuma tela administrativa exibe dados de diário ou humor |

## 3. Critérios de homologação

- Toda tela do [MAPA_DE_TELAS.md](MAPA_DE_TELAS.md) existe e tem estados de carregamento, vazio, erro e retorno.
- Nenhum botão sem comportamento.
- WCAG 2.2 AA sem violações críticas no axe; navegação por teclado; leitor de tela nos fluxos principais.
- Toque mínimo 48 px no app do assinante.
- Textos revisados conforme UX writing: sem travessões, sem emojis decorativos, sem texto técnico.
- App instalável e com abertura offline após preparação.
- Nenhuma chamada a serviço real, nenhuma credencial, nenhum dado pessoal real.
- Documentação e STATUS atualizados.

## 4. Registro de execuções

| Data | Prompt | Testes executados | Resultado |
|---|---|---|---|
| 05/12/2026 | Servidor local | `tsc -b`, `vite build`, servidor HTTP 200, atualização automática | Aprovado |
| 05/12/2026 | 03 | `npm install`; `npm audit` (0 vulnerabilidades); `npm run typecheck` (app e Node); `npm run lint`; `npm run test` (8 arquivos, 57 testes); `npm run build`; `npm run test:visual` (51 verificações no Chrome); servidor local HTTP 200 | Aprovado. Detalhes abaixo |

### PROMPT 03 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Formatação pt-BR, fuso Recife, centavos, número do assinante | Vitest | `src/utils/formatacao.test.ts` |
| Permissões: Master total, auditoria e demais módulos não delegáveis mesmo com função ou concessão indevida, negação individual, suspensão, função inativa, escopos financeiros | Vitest | `src/services/permissoes.test.ts` |
| IndexedDB: gravar, versionar, listar, remover, fila de sincronização, navegador sem IndexedDB; preferências locais com valor corrompido e cota cheia | Vitest + fake-indexeddb | `src/storage/armazenamento.test.ts` |
| Preferências (texto, contraste, animações) aplicadas em `<html>` e persistidas; conexão online e offline | Testing Library | `src/contexts/contextos.test.tsx` |
| Coerência dos dados de demonstração (vencimento x situação) | Vitest | `src/mocks/dados.test.ts` |
| Rotas e guardas: sem sessão leva a Entrar, assinante barrado no admin, administrador barrado em `/master/auditoria`, Master com acesso, menu sem módulos negados, indicador igual à lista filtrada, 404 nos ambientes, troca de perfil, Ajustar visualização, aviso offline | Testing Library + roteador em memória | `src/routes/rotas.test.tsx` |
| Componentes: Botão em carregamento, Campo com ajuda e erro, Interruptor, Abas por teclado, Paginação, Diálogo com devolução de foco | Testing Library | `src/components/ui/componentes.test.tsx` |
| Acessibilidade automática de 10 telas (WCAG 2.2 A e AA, exceto contraste) | axe-core em jsdom | `src/tests/acessibilidade.test.tsx` |
| Responsividade em 320, 390, 768, 1024 e 1440 px (8 telas, sem rolagem horizontal, com capturas), texto extra grande em 320 px, contraste ampliado, offline real do navegador, axe-core com contraste calculado pelo navegador | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Problemas encontrados pelos testes e corrigidos no PROMPT 03: transbordo horizontal com texto extra grande em 320 px (Interruptor e identificação do assinante); módulos de desenvolvimento presentes no build de produção; vencimentos de demonstração incoerentes com a situação; telas de página inexistente e acesso negado sem título principal (`h1`); rótulo ARIA em parágrafo no cabeçalho do app.

Não verificado no PROMPT 03: leitor de tela real (NVDA, TalkBack, VoiceOver), dispositivos físicos Android e iOS, navegadores Firefox e Safari. Ficam para o PROMPT 16.

Comandos: `npm run verificar` (tipos, lint, testes e build) e `npm run test:visual` (usa o servidor local; capturas em `test-results/capturas/` ou na pasta indicada em `CAPTURAS`).
