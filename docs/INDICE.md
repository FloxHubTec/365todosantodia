# Índice central da documentação

Consultar este índice antes de abrir qualquer documento. Cada assunto tem **uma fonte oficial**; os demais documentos só fazem referência por ID.

## Fontes oficiais

| Assunto | Fonte oficial | Seções e IDs |
|---|---|---|
| Regras operacionais para agentes | [../CLAUDE.md](../CLAUDE.md) | |
| Situação atual e retomada | [STATUS_DO_PROJETO.md](STATUS_DO_PROJETO.md) | 1 Situação, 5 Estruturas reutilizáveis, 6 Protocolo de retomada |
| Camadas, pastas, offline técnico, datas e moeda | [ARQUITETURA.md](ARQUITETURA.md) | 1 a 8 |
| Requisitos funcionais e não funcionais, fora do escopo | [REQUISITOS.md](REQUISITOS.md) | RF-001 a RF-409, RNF-001 a RNF-060 |
| Regras de negócio | [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) | RN-01 Identificação, RN-02 Assinatura, RN-03 Conteúdos, RN-04 Distribuição, RN-05 Diário, RN-06 Indicadores, RN-07 Automações, RN-08 Governança, RN-09 Logs, RN-10 Financeiro, RN-11 Split, RN-12 Transparência, RN-13 Offline |
| Telas, rotas e prompt de construção | [MAPA_DE_TELAS.md](MAPA_DE_TELAS.md) | A01 a A81, B01 a B50, C01 a C30 |
| Perfis, módulos, ações, escopos, bloqueios | [PERMISSOES.md](PERMISSOES.md) | 1 a 5 |
| Identidade visual, acessibilidade de projeto, nomenclatura, UX writing | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | 1 a 5 |
| Entidades e campos | [MODELO_DE_DADOS.md](MODELO_DE_DADOS.md) | por domínio |
| Controles de segurança e LGPD | [SEGURANCA_E_PRIVACIDADE.md](SEGURANCA_E_PRIVACIDADE.md) | 1 a 3 |
| Integrações da Fase 2 e contrato de pagamento | [INTEGRACOES_FUTURAS.md](INTEGRACOES_FUTURAS.md) | |
| Decisões técnicas e dependências | [DECISOES_TECNICAS.md](DECISOES_TECNICAS.md) | DT-001 em diante |
| Estratégia de testes, casos e homologação | [TESTES.md](TESTES.md) | 1 a 4 |
| Pendências | [PENDENCIAS.md](PENDENCIAS.md) | PD-001 em diante |
| Roadmap dos 16 prompts | [ROADMAP.md](ROADMAP.md) | |
| Histórico de alterações | [CHANGELOG.md](CHANGELOG.md) | |
| Eficiência de tokens e contexto | [TOKEN_EFFICIENCY.md](TOKEN_EFFICIENCY.md) | 1 a 10 |
| Referências visuais | [../referencias/README.md](../referencias/README.md) | |

## Onde procurar, por tarefa

| Tarefa | Ler |
|---|---|
| Construir telas do assinante | MAPA_DE_TELAS (seção do módulo), REQUISITOS seção 1, DESIGN_SYSTEM, regras RN citadas |
| Construir telas administrativas | MAPA_DE_TELAS ambiente 02 ou 03, PERMISSOES, RN-06 |
| Qualquer coisa financeira | RN-10, RN-11, RN-12, MODELO_DE_DADOS seção Financeiro |
| Distribuição de conteúdo | RN-03, RN-04, MODELO_DE_DADOS seção Uso do assinante |
| Textos visíveis | DESIGN_SYSTEM seções 4 e 5 |
| Offline e PWA | ARQUITETURA seção 5, RF-200 a RF-207, RN-13 |

## Redundâncias tratadas

- Regras de governança e logs: oficiais em REGRAS_DE_NEGOCIO (RN-08, RN-09); PERMISSOES traz apenas o modelo técnico e referencia.
- Requisitos de acessibilidade: oficiais em REQUISITOS (RNF); DESIGN_SYSTEM traz apenas a aplicação no projeto visual.
- Privacidade do diário: oficial em RN-05; SEGURANCA_E_PRIVACIDADE traz só os controles técnicos.
- Roadmap: oficial em ROADMAP; STATUS e CLAUDE apenas apontam para ele.
- UX writing aparece resumido no CLAUDE.md por exigência do prompt; a versão completa é a do DESIGN_SYSTEM.
