# Relatório de otimização da Fase 1

Data: 08/12/2026. Autorização complementar, seção 16. Só números medidos neste projeto; nenhum percentual de ganho é estimado sem medição.

## 1. Desempenho medido

Tamanhos do arquivo principal (`index-*.js`) informados pelo `vite build`, minificado e comprimido (gzip):

| Momento | Principal | Comprimido |
|---|---|---|
| PROMPT 08 (primeira marca acima de 500 kB, PD-129) | 523,69 kB | 159,93 kB |
| PROMPT 13 | 694,05 kB | 204,52 kB |
| PROMPT 14 | 732,52 kB | 214,38 kB |
| PROMPT 15, antes da otimização | 736,04 kB | 215,48 kB |
| Repositórios financeiro, do split e do relacionamento sob demanda; regras do split só no pagamento | 677,45 kB | 199,23 kB |
| Layout dos painéis sob demanda; simulador de permissões separado do `pode` | 633,46 kB | 191,49 kB |
| Versão 0.16.0, entregue | 633,31 kB | 191,43 kB |

Composição do arquivo principal antes da minificação, medida com um plugin de análise rodado à parte (sem dependência nova), em kB:

| Origem | Antes | Depois |
|---|---|---|
| Total do arquivo principal | 1.373 | 1.232 |
| `react-dom` | 524 | 524 |
| `react-router` | 213 | 213 |
| `src/mocks` (dados fictícios) | 121 | 100 |
| `src/utils` (regras) | 106 | 56 |
| `src/adapters` | 94 | 87 |
| `src/config` | 55 | 11 |

O que saiu do pacote de quem só usa o aplicativo: adaptadores e sementes do financeiro, do split e do relacionamento; as regras de cálculo financeiro e do split; o layout dos painéis e o catálogo de rotas usado só por ele e pelo simulador. Tudo continua disponível sob demanda, na primeira vez que uma tela administrativa ou um pagamento pede (DT-114).

O aviso do Vite de arquivo acima de 500 kB continua: React DOM e React Router somam a maior parte e são necessários na abertura. A medição de LCP em 4G num celular real não foi feita (RNF-020, PD-172).

## 2. Testes e tempo de execução (PD-152)

| Suíte | Resultado | Tempo |
|---|---|---|
| Vitest (46 arquivos) | 915 de 915 | 62,40 s |
| Playwright no desenvolvimento | 1.211 de 1.211 | 9,3 min |
| Playwright no build de produção (`tests-pwa`) | 8 de 8 | cerca de 30 s, mais o build |

Testes de tela que renderizam o aplicativo inteiro no jsdom passavam do limite padrão de 5 s quando outra suíte rodava ao mesmo tempo, sem falha real (isolados, levam de 1 a 2 s). O limite por teste passou a 15 s em `vite.config.ts`. Nenhuma verificação foi alterada.

## 3. Código e arquitetura

| Item | O que foi feito |
|---|---|
| Código duplicado identificado | A regra de permissão existia no `pode` e seria repetida no simulador: virou uma só (`resolverPermissao`, DT-101). O destino de cada conteúdo (ouvir, ler, assistir) estava só em Meus downloads e passou a `features/conteudos/destino.ts`, usado também pela tela Sem internet |
| Componentes consolidados | Telas novas reaproveitam `Tabela`, `CartaoMetrica`, `Dialogo`, `Campo`, `Seletor`, `CaixaSelecao`, `Paginacao`, `Alerta` e `SeloStatus`; nenhum componente de interface novo no design system |
| Serviços reutilizados | `exigir` e `registrarOperacao` (gestão) em todas as ações administrativas; `obterPainel`, `obterPainelSplit`, `listarAutomacoes` e `listarChamadosAdmin` no painel executivo; a prévia editorial serviu de base à sessão de suporte |
| Regras centralizadas | Permissões (`utils/permissoes.ts`), simulador (`utils/simuladorPermissoes.ts`), split (`utils/split.ts`), finanças (`utils/financeiro.ts`), auditoria (`utils/auditoria.ts`), download automático (`utils/downloadAutomatico.ts`), conflitos de sincronização (`utils/sincronizacao.ts`) |
| Arquivos reorganizados | `services/registroAuditoria.ts` e `services/avisoEquipe.ts` separados para não puxar serviços pesados ao abrir o aplicativo; `adapters/mock/sobDemanda.ts` para repositórios carregados na primeira chamada |
| Dependências removidas | Nenhuma |
| Dependências instaladas | Nenhuma nos PROMPTS 08 a 16. As da Fase 1 estão em DECISOES_TECNICAS, seção "Dependências instaladas no PROMPT 03". O service worker é escrito à mão (sem Workbox) e os ícones foram gerados com o Python do sistema |
| Melhorias de arquitetura | Repositórios sob demanda pelo mesmo contrato (as telas não mudaram); layout dos painéis em pedaço próprio; sessão de suporte e prévia com restrição na origem dos dados |

## 4. Documentação

- Uma fonte por assunto: PWA_E_OFFLINE (aplicativo instalável e offline), HOMOLOGACAO_FASE_1 (requisitos), INVENTARIO_TELAS_FASE_1 (rotas), INTEGRACOES_FUTURAS (backlog da Fase 2).
- A matriz de homologação e o inventário foram gerados a partir de `REQUISITOS.md` e do catálogo `src/config/rotas.ts`, cruzando os arquivos de teste reais, para não haver números escritos à mão.
- Relatórios de cada prompt apontam para os documentos oficiais em vez de repeti-los.

## 5. Economia de contexto

Estratégias usadas, sem medição de tokens: índice central (INDICE) e STATUS antes de cada etapa; leitura por trechos e buscas direcionadas; edição de trechos em vez de reescrita; documentos gerados a partir das fontes; relatórios curtos que apontam para a documentação oficial. Não há medida confiável de economia para informar.

## 6. Limitações e recomendações

- O arquivo principal ainda passa de 500 kB. Próximos passos com ganho verificável: carregar sob demanda também o adaptador simulado de CRM e suporte (exige separar o registro de último acesso, usado na entrada) e, na Fase 2, trocar as sementes fictícias por consultas ao servidor, o que tira `src/mocks` do pacote.
- Medir LCP e tempo de interação em celulares de entrada antes do lançamento (PD-172).
- Manter as suítes separadas como estão: Vitest, revisão visual no desenvolvimento e teste do aplicativo instalável no build de produção.
