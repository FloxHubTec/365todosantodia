# Roadmap

Cada prompt só começa com autorização expressa da responsável. Situação atual em [STATUS_DO_PROJETO.md](STATUS_DO_PROJETO.md).

## Fase 1: frontend

| Prompt | Escopo | Telas (ver MAPA_DE_TELAS) | Situação |
|---|---|---|---|
| 01 | Diretrizes permanentes, arquitetura e documentação (inclui 01-A, eficiência de tokens) | nenhuma | Concluído |
| 02 | Design System Premium e acessibilidade | nenhuma (especificação de tokens e componentes) | Concluído, aguardando validação |
| 03 | Fundação e estrutura do frontend | A80 e estrutura de rotas | Concluído, aguardando validação |
| 04 | Login, cadastro, tutorial e navegação | A01 a A15 | Concluído, aguardando validação |
| 05 | Hoje, espiritualidade e saúde emocional | A16 a A30, A48, A49 (A31 e A32 no PROMPT 06) | Concluído, aguardando validação |
| 06 | Explorar, Escola da Vida, Travessias e bibliotecas | A31, A50 a A59, etapa do retiro, temas | Concluído, aguardando validação |
| 07 | Diário da Vida Real e Planner 365 | A33 a A47, Minhas reflexões, modelos | Concluído, aguardando validação |
| 08 | Perfil, identificação, assinatura e checkout | A60 a A78, A81 (com A61F, A62P, A62H, A65R, A73R) | Concluído em 07/12/2026, aguardando validação |
| 09 | Dashboard administrativo e CRM | B04 a B06, B08 a B12, B36S, B46 a B51 (com B04E, B10N, B11V, B11R, B11C, B12D, B46D, B47S, B47H), A82 a A84 e parte de C31. B01 e B02 substituídas pelo login e pela recuperação de senha únicos (A03, A07); B03 e B07 pendentes (PD-131, PD-130) | Concluído em 07/12/2026, aguardando validação |
| 10 | Gestão de conteúdos e calendário editorial | B13 a B28 (com B13H, B14A, B14L, B14N, B15N, B15P, B16D, B16E, B16M, B17P, B18X, B20N, B25A, B26N, B26E, B27N, B27E, B27I; B22 e B24 unificadas em B20) | Concluído em 07/12/2026, aguardando validação |
| 11 | Distribuição inteligente, automações e relacionamento | B29 a B36 (com B33N, B33M, B33MN, B33ME, B34F), C22 e sugestões pessoais em A54 | Concluído em 08/12/2026, aguardando validação |
| 12 | Central financeira e transações | B37 a B39 (com B39T, B39P, B39C, B39R, B39A, B39E, B39O, B39K, B39F, B39U), B46 financeiros, C18, C19, C21 | Concluído em 08/12/2026, aguardando validação |
| 13 | Split, beneficiários, contas e saques | B40 a B45 (com B40V, B40S, B40C, B44D), C12, C14 a C17, C20 e painel FloxHub em C18 | Concluído em 08/12/2026, aguardando validação |
| 14 | ADM Master, administradores, permissões, logs e auditoria | C02 a C11, C13, C23 a C32, com C06M, C06S, C07N e C10S (C01 substituída pelo login único) | Concluído em 08/12/2026, aguardando validação |
| 15 | PWA, instalação e offline | A11 e A64 (complemento), A79 | Concluído em 08/12/2026, aguardando validação |
| 16 | Auditoria, testes e homologação completa | revisão de todas | Concluído em 08/12/2026; homologação humana pendente |

## Diretriz de gestão integral, visão global e suporte (06/12/2026)

Incorporada sem alterar a divisão dos 16 prompts. Requisitos RF-321, RF-322 e RF-410 a RF-416; regras em PERMISSOES seção 6.

| Prompt | O que incorpora |
|---|---|
| 09 | Gestão de planos e de tópicos e canais de "Ajuda com o aplicativo" pelo módulo `suporte`; base de usuários que o diagnóstico consulta |
| 10 | Ciclo completo de cada conteúdo (cadastrar, editar, organizar, programar, publicar, despublicar, arquivar) para todas as linhas da correspondência editorial (MAPA_DE_TELAS); textos e narrações do tutorial; Central de Gestão Editorial com cadastrados, publicados, programados, incompletos e ausentes |
| 11 | Necessidades futuras de produção na Central de Gestão Editorial; pré-visualização da distribuição |
| 14 | Visualizar como assinante e como administrador 365, simular permissões, pré-visualizar conteúdos, consultar a experiência de um usuário, diagnosticar falhas de acesso e erros de reprodução, verificar conteúdos disponibilizados e situação da assinatura, informações técnicas, logs e auditoria, atalhos de correção (C31, C32) |
| 15 | Coleta local das informações técnicas usadas no diagnóstico (dispositivo, conexão, downloads, sincronização), sem conteúdo íntimo |
| 16 | Testes da sessão de suporte: somente leitura, bloqueio de dados íntimos e financeiros, registro na auditoria, correspondência editorial completa |

## Diretrizes de acesso unificado e de gestão integral dos conteúdos (07/12/2026)

Textos integrais em [prompts/](prompts/INDICE_EXECUCAO.md). Execução contínua de 08 a 16 autorizada, com push final no GitHub depois do 16 (AUTORIZACAO_COMPLEMENTAR).

| Prompt | O que incorpora |
|---|---|
| 03 e 04 | Já corrigidos em 07/12/2026: login único, destino Hoje, ambientes não exclusivos, acesso institucional (PERMISSOES seção 7, RN-02.10) |
| 08 | Perfil das contas administrativas e seção Área administrativa; Minha Jornada 365 e assinatura sem confundir acesso institucional com contrato |
| 09 | "Voltar ao aplicativo" e atalhos entre painéis; CRM e indicadores separando usuários, assinantes pagantes, administradores e acesso institucional (RN-06.6) |
| 10 | Central de Gestão de Conteúdos única e compartilhada entre Administração 365 e ADM Master, com permissões por módulo e ação, alimentação por área do app, cadastro com seleção de arquivos local, pré-visualização nas telas reais |
| 12 e 13 | Nenhuma receita, venda, renovação, remuneração ou distribuição para contas administrativas |
| 14 | Autoridade editorial integral do Master; visualizar como outro usuário separado do uso normal do app; permissões editoriais concedidas pelo Master |
| 15 | Sessão única preservada entre ambientes, depois de recarregar e sem internet |
| 16 | Testes das seções 12 (acesso) e 9 (gestão) das diretrizes; otimização estrutural; relatórios finais; commit e push |

## Fase 2: backend e integrações

Ordem sugerida [P], a detalhar após a Fase 1: banco e RLS, autenticação, autorização efetiva e auditoria da sessão de suporte, conteúdos e storage, distribuição no servidor, pagamentos e split, automações e mensageria, sincronização offline, logs, infraestrutura e produção. Ver [INTEGRACOES_FUTURAS.md](INTEGRACOES_FUTURAS.md).
