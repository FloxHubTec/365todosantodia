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
| 08 | Perfil, identificação, assinatura e checkout | A60 a A78, A81 | Planejado |
| 09 | Dashboard administrativo e CRM | B01 a B12, B47 a B50 | Planejado |
| 10 | Gestão de conteúdos e calendário editorial | B13 a B28 | Planejado |
| 11 | Distribuição inteligente, automações e relacionamento | B29 a B36, C22 | Planejado |
| 12 | Central financeira e transações | B37 a B39, B46, C18, C19, C21 | Planejado |
| 13 | Split, beneficiários, contas e saques | B40 a B45, C12, C14 a C17, C20 | Planejado |
| 14 | ADM Master, administradores, permissões, logs e auditoria | C01 a C11, C13, C23 a C32 | Planejado |
| 15 | PWA, instalação e offline | A11 e A64 (complemento), A79 | Planejado |
| 16 | Auditoria, testes e homologação completa | revisão de todas | Planejado |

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

## Fase 2: backend e integrações

Ordem sugerida [P], a detalhar após a Fase 1: banco e RLS, autenticação, autorização efetiva e auditoria da sessão de suporte, conteúdos e storage, distribuição no servidor, pagamentos e split, automações e mensageria, sincronização offline, logs, infraestrutura e produção. Ver [INTEGRACOES_FUTURAS.md](INTEGRACOES_FUTURAS.md).
