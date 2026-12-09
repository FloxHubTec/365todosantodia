# Requisitos

Legenda da coluna **Fase**:
- **F1**: demonstrado no frontend com dados fictícios.
- **F2**: funcionamento real depende do backend e integrações.
- **F1/F2**: interface na Fase 1, efetivação na Fase 2.

Legenda da coluna **Origem**: **C** confirmado pela responsável (PROMPT 01). **D** diretriz permanente da responsável (06/12/2026, gestão integral, visão global e suporte do ADM Master). **P** proposta técnica a validar.

Situação de cada requisito ao fim da Fase 1 (implementado e testado, parcial, dependente da segunda fase), com evidência: [HOMOLOGACAO_FASE_1.md](HOMOLOGACAO_FASE_1.md).

## 1. Requisitos funcionais do Aplicativo do Assinante

### 1.1 Acesso e apresentação inicial

| ID | Requisito | Fase | Origem |
|---|---|---|---|
| RF-001 | Tela de abertura com identidade 365 | F1 | C |
| RF-002 | Login | F1/F2 | C |
| RF-003 | Cadastro com nome, telefone e e-mail | F1/F2 | C |
| RF-004 | Envio de fotografia do próprio assinante | F1/F2 | C |
| RF-005 | Recuperação de senha e recuperação de acesso | F1/F2 | C |
| RF-006 | Sessão persistente | F1/F2 | C |
| RF-007 | Apresentação inicial do aplicativo | F1 | C |
| RF-008 | Tutorial interativo no primeiro acesso, com opção de rever depois | F1 | C |
| RF-009 | Orientações de instalação específicas para Android e iOS | F1 | C |
| RF-010 | Aceite de termos de uso e política de privacidade, com registro de versão aceita | F1/F2 | C |
| RF-011 | Ajuda com o aplicativo (suporte técnico), separada de "Preciso de uma pausa" | F1 | C |
| RF-012 | Instruções narradas no tutorial, quando houver áudio disponível | F1 | C |
| RF-013 | Login único para assinante, administrador 365 e ADM Master; destino padrão Hoje para todos (PERMISSOES seção 7) | F1/F2 | D |
| RF-014 | Administrador 365 e ADM Master usam o aplicativo com a própria conta, com registros pessoais próprios e acesso institucional sem assinatura comercial (RN-02.10) | F1/F2 | D |
| RF-015 | Seção "Área administrativa" no Perfil, só para contas com painel, com atalhos para os painéis autorizados | F1 | D |
| RF-016 | Nos painéis, "Voltar ao aplicativo" permanente e atalho para o outro painel autorizado, sem novo login | F1 | D |

### 1.2 Hoje

| ID | Requisito | Fase | Origem |
|---|---|---|---|
| RF-020 | Exibir identidade visual, data atual e saudação com o nome do assinante | F1 | C |
| RF-021 | Mensagem de acolhimento do dia | F1 | C |
| RF-022 | Central de notificações | F1/F2 | C |
| RF-023 | Pausa diária | F1 | C |
| RF-024 | Áudio de reflexão do Padre Alex com título, duração e botão "Ouvir áudio de hoje" | F1 | C |
| RF-025 | Player com acompanhamento da reprodução (posição, pausar, retomar, avançar e voltar) | F1 | C |
| RF-026 | Registro de humor do dia | F1 | C |
| RF-027 | Acesso rápido a seis módulos: Minha Espiritualidade, Minha Mente, Meu Diário, Meu Planner, Preciso de uma Pausa, Escola da Vida. Cada um com ícone, título e descrição | F1 | C |
| RF-028 | O áudio do dia é definido pelo Motor de Distribuição 365 | F1/F2 | C |

### 1.3 Minha Espiritualidade

| ID | Requisito | Fase | Origem |
|---|---|---|---|
| RF-040 | Evangelho do dia | F1 | C |
| RF-041 | Leituras e reflexões | F1 | C |
| RF-042 | Oração da manhã e oração da noite | F1 | C |
| RF-043 | Exame de consciência | F1 | C |
| RF-044 | Retiros digitais, incluindo Retiro Quaresmal | F1 | C |
| RF-045 | Conteúdos em áudio, texto e exercícios de reflexão | F1 | C |
| RF-046 | Histórico de práticas, favoritos e downloads autorizados | F1/F2 | C |
| RF-047 | Conteúdos cadastráveis pela administração | F1/F2 | C |

### 1.4 Minha Mente

| ID | Requisito | Fase | Origem |
|---|---|---|---|
| RF-060 | Conteúdos sobre saúde emocional, autoestima, identidade, relacionamentos, ansiedade, limites saudáveis, culpa, perdão, solidão, cansaço emocional, recomeços e autoconhecimento | F1 | C |
| RF-061 | Exercícios de reflexão | F1 | C |
| RF-062 | Treinamentos, incluindo Fortemente | F1 | C |
| RF-063 | Categorias e subcategorias dinâmicas | F1/F2 | C |
| RF-064 | Aviso de que os conteúdos são educativos e não substituem acompanhamento profissional | F1 | C |

### 1.5 Meu Diário (Diário da Vida Real)

| ID | Requisito | Fase | Origem |
|---|---|---|---|
| RF-080 | Pergunta diária de reflexão | F1 | C |
| RF-081 | Escrita livre, pensamentos, sentimentos, anotações e reflexões | F1 | C |
| RF-082 | Histórico por data e calendário emocional | F1 | C |
| RF-083 | Editar e excluir os próprios registros | F1 | C |
| RF-084 | Exportar os próprios registros | F1 | C |
| RF-085 | Escrita offline com armazenamento local | F1 | C |
| RF-086 | Sincronização entre dispositivos | F2 | C |
| RF-087 | Registros privados, invisíveis para qualquer administrador | F1/F2 | C |

### 1.6 Meu Planner (Planner 365)

| ID | Requisito | Fase | Origem |
|---|---|---|---|
| RF-100 | Planejamento diário, semanal e mensal com calendário | F1 | C |
| RF-101 | Tarefas, checklist e prioridades | F1 | C |
| RF-102 | Metas pessoais e acompanhamento | F1 | C |
| RF-103 | Hábitos | F1 | C |
| RF-104 | Registro de gratidão | F1 | C |
| RF-105 | Lembretes (notificação local quando suportada) | F1/F2 | C |
| RF-106 | Histórico de atividades | F1 | C |
| RF-107 | Linguagem acolhedora, sem cobrança excessiva | F1 | C |

### 1.7 Preciso de uma Pausa

| ID | Requisito | Fase | Origem |
|---|---|---|---|
| RF-120 | Seleção de categoria: Relacionamentos, Solidão, Fé, Ansiedade, Cansaço, Recomeços | F1 | C |
| RF-121 | Sugestões de áudios por categoria | F1 | C |
| RF-122 | Categorias cadastráveis pela administração | F1/F2 | C |
| RF-123 | Player, favoritos e downloads autorizados | F1 | C |
| RF-124 | Identificação clara como conteúdo de acolhimento, não atendimento psicológico | F1 | C |

### 1.8 Escola da Vida

| ID | Requisito | Fase | Origem |
|---|---|---|---|
| RF-140 | Aulas gravadas, séries, treinamentos, módulos e categorias temáticas | F1 | C |
| RF-141 | Vídeos, áudios, e-books, PDFs, exercícios e materiais complementares | F1 | C |
| RF-142 | Progresso individual, marcação de concluído e continuar de onde parou | F1 | C |
| RF-143 | Favoritos e downloads autorizados | F1 | C |

### 1.9 Explorar e Travessias

| ID | Requisito | Fase | Origem |
|---|---|---|---|
| RF-160 | Busca por título, categoria, assunto e palavra-chave | F1 | C |
| RF-161 | Travessias (jornadas temáticas), séries e aulas | F1 | C |
| RF-162 | Bibliotecas de áudios, vídeos gravados, leituras e reflexões, e-books e materiais | F1 | C |
| RF-163 | Ferramentas práticas, exercícios, checklists e guias | F1 | C |
| RF-164 | Conteúdos em destaque e recomendados | F1 | C |
| RF-165 | Catálogo sem categorias fixas no código | F1 | C |
| RF-166 | Travessia com título, descrição, capa, autor, categoria, duração configurável, etapas em sequência diária, mídias, exercícios, materiais, progresso, histórico, critérios de liberação e elegibilidade por plano | F1 | C |
| RF-167 | Quantidade de dias de cada travessia definida por dados, nunca no código | F1 | C |

### 1.10 Perfil, identificação e assinatura

| ID | Requisito | Fase | Origem |
|---|---|---|---|
| RF-180 | Perfil com foto do assinante, nome, número exclusivo, data de ingresso, plano, situação e vencimento | F1 | C |
| RF-181 | Minha Jornada 365, progresso pessoal e histórico de participação | F1 | C |
| RF-182 | Meus favoritos e meus downloads | F1 | C |
| RF-183 | Preferências de notificação, ajustes de visualização, configurações e privacidade | F1 | C |
| RF-184 | Sair | F1 | C |
| RF-185 | Foto do Padre Alex usada apenas como identificação de autor | F1 | C |
| RF-186 | UUID interno e número público 365-XXXXXXXX | F1/F2 | C |
| RF-190 | Consultar plano, benefícios e vigência | F1 | C |
| RF-191 | Contratar, alterar, renovar, reativar e cancelar | F1/F2 | C |
| RF-192 | Pagamento por PIX e cartão de crédito em checkout integrado | F1/F2 | C |
| RF-193 | Histórico de pagamentos e comprovantes | F1/F2 | C |
| RF-194 | Recorrência quando aplicável | F2 | C |
| RF-195 | Estados de pagamento: pendente, confirmado, recusado, expirado | F1/F2 | C |
| RF-196 | Planos, preços e benefícios configuráveis | F1/F2 | C |

### 1.11 Offline e PWA

| ID | Requisito | Fase | Origem |
|---|---|---|---|
| RF-200 | Instalação na tela inicial com ícone oficial em Android e iOS | F1 | C |
| RF-201 | Abrir sem conexão após instalação e preparação | F1 | C |
| RF-202 | Downloads autorizados de áudios, vídeos (quando suportado) e materiais | F1 | C |
| RF-203 | Diário, planner e registro de atividades funcionando offline | F1 | C |
| RF-204 | Indicador de conexão | F1 | C |
| RF-205 | Controle de armazenamento e remoção de downloads | F1 | C |
| RF-206 | Sincronização e resolução de conflitos | F2 | C |
| RF-207 | Política de expiração de acesso offline | F2 | Pendente |

## 2. Requisitos funcionais da Administração 365

| ID | Requisito | Fase | Origem |
|---|---|---|---|
| RF-300 | Dashboard com indicadores clicáveis e detalhamento correspondente | F1 | C |
| RF-301 | Lista e ficha individual de assinantes (CRM) | F1 | C |
| RF-302 | Planos e assinaturas | F1 | C |
| RF-303 | Gestão de acessos (liberação manual, cortesia, bloqueio) | F1/F2 | C |
| RF-304 | Gestão de áudios diários | F1 | C |
| RF-305 | Gestão de conteúdos de Minha Espiritualidade, Minha Mente e Escola da Vida | F1 | C |
| RF-306 | Séries e aulas, Travessias, Jornadas e retiros | F1 | C |
| RF-307 | Bibliotecas de áudios, vídeos, leituras e reflexões, e-books e materiais, ferramentas práticas | F1 | C |
| RF-308 | Categorias e subcategorias | F1 | C |
| RF-309 | Perguntas do diário | F1 | C |
| RF-310 | Modelos e exercícios do planner | F1 | C |
| RF-311 | Calendário editorial | F1 | C |
| RF-312 | Central inteligente de conteúdos (cobertura, reutilização, necessidade de produção, prévia e histórico de distribuição, sugestões) | F1/F2 | C |
| RF-313 | Automações configuráveis | F1/F2 | C |
| RF-314 | Notificações no aplicativo | F1/F2 | C |
| RF-315 | Marketing e relacionamento | F1/F2 | C |
| RF-316 | Central financeira: vendas, distribuição, carteira própria, extrato, recebimentos futuros, saques próprios | F1/F2 | C |
| RF-317 | Relatórios com exportação quando autorizada | F1/F2 | C |
| RF-318 | Suporte (chamados de "Ajuda com o aplicativo") | F1/F2 | C |
| RF-319 | Módulos visíveis conforme permissões concedidas pela FloxHub | F1/F2 | C |
| RF-320 | Listas de detalhamento com filtros, busca, paginação e exportação autorizada | F1 | C |
| RF-321 | Gestão integral: toda área do aplicativo que depende de alimentação editorial tem módulo administrativo correspondente para cadastrar, editar, organizar, programar, publicar, despublicar e arquivar, sem alterar o código-fonte. Correspondência em MAPA_DE_TELAS, seção "Correspondência editorial" | F1/F2 | D |
| RF-322 | Central de Gestão Editorial: conteúdos cadastrados, publicados, programados, incompletos, ausentes e necessidades futuras de produção, por tela do assinante (complementa RF-311 e RF-312) | F1/F2 | D |

## 3. Requisitos funcionais do ADM Master FloxHub

| ID | Requisito | Fase | Origem |
|---|---|---|---|
| RF-400 | Acesso integral a todos os módulos administrativos | F1/F2 | C |
| RF-401 | Criar, editar, suspender administradores | F1/F2 | C |
| RF-402 | Funções dinâmicas e permissões granulares (módulo, ação, escopo de dados, permissões especiais individuais) | F1/F2 | C |
| RF-403 | Definir módulos acessíveis | F1/F2 | C |
| RF-404 | Configurar integrações (gateway, WhatsApp, e-mail) | F1/F2 | C |
| RF-405 | Configurar beneficiários e regras de split versionadas | F1/F2 | C |
| RF-406 | Visão financeira consolidada, conciliação, ocorrências (reembolso, estorno, chargeback) | F1/F2 | C |
| RF-407 | Central de Logs e Auditoria com filtros, detalhe, linha do tempo e exportação Excel, CSV e PDF | F1/F2 | C |
| RF-408 | Configuração do Motor de Distribuição (modo híbrido configurável) | F1/F2 | C |
| RF-409 | Infraestrutura, backups e solicitações de titulares (LGPD) | F2 | C |
| RF-410 | Visão global: acesso a todos os ambientes, módulos, configurações e ferramentas administrativas, respeitando a privacidade (PERMISSOES seções 4 e 6) | F1/F2 | D |
| RF-411 | Visualizar como assinante e como administrador 365, reutilizando as interfaces reais do aplicativo (sem versões paralelas), em sessão de suporte somente leitura | F1/F2 | D |
| RF-412 | Simular permissões de uma função ou de um administrador antes de aplicar | F1/F2 | D |
| RF-413 | Pré-visualizar conteúdos como o assinante verá, inclusive programados | F1/F2 | D |
| RF-414 | Consultar a experiência de um usuário específico: situação da assinatura, conteúdos disponibilizados, falhas de acesso, erros de reprodução | F1/F2 | D |
| RF-415 | Consultar informações técnicas disponíveis: dispositivo, conexão, downloads e sincronização | F1/F2 | D |
| RF-416 | Ferramentas de correção: abrir a funcionalidade administrativa autorizada correspondente ao problema diagnosticado (a correção nunca é feita pela sessão de visualização) | F1/F2 | D |

## 4. Requisitos não funcionais

| ID | Requisito | Categoria |
|---|---|---|
| RNF-001 | Conformidade com WCAG 2.2 nível AA | Acessibilidade |
| RNF-002 | Áreas de toque de no mínimo 48 × 48 px CSS no app do assinante | Acessibilidade |
| RNF-003 | Ajuste de tamanho de texto no app e respeito à configuração do sistema (rem, sem tamanhos fixos em px para texto) | Acessibilidade |
| RNF-004 | Compatível com leitores de tela (TalkBack, VoiceOver) e navegação por teclado | Acessibilidade |
| RNF-005 | Respeitar `prefers-reduced-motion` | Acessibilidade |
| RNF-006 | Nenhuma reprodução automática de áudio | Acessibilidade |
| RNF-007 | Nenhuma ação dependente apenas de gesto complexo | Acessibilidade |
| RNF-010 | App do assinante mobile-first; administração desktop-first; todos responsivos | Usabilidade |
| RNF-011 | No máximo 3 toques da tela Hoje até qualquer conteúdo principal | Usabilidade |
| RNF-012 | Todo módulo com estados de carregamento, vazio, erro e retorno | Usabilidade |
| RNF-013 | Textos conforme diretriz de UX writing ([DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)) | Usabilidade |
| RNF-020 | Carregamento inicial do app do assinante com LCP abaixo de 2,5 s em 4G (meta) | Desempenho |
| RNF-021 | Código administrativo carregado sob demanda, fora do pacote do assinante | Desempenho |
| RNF-022 | Funciona em navegadores móveis atuais: Chrome Android, Safari iOS 16.4 ou superior, Samsung Internet (meta, validar no PROMPT 15) | Compatibilidade |
| RNF-030 | Nenhum segredo no frontend | Segurança |
| RNF-031 | Autorização efetiva no backend e banco (Fase 2) | Segurança |
| RNF-032 | Adequação à LGPD, minimização de dados | Privacidade |
| RNF-033 | Logs imutáveis e sem dados sensíveis proibidos | Segurança |
| RNF-040 | Valores monetários em centavos inteiros | Integridade |
| RNF-041 | Regras financeiras versionadas e com vigência | Integridade |
| RNF-042 | Datas em UTC, exibição em America/Recife | Integridade |
| RNF-050 | TypeScript estrito, camadas separadas, dados simulados centralizados | Manutenção |
| RNF-051 | Toda dependência documentada com finalidade | Manutenção |
| RNF-060 | Dados demonstrativos identificados como tal em homologação | Transparência |

## 5. Fora do escopo

| Item | Situação |
|---|---|
| Streaming e transmissão ao vivo | Fora do escopo das duas fases até nova decisão |
| Atendimento psicológico individual, emergencial ou imediato | Fora do escopo. Não deve ser sugerido |
| Custódia própria de recursos financeiros | Fora do escopo. Movimentação feita pelo provedor de pagamento |
| Aplicativos nativos em lojas | Não previsto. Distribuição como PWA |
| Comunidade, chat ou comentários entre assinantes | Não previsto |
