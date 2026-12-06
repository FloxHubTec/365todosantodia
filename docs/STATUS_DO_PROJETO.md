# Status do projeto

Última atualização: 05/12/2026.

## 1. Situação

| Item | Valor |
|---|---|
| Fase | 1 (frontend demonstrativo) |
| Prompt atual | 03 concluído, aguardando validação |
| Prompts concluídos | 01, 01-A, 02, 03 |
| Última entrega validada pela responsável | Nenhuma ainda |
| Próxima etapa | PROMPT 04, Login, cadastro, tutorial e navegação. **Não autorizado ainda** |

## 2. Implementação

| Item | Situação |
|---|---|
| Código-fonte | Fundação completa em `src/` (camadas em ARQUITETURA seção 9) |
| Telas | 12 visualizações da fundação (A01, A03, A16, A33, A54, A60, A75, A80, B04, B05, C02, C23), além de acesso negado. Versões completas nos prompts do ROADMAP. Total planejado: 161 |
| Sessão | Demonstrativa, 3 perfis (assinante, administrador, Master). Troca só em desenvolvimento, pelo botão "Desenvolvimento" ou em `/entrar` |
| Dependências | DECISOES_TECNICAS, seção "Dependências instaladas no PROMPT 03" |
| Integrações | Nenhuma |
| Repositório git | github.com/FloxHubTec/365todosantodia, branch `main`. Commits locais ainda não enviados |
| Servidor local | `npm run dev`, http://127.0.0.1:5173 |

Endereços locais: `/` abertura, `/entrar`, `/app/hoje`, `/app/perfil/visualizacao`, `/admin`, `/admin/assinantes`, `/master`, `/master/auditoria`, `/dev/design-system`.

## 3. Testes realizados

05/12/2026, PROMPT 03: tipos, lint, 57 testes automatizados, build e 51 verificações visuais no Chrome, todos aprovados. `npm audit`: 0 vulnerabilidades. Detalhes e limites em [TESTES.md](TESTES.md) seção 4.

## 4. Arquivos principais

`src/routes/rotas.tsx` (rotas), `src/config/rotas.ts` (catálogo), `src/services/permissoes.ts` (autorização), `src/mocks/dados.ts` (dados fictícios), `src/styles/tokens.css` (tokens), `src/storage/` (dados locais), `eslint.config.js`, `playwright.config.ts`, `tsconfig.json`, `tsconfig.node.json`.

## 5. Estruturas reutilizáveis

Especificações em [DESIGN_COMPONENTES.md](DESIGN_COMPONENTES.md). Esta tabela lista o que já existe no código. Antes de criar algo, procure aqui.

| Tipo | Nome | Caminho | Finalidade |
|---|---|---|---|
| Componente | Botao, BotaoLink, BotaoIcone | `src/components/ui/Botao.tsx` | Ações; variantes primário, secundário, terciário, crítico; tamanhos app e admin; carregamento |
| Componente | BotaoVoltar | `src/components/ui/BotaoVoltar.tsx` | Voltar com destino padrão quando não há histórico |
| Componente | Campo, AreaTexto, Seletor | `src/components/ui/Campo.tsx` | Campos com rótulo, ajuda e erro ligados por ARIA |
| Componente | CaixaSelecao, GrupoOpcoes, Interruptor | `src/components/ui/Escolhas.tsx` | Escolhas; Interruptor mostra Ligado ou Desligado em texto |
| Componente | CampoBusca | `src/components/ui/CampoBusca.tsx` | Busca com espera de 300 ms e botão limpar |
| Componente | Card, CardLink | `src/components/ui/Card.tsx` | Superfícies padrão, clara e plana |
| Componente | SeloStatus | `src/components/ui/SeloStatus.tsx` | Situação com ícone, texto e cor |
| Componente | Avatar | `src/components/ui/Avatar.tsx` | Foto ou iniciais, 40, 56 e 96 px |
| Componente | Dialogo, DialogoConfirmacao | `src/components/ui/Sobreposicao.tsx` | Modal e gaveta com `<dialog>` nativo |
| Componente | Alerta | `src/components/ui/Alerta.tsx` | Mensagem em bloco por tom |
| Componente | Dica | `src/components/ui/Dica.tsx` | Dica por foco e passagem do ponteiro |
| Componente | Carregando, Esqueleto, EsqueletoLista | `src/components/ui/Carregando.tsx` | Estados de carregamento |
| Componente | EstadoVazio, EstadoErro | `src/components/ui/Estados.tsx` | Estados vazio e de erro com ação |
| Componente | CabecalhoPagina, CabecalhoSecao | `src/components/ui/Cabecalhos.tsx` | Títulos de página (`h1`) e seção |
| Componente | Abas | `src/components/ui/Abas.tsx` | Abas ARIA com setas, Home e End |
| Componente | TrilhaNavegacao | `src/components/ui/TrilhaNavegacao.tsx` | Trilha de navegação dos painéis |
| Componente | Paginacao | `src/components/ui/Paginacao.tsx` | "Mostrando X a Y de Z", anterior e próxima |
| Componente | Tabela | `src/components/ui/Tabela.tsx` | Tabela genérica com ordenação, legenda e vazio |
| Componente | CartaoMetrica | `src/components/ui/CartaoMetrica.tsx` | Indicador que abre a lista filtrada |
| Componente | IndicadorProgresso | `src/components/ui/IndicadorProgresso.tsx` | Barra ou etapas |
| Componente | ItemNotificacao | `src/components/ui/ItemNotificacao.tsx` | Item da lista de avisos |
| Componente | ProvedorAvisos, useAvisos | `src/components/feedback/Avisos.tsx` | Avisos temporários (6 s, pausa com foco) |
| Componente | IndicadorConexao | `src/components/feedback/IndicadorConexao.tsx` | Faixa de sem internet e de conexão restabelecida |
| Funcionalidade | IdentificacaoAssinante | `src/features/assinantes/IdentificacaoAssinante.tsx` | Foto, nome, número com Copiar, plano, situação, validade |
| Funcionalidade | MetricasAssinantes | `src/features/assinantes/MetricasAssinantes.tsx` | Indicadores de assinantes para Admin e Master |
| Funcionalidade | SITUACAO_ASSINATURA | `src/features/assinaturas/situacao.ts` | Texto e tom de cada situação, fonte única |
| Funcionalidade | GavetaNotificacoes | `src/features/notificacoes/GavetaNotificacoes.tsx` | Gaveta de avisos do assinante |
| Layout | AppLayout, PainelLayout, PublicoLayout | `src/layouts/` | Assinante, Admin e Master, público |
| Rotas | ExigirAmbiente, ExigirModulo | `src/routes/guardas.tsx` | Guardas demonstrativas por ambiente e módulo |
| Contexto | ProvedorSessao, ProvedorPreferencias, ProvedorConexao | `src/contexts/` | Sessão, preferências de visualização, conectividade |
| Hook | useConsulta, usePermissao, useAmbienteVisual | `src/hooks/` | Carregamento com estados, permissão, tema do ambiente |
| Serviço | pode, podeAcessarAmbiente, modulosVisiveis | `src/services/permissoes.ts` | Autorização centralizada |
| Serviço | assinantes, autenticacao, administracao, notificacoes | `src/services/` | Único caminho até os adaptadores |
| Armazenamento | criarRepositorioLocal, fila de sincronização, preferências locais | `src/storage/` | IndexedDB versionado e `localStorage` |
| Utilitário | formatarMoeda, formatarData, saudacao e demais | `src/utils/formatacao.ts` | pt-BR, America/Recife, centavos |
| Configuração | MODULOS, CATALOGO_ROTAS | `src/config/` | Módulos, ações, delegação e catálogo de rotas |
| Testes | renderizarApp | `src/tests/auxiliares.tsx` | App completo em rota e perfil de teste |

## 6. Protocolo de retomada

1. Ler esta página e o [INDICE.md](INDICE.md).
2. Confirmar com a responsável se o próximo prompt foi autorizado.
3. Abrir apenas os documentos indicados no índice para a tarefa.
4. Verificar o estado real dos arquivos antes de editar.
5. Ao concluir, atualizar as seções 1 a 5 desta página, o CHANGELOG e as PENDENCIAS.

## 7. Problemas e riscos abertos

- Validações de identidade pendentes: logotipo (PD-001), vetor (PD-004), paleta e fontes (PD-017), divergências das referências (PD-007, PD-008, PD-009, PD-014, PD-015), padrões do admin sem referência (PD-016).
- Limite de monitoramento de arquivos da máquina (PD-081), contornado por polling.
- Prefixo `/app` nas rotas do assinante precisa de validação (PD-084).
- E-mail do autor dos commits locais parece provisório (PD-086); nada foi enviado ao GitHub.
- Decisões financeiras abertas (PD-050 a PD-054) afetam os PROMPTS 12 e 13.
- Pendências abertas no total: ver [PENDENCIAS.md](PENDENCIAS.md).
