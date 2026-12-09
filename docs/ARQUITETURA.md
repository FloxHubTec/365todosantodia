# Arquitetura

Status: **implementada na fundação** (PROMPT 03). Estrutura real na seção 9.

## 1. Visão geral

Uma única aplicação React (SPA) com três ambientes separados por rota, layout e guarda de acesso. Na Fase 1 todos os dados vêm de adaptadores simulados. Na Fase 2 os mesmos serviços passam a usar adaptadores reais, sem alterar páginas e componentes.

```
┌────────────────────────────────────────────────────────────────┐
│                         Navegador / PWA                        │
│                                                                │
│  Ambiente 01 Assinante   Ambiente 02 Admin 365   Ambiente 03   │
│  rotas /app              rotas /admin            Master        │
│  AppLayout (mobile)      PainelLayout (desktop)  rotas /master │
│        │                        │                     │        │
│        └──────────── pages / features ────────────────┘        │
│                              │                                 │
│                      hooks e contexts                          │
│                              │                                 │
│                 services (regras de negócio)                   │
│                              │                                 │
│                adapters (contratos de dados)                   │
│         ┌──────────────┬─────────────┬──────────────┐          │
│      Fase 1: mock    IndexedDB    Fase 2: Supabase, gateway,   │
│      (src/mocks)     (local)      mensageria                   │
└────────────────────────────────────────────────────────────────┘
```

## 2. Camadas

| Camada | Pasta | Responsabilidade | Não pode |
|---|---|---|---|
| Aplicação | `src/app/` | Providers, inicialização, registro do service worker | Conter regra de negócio |
| Rotas | `src/routes/` | Definição de rotas, guardas por ambiente e permissão, carregamento sob demanda | Buscar dados |
| Layouts | `src/layouts/` | Estrutura de cada ambiente (navegação inferior, menu lateral, cabeçalho) | Conhecer entidades |
| Páginas | `src/pages/` | Composição de telas por rota | Chamar adaptadores diretamente |
| Funcionalidades | `src/features/` | Módulos de domínio (diario, planner, financeiro, distribuicao...) com componentes, hooks e serviços próprios | Importar outra feature por caminho interno |
| Componentes | `src/components/` | Componentes visuais reutilizáveis e sem domínio (Button, Card, Dialog, Player, DataTable) | Conter regra de negócio |
| Hooks | `src/hooks/` | Hooks genéricos (conexão, preferências, mídia) | Acessar provedores externos |
| Contextos | `src/contexts/` | Sessão, preferências de acessibilidade, ambiente, permissões simuladas | Armazenar segredos |
| Serviços | `src/services/` | Regras de negócio puras e orquestração (split, distribuição, assinatura) | Depender de React |
| Adaptadores | `src/adapters/` | Implementações dos contratos de dados: `mock`, `local` (IndexedDB), futuramente `supabase`, `asaas`, `mercadopago` | Ser importados por componentes |
| Tipos | `src/types/` | Entidades e contratos (ver [MODELO_DE_DADOS.md](MODELO_DE_DADOS.md)) | |
| Utilitários | `src/utils/` | Datas no fuso America/Recife, formatação BRL, centavos | |
| Dados simulados | `src/mocks/` | Fonte única de dados fictícios coerentes | Ser duplicados em componentes |
| Estilos | `src/styles/` | Tokens do Design System e Tailwind | |
| Recursos | `src/assets/` | Logotipo, imagens autorizadas, fontes | |
| Testes | `src/tests/` e arquivos `*.test.ts` | Testes unitários e de componentes | |

Regra de dependência: `pages → features/components → hooks/contexts → services → adapters → types`. Nunca no sentido inverso.

## 3. Contratos de dados (padrão repositório)

Cada entidade tem uma interface de repositório em `src/types` ou `src/adapters/contracts`, por exemplo:

```ts
interface AssinaturaRepository {
  buscarAtualDoAssinante(assinanteId: string): Promise<Assinatura | null>;
  listar(filtro: FiltroAssinaturas, pagina: Paginacao): Promise<Pagina<Assinatura>>;
}
```

A seleção do adaptador acontece em um único ponto (`src/adapters/index.ts`), controlada por configuração de ambiente. Na Fase 1 só existe o adaptador `mock`.

## 4. Ambientes e separação

| Ambiente | Prefixo de rota | Layout | Guarda (Fase 1) | Guarda (Fase 2) |
|---|---|---|---|---|
| Público | `/`, `/entrar` | `PublicoLayout` | Nenhuma | Nenhuma |
| Assinante | `/app` (DT-024) | `AppLayout` com navegação inferior: Hoje, Explorar, Diário, Perfil | Sessão simulada | Supabase Auth |
| Administração 365 | `/admin` | `PainelLayout` (ambiente admin) com menu lateral filtrado por permissões | Perfil simulado e matriz de permissões simulada | Supabase Auth, claims, RLS e verificação no servidor |
| ADM Master | `/master` | `PainelLayout` (ambiente master, menu grafite) | Perfil simulado | Autenticação com segundo fator, RLS, verificação no servidor |

Os ambientes não são exclusivos (PERMISSOES seção 7): o Assinante (`/app`) é aberto por todos os perfis, a Administração 365 pelo administrador e pelo ADM Master, e o ADM Master só por ele. A mesma sessão serve aos três; o destino após entrar é `INICIO_APLICATIVO` e os atalhos entre ambientes vêm de `atalhosDeAmbiente` (`routes/destinos.ts`). No `SessaoContext`, `titularId` identifica o dono dos registros pessoais (assinante ou, em contas administrativas, o próprio usuário) e `planoAcesso` é o plano usado na elegibilidade (`acesso-institucional` para contas com acesso institucional, RN-02.10). A regra de liberação por plano é única (`planoLibera` em `utils/acessoInstitucional.ts`) e serve a services e adaptadores.

O código de `/admin` e `/master` é carregado sob demanda (lazy loading), para não pesar no aplicativo do assinante. A decisão entre subdomínios ou builds separados para produção está em [PENDENCIAS.md](PENDENCIAS.md) (PD-010).

## 5. Dados locais e offline

- IndexedDB para: rascunhos e registros do diário, planner, progresso, fila de sincronização, metadados de downloads.
- Cache Storage (service worker, PROMPT 15) só para os arquivos da aplicação da versão atual. Mídias baixadas ficam no IndexedDB, por pessoa. Estratégias, atualização e matriz em [PWA_E_OFFLINE.md](PWA_E_OFFLINE.md).
- `localStorage` apenas para preferências não sensíveis (tamanho de fonte, tutorial concluído).
- Nunca armazenar no dispositivo: senhas, tokens além do necessário à sessão, dados de cartão, chaves. Exceção só da Fase 1: derivação PBKDF2 das senhas das contas de demonstração (DT-034).
- Fila de sincronização com identificador de operação, carimbo de tempo e versão do registro, preparada para resolução de conflitos na Fase 2. Detalhes em [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md), seção Offline.

## 6. Datas, moeda e fuso

- Todas as datas são gravadas em ISO 8601 UTC e exibidas no fuso America/Recife.
- "Dia" para fins de áudio diário, humor e diário é o dia civil em America/Recife.
- Valores monetários em centavos inteiros (`number` inteiro na Fase 1, `bigint`/`integer` no banco). Formatação com `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`.

## 7. Preparação para a Fase 2

- Adaptadores Supabase substituem os simulados sem mudança nas páginas.
- Regras críticas (split, geração do número do assinante, confirmação de pagamento, distribuição de conteúdo, permissões) existirão em `services/` na Fase 1 apenas para demonstração. Na Fase 2 a fonte de verdade passa a ser o backend (funções de banco, Edge Functions ou serviço dedicado). O frontend nunca será a autoridade dessas regras.
- Webhooks de gateway são recebidos apenas pelo backend.

## 8. Qualidade

- TypeScript em modo estrito.
- ESLint configurado no PROMPT 03 (DT-030), com regra que impede importar adaptadores fora de `services/`. Prettier pendente (PD-083).
- Testes unitários para serviços de regra de negócio, testes de componentes para fluxos críticos. Ver [TESTES.md](TESTES.md).

## 9. Estrutura implementada (PROMPT 03)

```
src/
├── app/          App (provedores e roteador) e LimiteErro
├── routes/       rotas.tsx (árvore única, telas sob demanda), guardas.tsx, destinos.ts
├── layouts/      AppLayout, PainelLayout (admin e master), PublicoLayout
├── pages/        publico/, assinante/, admin/, master/, dev/ (só desenvolvimento)
├── features/     acesso/, ajuda/, assinantes/, assinaturas/, instalacao/, legal/, notificacoes/, perfil/, tutorial/, dev/
├── components/   ui/ (primitivas) e feedback/ (avisos, conexão)
├── hooks/        useConsulta, usePermissao, useAmbienteVisual
├── contexts/     Sessao, Preferencias, Conexao
├── services/     permissoes, acessoAssinatura, assinantes, autenticacao, demonstracao, administracao, notificacoes
├── adapters/     contratos.ts, mock/ (index, baseLocal, demonstracao), index.ts (ponto único de troca de provedor)
├── storage/      bancoLocal (IndexedDB versionado), repositorioLocal, filaSincronizacao, preferenciasLocais, sessaoLocal
├── config/       ambiente, modulos, rotas (catálogo), suporte (canais)
├── types/        entidades e contratos
├── utils/        formatacao (pt-BR, Recife, centavos), assinante, validacao, classes
├── mocks/        dados.ts (fonte única de dados fictícios)
├── styles/       tokens.css, global.css
├── assets/       logotipo em WebP
└── tests/        setup, auxiliares, acessibilidade
tests-visuais/    Playwright (responsividade, contraste no navegador, offline)
```

- Ordem de provedores: LimiteErro > Preferências > Conexão > Sessão > Avisos > Roteador.
- Autorização: `services/permissoes.ts` decide; menus e guardas só consultam. Ordem: ação inexistente, Master, administrador ativo, módulo não delegável, negação individual, concessão individual, funções ativas.
- Proteção demonstrativa: esconder ou bloquear na interface não é segurança (RN-08.6). A Fase 2 valida no servidor.
- Ferramentas internas só existem no pacote de desenvolvimento (DT-028).
