# Índice central da documentação

Consultar este índice antes de abrir qualquer documento. Cada assunto tem **uma fonte oficial**; os demais documentos só fazem referência por ID.

## Fontes oficiais

| Assunto | Fonte oficial | Seções e IDs |
|---|---|---|
| Regras operacionais para agentes | [../CLAUDE.md](../CLAUDE.md) | |
| Situação atual e retomada | [STATUS_DO_PROJETO.md](STATUS_DO_PROJETO.md) | 1 Situação, 5 Estruturas reutilizáveis, 6 Protocolo de retomada |
| Camadas, pastas, offline técnico, datas e moeda | [ARQUITETURA.md](ARQUITETURA.md) | 1 a 8 |
| Requisitos funcionais e não funcionais, fora do escopo | [REQUISITOS.md](REQUISITOS.md) | RF-001 a RF-409, RNF-001 a RNF-060 |
| Encerramento da Fase 1: relatório final, otimização, homologação e inventário de rotas | [RELATORIO_FINAL_FASE_1.md](RELATORIO_FINAL_FASE_1.md), [RELATORIO_OTIMIZACAO_FASE_1.md](RELATORIO_OTIMIZACAO_FASE_1.md), [HOMOLOGACAO_FASE_1.md](HOMOLOGACAO_FASE_1.md), [INVENTARIO_TELAS_FASE_1.md](INVENTARIO_TELAS_FASE_1.md) | todas |
| Aplicativo instalável, offline, cache, downloads e matriz de funcionalidades | [PWA_E_OFFLINE.md](PWA_E_OFFLINE.md) | 1 a 7 |
| Regras de negócio | [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) | RN-01 Identificação, RN-02 Assinatura, RN-03 Conteúdos, RN-04 Distribuição, RN-05 Diário, RN-06 Indicadores, RN-07 Automações, RN-08 Governança, RN-09 Logs, RN-10 Financeiro, RN-11 Split, RN-12 Transparência, RN-13 Offline, RN-14 Gestão de assinantes, RN-15 Gestão editorial, RN-16 Distribuição individualizada e relacionamento, RN-17 Central financeira, RN-18 Split, carteiras e saques, RN-19 ADM Master, governança e auditoria |
| Telas, rotas e prompt de construção | [MAPA_DE_TELAS.md](MAPA_DE_TELAS.md) | A01 a A81, B01 a B50, C01 a C32; correspondência editorial ao final |
| Perfis, módulos, ações, escopos, bloqueios, regra de resolução, sessão de suporte do Master | [PERMISSOES.md](PERMISSOES.md) | 1 a 7 |
| Identidade visual, cores, tipografia, tokens, ambientes, acessibilidade de projeto, player, offline, ícones, imagens, dados e finanças, responsividade, UX writing, telas conceituais | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | 1 Referências, 3 Cores, 4 Tipografia, 5 Espaço, 6 Tokens, 7 Ambientes, 8 Acessibilidade, 9 Estados, 10 Mídia, 11 Offline, 12 Ícones, 13 Imagens, 14 Dados, 15 Responsividade, 17 UX writing, 18 Telas |
| Especificação de componentes | [DESIGN_COMPONENTES.md](DESIGN_COMPONENTES.md) | 1 Arquitetura, 2 Primitivas, 3 Navegação, 4 Assinante, 5 Admin, 6 Ordem |
| Entidades e campos | [MODELO_DE_DADOS.md](MODELO_DE_DADOS.md) | por domínio |
| Formatos, coleções, liberação, acesso, estados editoriais, onde cada conteúdo aparece e gestão correspondente | [MATRIZ_DE_CONTEUDOS.md](MATRIZ_DE_CONTEUDOS.md) | 1 a 9 (conteúdos); 10 Diário e Planner: conteúdo administrável, privado, operacional e técnico |
| Controles de segurança e LGPD | [SEGURANCA_E_PRIVACIDADE.md](SEGURANCA_E_PRIVACIDADE.md) | 1, 1.1, 2, 3 |
| Integrações da Fase 2 e contrato de pagamento | [INTEGRACOES_FUTURAS.md](INTEGRACOES_FUTURAS.md) | |
| Decisões técnicas e dependências | [DECISOES_TECNICAS.md](DECISOES_TECNICAS.md) | DT-001 em diante |
| Estratégia de testes, casos e homologação | [TESTES.md](TESTES.md) | 1 a 4 |
| Pendências | [PENDENCIAS.md](PENDENCIAS.md) | PD-001 em diante |
| Roadmap dos 16 prompts | [ROADMAP.md](ROADMAP.md) | |
| Textos integrais dos PROMPTS 08 a 16, diretrizes complementares, autorizações e controle de execução | [prompts/INDICE_EXECUCAO.md](prompts/INDICE_EXECUCAO.md) | uma linha por etapa |
| Histórico de alterações | [CHANGELOG.md](CHANGELOG.md) | |
| Eficiência de tokens e contexto | [TOKEN_EFFICIENCY.md](TOKEN_EFFICIENCY.md) | 1 a 10 |
| Referências visuais | [../referencias/README.md](../referencias/README.md) | |

## Onde procurar, por tarefa

| Tarefa | Ler |
|---|---|
| Construir telas do assinante | MAPA_DE_TELAS (seção do módulo), REQUISITOS seção 1, DESIGN_SYSTEM, regras RN citadas |
| Construir telas administrativas | MAPA_DE_TELAS ambiente 02 ou 03, PERMISSOES, RN-06 |
| Qualquer coisa financeira | RN-10, RN-11, RN-12, RN-17, RN-18, DT-088 a DT-100, PD-153 a PD-166, PERMISSOES regras dos PROMPTS 12 e 13, MODELO_DE_DADOS seção Financeiro |
| Distribuição de conteúdo | RN-03, RN-04, RN-16.1 a RN-16.7, DT-080, DT-081, MODELO_DE_DADOS seção Uso do assinante |
| ADM Master, permissões, sessão de suporte e auditoria | RN-08, RN-09, RN-19, DT-101 a DT-106, PD-167 a PD-170, PERMISSOES regras do PROMPT 14 e seções 6 e 7, SEGURANCA_E_PRIVACIDADE 1.1 e 1.2, MODELO_DE_DADOS seção Auditoria |
| Automações, modelos, fila, preferências e consentimento | RN-07, RN-16.8 a RN-16.17, DT-082 a DT-085, PERMISSOES regras do PROMPT 11, MODELO_DE_DADOS seção Relacionamento |
| Textos visíveis | DESIGN_SYSTEM seção 17 |
| Criar ou alterar componente | DESIGN_COMPONENTES (linha do componente) e DESIGN_SYSTEM seções 6 e 9 |
| Offline e PWA | ARQUITETURA seção 5, RF-200 a RF-207, RN-13 |
| Gestão de conteúdos, Central Editorial | MAPA_DE_TELAS correspondência editorial, RF-321, RF-322 |
| Suporte, visualizar como, diagnóstico | PERMISSOES seção 6, RF-410 a RF-416, MAPA_DE_TELAS C31 e C32 |
| Entrada do assinante (login, cadastro, tutorial, acesso por assinatura) | DT-033 a DT-040, RN-01, RN-02, MAPA_DE_TELAS A01 a A15 |

## Redundâncias tratadas

- Regras de governança e logs: oficiais em REGRAS_DE_NEGOCIO (RN-08, RN-09); PERMISSOES traz apenas o modelo técnico e referencia.
- Requisitos de acessibilidade: oficiais em REQUISITOS (RNF); DESIGN_SYSTEM traz apenas a aplicação no projeto visual.
- Privacidade do diário: oficial em RN-05; SEGURANCA_E_PRIVACIDADE traz só os controles técnicos.
- Roadmap: oficial em ROADMAP; STATUS e CLAUDE apenas apontam para ele.
- UX writing aparece resumido no CLAUDE.md por exigência do prompt; a versão completa é a do DESIGN_SYSTEM.
- Especificações de componentes ficam só em DESIGN_COMPONENTES; o DESIGN_SYSTEM traz regras gerais e não repete componentes (exceto o player, descrito como padrão de experiência).
