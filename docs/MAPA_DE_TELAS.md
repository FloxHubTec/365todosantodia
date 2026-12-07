# Mapa de telas

Situação: **PROMPT 04 implementado** para A01 a A15 e para a parte de leitura de A65 (Minha assinatura, sem contratação) e a foto de A61 (`/app/perfil/foto`); também `/visualizacao`, versão pública de A75. **Visualizações da fundação (PROMPT 03)** para A16, A33, A54, A60, A75, A80, B04, B05, C02 e C23; as versões completas seguem o prompt indicado em cada linha. Demais telas planejadas.

**Rotas efetivas do PROMPT 04:** A06 (termos e privacidade) é a etapa 3 de `/cadastro`, com os documentos abertos em diálogo, em vez de `/cadastro/termos`; A65 está em `/app/perfil/assinatura` e a foto em `/app/perfil/foto`; Ajuda também existe dentro do app em `/app/ajuda`.

**Rotas (PROMPT 03, DT-024):** no Ambiente 01, as telas autenticadas recebem o prefixo `/app` (por exemplo, `/hoje` passa a `/app/hoje` e `/perfil/visualizacao` passa a `/app/perfil/visualizacao`). As telas públicas de acesso ficam na raiz (`/`, `/entrar`). Os ambientes 02 e 03 mantêm `/admin` e `/master`. O catálogo vivo de rotas está em `src/config/rotas.ts`.

Colunas: **ID**, **Tela**, **Rota proposta**, **Finalidade e funcionalidades**, **Dependências** (entidades, serviços ou telas), **Prompt** em que será construída.

Toda tela listada deve ter, quando aplicável: estado de carregamento, estado vazio, mensagem de erro compreensível e retorno claro.

Totais: **Ambiente 01: 89 telas. Ambiente 02: 61 telas. Ambiente 03: 32 telas. Total: 182.** (C31 e C32 incluídas pela diretriz de 06/12/2026; A61F, A62P, A62H, A65R e A73R desdobradas no PROMPT 08; A82 a A84, B04E, B10N, B11V, B11R, B11C, B12D, B36S, B46D, B47S, B47H e B51 desdobradas no PROMPT 09.)

Implementadas no PROMPT 05 (prefixo `/app`, PD-084): A16 a A30, exceto A19 como tela própria (o humor fica dentro de Hoje), e A48, A49. Variações da mesma tela: categoria de Minha Espiritualidade em `/espiritualidade/categoria/:slug` (mesmo componente de A28; no catálogo interno, A20C) e orientação "Quando procurar ajuda" em `/apoio` (complemento de A48; no catálogo, A48A). `/planner` (A38) e `/escola` (A50) mostram "Este espaço está em preparação" até os PROMPTS 07 e 06. A31 e A32 ficam para o PROMPT 06; o exercício guiado de A32 já funciona dentro de A30.

Implementadas no PROMPT 06: A31 (`/conteudo/:id/ler`), A50 a A59. Rotas reais com prefixo `/app`: série em `/escola/series/:slug` e aula em `/escola/aulas/:etapaId` (identificador da etapa); Travessia em `/travessias/:slug` e etapa em `/travessias/:slug/etapa/:numero`. Variações: etapa de retiro em `/espiritualidade/retiros/:slug/etapa/:numero` (catálogo A25E, mesmo componente de A59), temas em `/explorar/tema/:slug` e `/escola/tema/:slug` (A54T e A50T, mesmo componente de A28). Escola da Vida deixou de mostrar "em preparação". Formatos, coleções e gestão correspondente em [MATRIZ_DE_CONTEUDOS.md](MATRIZ_DE_CONTEUDOS.md).

Implementadas no PROMPT 07: A33 a A47 (prefixo `/app`). Variações: Minhas reflexões em `/diario/reflexoes` (lista, busca e calendário; catálogo A35R), escrever em `/diario/escrever` (A34, também para pergunta, reflexão de etapa, gratidão e modelo), privacidade em `/diario/privacidade` (A33P), favoritos do diário em `/diario/favoritos` (A33F), lista de tarefas em `/planner/tarefas` (A41L) e modelos em `/planner/modelos` (A47M). Nova meta em `/planner/metas/nova`. Meu Planner deixou de mostrar "em preparação". Correspondência administrativa em [MATRIZ_DE_CONTEUDOS.md](MATRIZ_DE_CONTEUDOS.md) seção 10.

Implementadas no PROMPT 09 (Ambiente 02 e parte do 03): B04 a B06, B08 a B12, B36S, B46 a B51 e as variações desdobradas; no app, A82 a A84 (pedidos de ajuda). C31 tem a fila da FloxHub e a prévia "visualizar como" (somente leitura); a sessão de suporte com as telas reais (C32) segue para o PROMPT 14. B07 (cadastro manual) e B03 (minha conta administrativa) ficam pendentes (PENDENCIAS). Indicadores levam o período do dashboard na URL e a lista oferece "Voltar ao dashboard".

---

## Ambiente 01 · Aplicativo do Assinante

Layout `AppLayout`, mobile-first. Navegação inferior fixa com 4 áreas: **Hoje** (`/app/hoje`), **Explorar** (`/app/explorar`), **Diário** (`/app/diario`), **Perfil** (`/app/perfil`). Telas de acesso não exibem a navegação inferior.

### Acesso e apresentação (18)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A01 | Abertura | `/` | Marca 365, redireciona para Hoje (com sessão) ou Apresentação (sem sessão) | Sessão | 04 |
| A02 | Apresentação inicial | `/boas-vindas` | 3 a 4 passos curtos sobre os pilares, botões Entrar e Criar conta | Conteúdo institucional | 04 |
| A03 | Entrar | `/entrar` | Login único dos três perfis (PERMISSOES seção 7), mostrar senha, link para recuperar. Destino: Hoje | Auth (mock) | 04 |
| A04 | Criar conta | `/cadastro` | Nome, telefone, e-mail, senha, com validação clara | Auth, Usuário | 04 |
| A05 | Foto do perfil | `/cadastro/foto` | Enviar ou tirar foto do próprio assinante, opção de pular | Perfil, armazenamento | 04 |
| A06 | Termos e privacidade | `/cadastro/termos` | Aceite com registro da versão aceita | AceiteTermos | 04 |
| A07 | Recuperar senha | `/recuperar-senha` | Informar e-mail, confirmação de envio (simulado) | Auth | 04 |
| A08 | Criar nova senha | `/redefinir-senha` | Nova senha e confirmação | Auth | 04 |
| A09 | Recuperar acesso | `/recuperar-acesso` | Para quem não lembra o e-mail: orientação e contato com a Ajuda | Ajuda | 04 |
| A10 | Tutorial | `/tutorial` | Passo a passo interativo, narração opcional, pular e rever | Preferências | 04 |
| A11 | Instalar no celular | `/instalar` | Instruções separadas para Android e iPhone, detecção do sistema | PWA | 04, 15 |
| A12 | Ajuda com o aplicativo | `/ajuda` | Tópicos de dúvidas, abrir pedido de ajuda | Suporte | 04 |
| A13 | Tópico de ajuda | `/ajuda/:topico` | Explicação passo a passo, "Isso resolveu?" | Suporte | 04 |
| A82 | Pedir ajuda com o aplicativo | `/app/ajuda/pedido` | Categoria, assunto (3 a 120), descrição (10 a 2.000), consentimento para enviar informações básicas do aparelho; separa do "Preciso de uma Pausa"; nada sai por e-mail ou WhatsApp | Chamado | 09 |
| A83 | Meus pedidos de ajuda | `/app/ajuda/pedidos` | Lista dos próprios pedidos com situação em linguagem simples | Chamado | 09 |
| A84 | Pedido de ajuda | `/app/ajuda/pedidos/:id` | Conversa visível à pessoa (sem notas internas), resposta e reabertura quando resolvido ou encerrado | Chamado | 09 |
| A14 | Termos de uso | `/termos` | Leitura do documento vigente | Documentos legais | 04 |
| A15 | Política de privacidade | `/privacidade` | Leitura do documento vigente | Documentos legais | 04 |

### Hoje (4)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A16 | Hoje | `/hoje` | Data, saudação com nome, mensagem de acolhimento, pausa diária, áudio do dia (título, duração, "Ouvir áudio de hoje"), registro de humor, 6 módulos de acesso rápido, acesso às notificações | Motor de distribuição, Conteúdo, Humor | 05 |
| A17 | Avisos (notificações) | `/avisos` | Lista, marcar como lida, abrir destino | Notificação | 05 |
| A18 | Player | `/ouvir/:conteudoId` | Player em tela cheia: progresso, pausar, voltar e avançar 15 s, velocidade, favoritar, baixar se autorizado, autor | Conteúdo, Progresso, Download | 05 |
| A19 | Como você está hoje | dentro de `/hoje` | Registro de humor no próprio Hoje (PROMPT 05), sem painel separado, com emojis permitidos aqui | Humor (privado) | 05 |

### Minha Espiritualidade (7)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A20 | Minha Espiritualidade | `/espiritualidade` | Entrada do módulo: Evangelho, orações, exame, retiros, conteúdos | Conteúdo, Categoria | 05 |
| A21 | Evangelho do dia | `/espiritualidade/evangelho` | Leitura do dia e reflexão, áudio quando houver | Conteúdo | 05 |
| A22 | Oração | `/espiritualidade/oracao/:momento` | Oração da manhã ou da noite, texto e áudio | Conteúdo | 05 |
| A23 | Exame de consciência | `/espiritualidade/exame` | Roteiro guiado em etapas, sem gravar respostas fora do dispositivo | Conteúdo | 05 |
| A24 | Retiros digitais | `/espiritualidade/retiros` | Lista de retiros, incluindo Retiro Quaresmal, com elegibilidade | Jornada | 05 |
| A25 | Retiro | `/espiritualidade/retiros/:slug` | Etapas, progresso, continuar | Jornada, Progresso | 05 |
| A26 | Minhas práticas | `/espiritualidade/historico` | Histórico de práticas realizadas | Progresso | 05 |

### Minha Mente (3)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A27 | Minha Mente | `/mente` | Categorias dinâmicas, aviso de finalidade educativa | Categoria, Conteúdo | 05 |
| A28 | Categoria | `/mente/:slug` | Subcategorias e conteúdos | Categoria, Conteúdo | 05 |
| A29 | Treinamento | `/mente/treinamentos/:slug` | Treinamentos como Fortemente: módulos, progresso | Série, Progresso | 05 |

### Conteúdo comum (3)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A30 | Conteúdo | `/conteudo/:id` | Detalhe de qualquer conteúdo: autor, duração, descrição, ações (ouvir, assistir, ler, favoritar, baixar) | Conteúdo | 05, 06 |
| A31 | Leitura | `/conteudo/:id/ler` | Leitor de texto e PDF com ajuste de fonte | Conteúdo, Download | 06 |
| A32 | Exercício | `/conteudo/:id/exercicio` | Exercício de reflexão guiado, respostas só no dispositivo (privadas) | Conteúdo | 05, 06 |

### Meu Diário (5)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A33 | Meu Diário | `/diario` | Pergunta do dia, escrever, lista por data | RegistroDiario, PerguntaDiario | 07 |
| A34 | Escrever | `/diario/novo` e `/diario/:id/editar` | Escrita livre, tipo (pensamento, sentimento, anotação, reflexão), salvamento automático local | RegistroDiario, IndexedDB | 07 |
| A35 | Registro | `/diario/:id` | Leitura, editar, excluir com confirmação | RegistroDiario | 07 |
| A36 | Calendário emocional | `/diario/calendario` | Mês com humores registrados, abrir dia | Humor, RegistroDiario | 07 |
| A37 | Exportar meus registros | `/diario/exportar` | Escolher período e formato, gerar arquivo no dispositivo | RegistroDiario | 07 |

### Meu Planner (10)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A38 | Meu Planner | `/planner` | Visão do dia: prioridades, tarefas, hábitos | Planner | 07 |
| A39 | Semana | `/planner/semana` | Planejamento semanal | Planner | 07 |
| A40 | Mês | `/planner/mes` | Calendário mensal | Planner | 07 |
| A41 | Tarefa | `/planner/tarefas/nova` e `/planner/tarefas/:id` | Criar e editar tarefa, checklist, prioridade, data | Tarefa | 07 |
| A42 | Metas | `/planner/metas` | Lista de metas e andamento | Meta | 07 |
| A43 | Meta | `/planner/metas/:id` | Etapas e acompanhamento | Meta | 07 |
| A44 | Hábitos | `/planner/habitos` | Hábitos e marcação diária, sem linguagem punitiva | Habito | 07 |
| A45 | Gratidão | `/planner/gratidao` | Registro de gratidão (privado) | RegistroGratidao | 07 |
| A46 | Lembretes | `/planner/lembretes` | Criar e gerenciar lembretes | Lembrete | 07 |
| A47 | Histórico | `/planner/historico` | Atividades concluídas | Planner | 07 |

### Preciso de uma Pausa (2)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A48 | Preciso de uma pausa | `/pausa` | Escolha de categoria, aviso de que é conteúdo de acolhimento | CategoriaPausa | 05 |
| A49 | Pausa por tema | `/pausa/:slug` | Áudios sugeridos, player, favoritar, baixar | Conteúdo | 05 |

### Escola da Vida (4)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A50 | Escola da Vida | `/escola` | Categorias, séries, continuar de onde parou | Série, Progresso | 06 |
| A51 | Série | `/escola/series/:id` | Módulos e aulas, progresso, materiais | Série, Aula | 06 |
| A52 | Aula | `/escola/aulas/:id` | Vídeo ou áudio, materiais complementares, marcar como concluída | Aula, Progresso | 06 |
| A53 | Meu progresso | `/escola/progresso` | Séries em andamento e concluídas | Progresso | 06 |

### Explorar e Travessias (6)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A54 | Explorar | `/explorar` | Busca, destaques, recomendados, travessias, bibliotecas, ferramentas | Conteúdo, Categoria | 06 |
| A55 | Resultados da busca | `/explorar/busca` | Busca por título, categoria, assunto e palavra-chave, filtros simples | Conteúdo | 06 |
| A56 | Biblioteca | `/explorar/biblioteca/:tipo` | Áudios, vídeos, leituras e reflexões, e-books e materiais, ferramentas práticas (exercícios, checklists, guias) | Conteúdo | 06 |
| A57 | Travessias | `/travessias` | Jornadas temáticas disponíveis e em andamento | Jornada | 06 |
| A58 | Travessia | `/travessias/:id` | Capa, autor, duração, etapas, elegibilidade, começar ou continuar | Jornada, Progresso | 06 |
| A59 | Etapa da travessia | `/travessias/:id/etapa/:numero` | Conteúdo do dia da jornada, concluir etapa | Jornada, Progresso | 06 |

### Perfil, assinatura e pagamentos (25)

Implementadas no PROMPT 08. Rotas sob `/app`. Assinatura, planos, checkout e pagamentos ficam abertos em qualquer situação da assinatura, porque é por eles que a pessoa renova ou reativa. Contas da equipe veem "Acesso da equipe" no lugar de planos e pagamentos (RN-02.10).

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A60 | Meu Perfil | `/perfil` | Identificação (foto, nome, número, ingresso, plano, situação, vencimento) e grupos Minha caminhada, Meus conteúdos, Minha assinatura (só assinante, ações conforme a situação) e Minha conta. Em contas administrativas: identificação da equipe e "Área administrativa" | Assinante, Assinatura | 08 |
| A61 | Editar meus dados | `/perfil/editar` | Nome, e-mail e celular; número visível e não editável; troca de e-mail ou celular com confirmação demonstrativa; atalho para a foto | Usuário | 08 |
| A61F | Minha foto | `/perfil/foto` | Adicionar, trocar, remover e pré-visualizar | Assinante | 04 |
| A62 | Minha Jornada 365 | `/perfil/jornada` | Tempo de participação e indicadores por período; cada número abre o histórico filtrado (RN-06.5) | Progresso, Prática, Participação | 08 |
| A62P | Meu progresso | `/perfil/progresso` | Continuar de onde parei; jornadas por tipo; conteúdos em andamento e concluídos | Progresso | 08 |
| A62H | Meu histórico | `/perfil/historico` | Registros por período e tipo, do mais recente ao mais antigo | Progresso, Prática, Participação | 08 |
| A63 | Meus favoritos | `/perfil/favoritos` | Busca, filtro por tipo, baixar, remover; item que saiu do acervo continua listado | Favorito | 08 |
| A64 | Meus downloads | `/perfil/downloads` | Espaço usado, situação de cada arquivo, abrir, cancelar, baixar de novo, remover; preferências de download | Download, PWA | 08, 15 |
| A65 | Minha assinatura | `/perfil/assinatura` | Plano e condições contratadas, situação em detalhe (conta, assinatura, último pagamento, renovação, acesso), benefícios, pagamento em aberto, troca programada, ações conforme a situação e histórico | Assinatura, Evento, Pagamento | 08 |
| A65R | Gerenciar renovação | `/perfil/assinatura/renovacao` | Renovação automática só em plano recorrente; confirmação ao ligar; próxima cobrança prevista | Assinatura | 08 |
| A66 | Planos | `/planos` | Valor total, duração, cobrança, parcelas, equivalente mensal só para comparar, benefícios e jornadas incluídas lidas do acervo. `?acao=renovar` põe o plano atual primeiro | Plano, Jornada, Conteúdo | 08 |
| A67 | Pagamento | `/checkout/:planoId` | O que está incluído, conferência dos dados, forma de pagamento, parcelas, resumo e vigência; cria a cobrança só ao confirmar, com chave única | Checkout (mock) | 08 |
| A68 | Pagar com PIX | `/checkout/:pedidoId/pix` | Valor, identificação, imagem ilustrativa no lugar do QR Code, código fictício copia e cola, validade, Verificar pagamento, simulação do banco identificada, prazo encerrado | Checkout (mock) | 08 |
| A69 | Pagar com cartão | `/checkout/:pedidoId/cartao` | Cartões de demonstração (aprovado, recusado, falha); nenhum número pedido | Checkout (mock) | 08 |
| A70 | Resultado do pagamento | `/checkout/:pedidoId/resultado` | Confirmado ("Começar minha jornada"), recusado, expirado ou aguardando, com próximo passo | Pagamento | 08 |
| A71 | Cancelar assinatura | `/perfil/assinatura/cancelar` | Consequências, diferença para renovação, reembolso e exclusão da conta, motivo opcional | Assinatura | 08 |
| A72 | Meus pagamentos | `/perfil/pagamentos` | Busca, período e situação; `?situacao=confirmado` vira "Meus comprovantes" | Pagamento | 08 |
| A73 | Comprovante | `/perfil/pagamentos/:id` | Detalhe e comprovante demonstrativo em texto, sem validade financeira e sem ser nota fiscal | Pagamento | 08 |
| A73R | Pedir reembolso | `/perfil/pagamentos/:id/reembolso` | Pagamento confirmado, motivo opcional, pedido em análise sem aprovação automática | Pagamento | 08 |
| A74 | Notificações | `/perfil/notificacoes` | Dez categorias por canal (aplicativo, e-mail, WhatsApp); avisos da conta sempre ligados no aplicativo; ofertas começam desligadas | Preferências | 08 |
| A75 | Ajustar visualização | `/perfil/visualizacao` | Tamanho do texto (normal, grande, extra grande), contraste ampliado, reduzir animações, com prévia ao vivo (DESIGN_SYSTEM 8.2) | Preferências | 03 |
| A76 | Segurança e privacidade | `/perfil/seguranca` | Alterar senha, informações da conta, sessão neste aparelho e sair, termos, política, privacidade do diário, cópia dos dados, pedido de exclusão da conta | Sessão, Usuário | 08 |
| A77 | Privacidade | seção de `/perfil/seguranca` | Reunida em A76 (documentos, cópia dos dados, exclusão) para a pessoa achar tudo num só lugar | Documentos legais | 08 |
| A78 | Sair | diálogo em `/perfil` e em A76 | Confirmação de saída e aviso sobre dados offline | Sessão | 08 |
| A81 | Conteúdo em outro plano | estado em `/conteudo/:id` e outras | "Conhecer os planos" (A66) e "Ver minha assinatura" | Assinatura | 08 |

### Estados do sistema (3)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A79 | Sem conexão | `/offline` e estado global | Explica o que funciona offline e mostra downloads | PWA | 15 |
| A80 | Página não encontrada | `*` | Mensagem simples e botão para Hoje | | 03 |
| A81 | Conteúdo indisponível no plano | estado em `/conteudo/:id` e outras | Explica o motivo (plano ou assinatura vencida) e mostra caminho para A66 e A65 | Assinatura | 08 |

---

## Ambiente 02 · Administração 365 Todo Santo Dia

Layout `AdminLayout`, desktop-first. Menu lateral agrupado e filtrado pelas permissões do administrador. Cabeçalho com o nome do ambiente aberto e "Voltar ao aplicativo" permanente; menu com o outro painel que a conta pode abrir (PERMISSOES seção 7). Indicadores dos dashboards abrem a lista do módulo correspondente com o filtro aplicado na URL (ex.: `/admin/assinantes?situacao=expirada&periodo=30d`), sem telas de detalhe decorativas. Menu agrupado em Visão geral, Gestão de assinantes, Relacionamento, Financeiro e Atendimento, com busca global no cabeçalho.

### Acesso (3)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| B01 | Entrar | não se aplica | Substituída pelo login único A03 (diretriz de acesso unificado). Sem rota própria | Auth | 03 |
| B02 | Recuperar senha | não se aplica | Substituída pela recuperação única A07 (`/recuperar-senha`), consequência do login único | Auth | 09 |
| B03 | Minha conta | `/admin/minha-conta` | Dados do administrador, senha, permissões que possui (somente leitura) | Administrador | 09 |

### Visão geral e assinantes (13)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| B04 | Dashboard | `/admin` | Indicadores de posição (hoje) e de movimento (período), filtros de período, plano, situação e segmento na URL, gráficos com alternativa em tabela, atendimento. Todos clicáveis e iguais à lista que abrem | Indicadores (mesma consulta das listas) | 09 |
| B04E | Engajamento | `/admin/engajamento` | Pessoas ativas e contagens de uso autorizadas por tipo de atividade, conteúdos e categorias mais usados. Nunca diário, humor ou registros pessoais | Uso, Indicadores | 09 |
| B05 | Todos os assinantes | `/admin/assinantes` | Busca tolerante (acentos, telefone, número), filtros combináveis na URL, ordenação, paginação, seleção, salvar como segmento, exportação CSV autorizada com escolha de colunas | Assinante, CRM | 09 |
| B06 | Ficha do assinante | `/admin/assinantes/:id` | Seções em `?secao=`: identificação, assinatura (histórico), financeiro (com permissão), engajamento (com permissão), relacionamento (etiquetas, segmentos, observações versionadas, linha do tempo), suporte (pedidos e, para o Master, ocorrências técnicas). Sem diário e sem dados emocionais | Assinante, CRM | 09 |
| B07 | Cadastro manual de assinante | `/admin/assinantes/novo` | Cadastro assistido, quando permitido | Assinante | 09 |
| B08 | CRM de assinantes | `/admin/crm` | Etiquetas manuais (criar, editar, desativar) e etiquetas calculadas com contagens que abrem a lista | CRM | 09 |
| B09 | Planos | `/admin/planos` | Planos com versão, situação e assinaturas; duplicar, ativar, desativar e arquivar com confirmação; matriz de conteúdos por plano | Plano | 09 |
| B10 | Editar plano | `/admin/planos/:id` | Nome, meses, preço em centavos, métodos, parcelas, benefícios, renovação; nova versão agora ou em data futura; histórico de versões; descartar versão futura. Campos bloqueados conforme permissão. Prévia do split fica para o PROMPT 13 | Plano | 09 |
| B10N | Novo plano | `/admin/planos/novo` | Mesmo formulário de B10, também a partir de um plano existente (`?origem=`) | Plano | 09 |
| B11 | Assinaturas | `/admin/assinaturas` | Lista com plano, versão contratada e situação, filtros do CRM e paginação | Assinatura | 09 |
| B11V | Vencimentos | `/admin/assinaturas/vencimentos` | Janelas de vencimento, última comunicação e atalho para preparar segmento | Assinatura | 09 |
| B11R | Renovações | `/admin/assinaturas/renovacoes` | Expectativa e renovações confirmadas separadas; taxa com numerador e denominador | Assinatura | 09 |
| B11C | Cancelamentos | `/admin/assinaturas/cancelamentos` | Motivos que filtram a lista e segmento de reativação | Assinatura | 09 |

### Acessos (2)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| B12 | Gestão de acessos | `/admin/acessos` | Busca e filtro por situação do acesso | Assinatura | 09 |
| B12D | Acesso de uma pessoa | `/admin/acessos/:id` | Direito de acesso calculado pelas regras do app, módulos, restrições, benefícios, histórico e ações excepcionais (liberação, extensão, suspensão, restauração) com justificativa de 10 caracteres ou mais, sem pagamento fictício | Assinatura, Registro administrativo | 09 |

### Conteúdos (15)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| B13 | Áudios diários | `/admin/conteudos/audios-diarios` | Acervo de áudios do dia, cobertura, programação | Conteúdo, Distribuição | 10 |
| B14 | Biblioteca de conteúdos | `/admin/conteudos` | Biblioteca central. Visões pré-filtradas: Biblioteca de áudios, Biblioteca de vídeos, Leituras e reflexões, E-books e materiais, Ferramentas práticas | Conteúdo | 10 |
| B15 | Editor de conteúdo | `/admin/conteudos/:id` | Todos os campos de RN-03.1, envio de arquivo (simulado), status editorial, prévia | Conteúdo, Categoria, Plano | 10 |
| B16 | Minha Espiritualidade | `/admin/modulos/espiritualidade` | Organização do módulo: Evangelho, orações, exame, destaques | Conteúdo | 10 |
| B17 | Minha Mente | `/admin/modulos/mente` | Organização por categorias, treinamentos (Fortemente) | Conteúdo, Série | 10 |
| B18 | Escola da Vida | `/admin/modulos/escola` | Organização do módulo e destaques | Série | 10 |
| B19 | Séries e aulas | `/admin/series` | Lista de séries, treinamentos e cursos | Série | 10 |
| B20 | Editor de série | `/admin/series/:id` | Módulos, aulas, materiais, ordem | Série, Aula | 10 |
| B21 | Travessias | `/admin/travessias` | Lista de jornadas temáticas | Jornada | 10 |
| B22 | Editor de travessia | `/admin/travessias/:id` | Dados, duração, etapas por dia, critérios de liberação, elegibilidade | Jornada, Etapa | 10 |
| B23 | Jornadas e retiros | `/admin/retiros` | Retiros digitais, incluindo Retiro Quaresmal | Jornada | 10 |
| B24 | Editor de retiro | `/admin/retiros/:id` | Mesma estrutura do editor de travessia, com período litúrgico | Jornada | 10 |
| B25 | Categorias e subcategorias | `/admin/categorias` | Árvore por módulo, incluindo categorias da Pausa | Categoria | 10 |
| B26 | Perguntas do diário | `/admin/diario/perguntas` | Banco de perguntas e calendário de uso. Sem acesso às respostas | PerguntaDiario | 10 |
| B27 | Modelos do planner | `/admin/planner/modelos` | Modelos e exercícios do planner | ModeloPlanner | 10 |

### Editorial e distribuição (4)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| B28 | Calendário editorial | `/admin/editorial/calendario` | Mês com publicações programadas, datas litúrgicas, lacunas | Conteúdo, CalendarioEditorial | 10 |
| B29 | Central inteligente de conteúdos | `/admin/editorial/central` | Cobertura editorial, reutilizáveis, necessidade de produção, categorias com poucos conteúdos, assinantes sem inéditos, sugestões | Motor de distribuição | 11 |
| B30 | Prévia da distribuição | `/admin/editorial/previa` | Simular o que cada grupo ou assinante receberá em uma data | Motor de distribuição | 11 |
| B31 | Histórico de distribuição | `/admin/editorial/historico` | Distribuições realizadas por data, conteúdo e assinante | DistribuicaoConteudo | 11 |

### Relacionamento (6)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| B32 | Automações | `/admin/automacoes` | Lista com status, último resultado, falhas | Automação | 11 |
| B33 | Editor de automação | `/admin/automacoes/:id` | Nome, gatilho, público, canal, mensagem, agendamento, frequência, condições, duplicidade | Automação | 11 |
| B34 | Execuções da automação | `/admin/automacoes/:id/execucoes` | Histórico, resultado e falhas (somente dados autorizados) | ExecucaoAutomacao | 11 |
| B35 | Notificações | `/admin/notificacoes` | Criar e agendar notificação no app (simulado) | Notificação | 11 |
| B36 | Marketing e relacionamento | `/admin/relacionamento` | Campanhas e segmentos por dados permitidos (sem dados emocionais) | Campanha, Segmento | 11 |
| B36S | Segmentos | `/admin/segmentos` | Segmentos dinâmicos (critérios do CRM) e estáticos (pessoas escolhidas), com contagem, edição e exclusão confirmada. Usados pelo PROMPT 11 | Segmento | 09 |

### Financeiro (11)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| B37 | Central financeira | `/admin/financeiro` | Indicadores clicáveis: vendas, confirmados, pendentes, recusados, saldo da conta própria | Transação, Carteira | 12 |
| B38 | Todas as vendas | `/admin/financeiro/vendas` | Lista completa com plano, assinante, bruto, distribuição, tarifas, situação | Transação | 12 |
| B39 | Venda | `/admin/financeiro/vendas/:id` | Detalhe: valores (contratado, bruto, líquido), parcelas, divisão por beneficiária, versão da regra | Transação, DistribuicaoFinanceira | 12 |
| B40 | Distribuição financeira | `/admin/financeiro/distribuicao` | Divisão das vendas por período e beneficiária | DistribuicaoFinanceira | 13 |
| B41 | Minha carteira | `/admin/financeiro/carteira` | Saldo disponível, a receber, transferido da conta 365 | Carteira | 13 |
| B42 | Extrato | `/admin/financeiro/extrato` | Movimentações da conta 365 | Lançamento | 13 |
| B43 | Recebimentos futuros | `/admin/financeiro/recebimentos-futuros` | Valores a liberar por data | Lançamento | 13 |
| B44 | Saques | `/admin/financeiro/saques` | Histórico de saques próprios e status | Saque | 13 |
| B45 | Solicitar saque | `/admin/financeiro/saques/novo` | Valor, conta de destino cadastrada, confirmação (simulado) | Saque, Beneficiário | 13 |
| B46 | Relatórios | `/admin/relatorios` | 11 relatórios operacionais (base, ativas, expiradas, vencimentos, novos assinantes, renovações, cancelamentos, reativações, distribuição por plano, engajamento autorizado, atendimento) no PROMPT 09; financeiros no PROMPT 12 | Vários | 09 e 12 |
| B46D | Relatório | `/admin/relatorios/:tipo` | Referência (posição ou período), filtros, indicadores, tabela paginada e exportação CSV com escolha de colunas, registrada | Vários | 09 |

### Suporte e estados (7)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| B47 | Central de suporte | `/admin/suporte` | Contagens por situação e por período, gráfico por categoria; cada número abre a lista | Chamado | 09 |
| B47S | Solicitações | `/admin/suporte/solicitacoes` | Fila com filtros (situação, grupo, categoria, prioridade, responsável, pessoa), busca e paginação | Chamado | 09 |
| B47H | Histórico de atendimentos | `/admin/suporte/historico` | Pedidos resolvidos e encerrados | Chamado | 09 |
| B48 | Pedido de ajuda | `/admin/suporte/:id` | Histórico completo, responder, nota interna, encaminhar à FloxHub, responsável, prioridade, situação; informações técnicas informadas e verificadas | Chamado | 09 |
| B49 | Sem permissão | `/admin/sem-permissao` | Explica que o acesso não foi concedido e orienta procurar a FloxHub | Permissões | 09 |
| B50 | Não encontrado | `/admin/*` | Retorno ao Dashboard | | 09 |
| B51 | Busca no painel | `/admin/busca?q=` | Pessoas, pedidos de ajuda, planos, cobranças e áreas do painel que o perfil pode ver, agrupados. Nunca procura em diário | Vários | 09 |

---

## Ambiente 03 · ADM Master FloxHub

Layout `MasterLayout`, desktop-first. O ADM Master também acessa todas as telas do Ambiente 02. As telas abaixo são exclusivas.

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| C01 | Entrar | não se aplica | Substituída pelo login único A03. O segundo fator da Fase 2 é pedido nesse mesmo fluxo quando a conta for ADM Master | Auth | 14 |
| C02 | Painel consolidado | `/master` | Visão geral da operação, financeiro consolidado, saúde das integrações, alertas | Vários | 14 |
| C03 | Administradores | `/master/administradores` | Lista, situação, funções | Administrador | 14 |
| C04 | Administrador | `/master/administradores/:id` | Funções, permissões individuais e especiais, suspender, revogar, histórico | Administrador, Permissão | 14 |
| C05 | Novo administrador | `/master/administradores/novo` | Convite e atribuição inicial | Administrador | 14 |
| C06 | Funções | `/master/funcoes` | Funções dinâmicas | Função | 14 |
| C07 | Editor de função | `/master/funcoes/:id` | Matriz módulo × ação × escopo | Função, Permissão | 14 |
| C08 | Módulos da plataforma | `/master/modulos` | Ativar e desativar módulos para a Administração 365 | Módulo | 14 |
| C09 | Usuários | `/master/usuarios` | Visão global de contas (assinantes e administradores) | Usuário | 14 |
| C10 | Configurações gerais | `/master/configuracoes` | Parâmetros da plataforma, fuso, documentos legais vigentes | Configuração | 14 |
| C11 | Integrações | `/master/integracoes` | Situação de cada integração | Integração | 14 |
| C12 | Pagamentos | `/master/integracoes/pagamentos` | Provedor (Asaas ou Mercado Pago), ambiente de testes ou produção, status, webhooks, prazos. Nenhum campo de credencial na Fase 1 | Integração | 13, 14 |
| C13 | Canais de comunicação | `/master/integracoes/comunicacao` | WhatsApp e e-mail: situação e configuração prevista | Integração | 14 |
| C14 | Beneficiários | `/master/financeiro/beneficiarios` | FloxHub e 365 Todo Santo Dia | Beneficiário | 13 |
| C15 | Beneficiário | `/master/financeiro/beneficiarios/:id` | Razão social, CNPJ, responsável, carteira no gateway, conta bancária, PIX, administradores financeiros, histórico | Beneficiário | 13 |
| C16 | Regras de split | `/master/financeiro/regras` | Versões, vigência, valor por mês | RegraSplit | 13 |
| C17 | Nova versão de regra | `/master/financeiro/regras/nova` | Criar versão com data de início, simulação, confirmação | RegraSplit | 13 |
| C18 | Financeiro consolidado | `/master/financeiro` | Visão das duas beneficiárias, tarifas, projeções | Transação | 12 |
| C19 | Conciliação | `/master/financeiro/conciliacao` | Comparar transações internas com o provedor | Transação | 12 |
| C20 | Todos os saques | `/master/financeiro/saques` | Saques das duas empresas, saques FloxHub | Saque | 13 |
| C21 | Ocorrências financeiras | `/master/financeiro/ocorrencias` | Reembolsos, estornos, chargebacks, contestações | Transação | 12 |
| C22 | Motor de distribuição | `/master/distribuicao` | Modo (híbrido, calendário, histórico), prioridades, ordem de reutilização | ConfiguracaoDistribuicao | 11, 14 |
| C23 | Logs e Auditoria | `/master/auditoria` | Busca e filtros por usuário, número, perfil, período, data, horário, categoria, módulo, ação, dispositivo, resultado | Log | 14 |
| C24 | Registro de log | `/master/auditoria/:id` | Detalhe imutável | Log | 14 |
| C25 | Linha do tempo | `/master/auditoria/linha-do-tempo/:usuarioId` | Atividades de um usuário em ordem | Log | 14 |
| C26 | Exportações de auditoria | `/master/auditoria/exportacoes` | Gerar Excel, CSV, PDF (cada exportação é registrada) | Log | 14 |
| C27 | Infraestrutura | `/master/infraestrutura` | Situação de serviços, backups, versões | Infra | 14 |
| C28 | Privacidade e LGPD | `/master/privacidade` | Pedidos de titulares, retenção, documentos legais | Privacidade | 14 |
| C29 | Minha conta Master | `/master/minha-conta` | Segurança da conta, sessões | Administrador | 14 |
| C30 | Sem permissão e não encontrado | `/master/*` | Estados de erro | | 14 |
| C31 | Central de suporte | `/master/suporte` [P] | Buscar usuário por nome, e-mail ou número; diagnóstico: situação da assinatura, conteúdos disponibilizados, falhas de acesso, erros de reprodução, dispositivo, conexão, downloads e sincronização; atalhos para a funcionalidade administrativa de correção. **PROMPT 09:** fila "Com a FloxHub", prévia somente leitura do que um assinante vê e das permissões efetivas de um administrador, registradas na auditoria | Usuário, Assinatura, Log, Diagnóstico | 09 e 14 |
| C32 | Sessão de suporte (visualizar como) | `/master/suporte/sessao/:id` [P] | Abre as telas reais do assinante ou da Administração 365 em modo somente leitura, com faixa fixa "Sessão de suporte" e botão Encerrar; simular permissões; pré-visualizar conteúdos. Diário, registros emocionais, senhas, credenciais e dados financeiros protegidos ficam ocultos | Sessão de suporte, Log | 14 |

---

## Correspondência editorial: tela do assinante, conteúdo dinâmico e módulo responsável

Diretriz permanente de 06/12/2026 (RF-321). Toda área alimentada editorialmente tem gestão administrativa: cadastrar, editar, organizar, programar, publicar, despublicar e arquivar, sem alterar o código. A Central de Gestão Editorial (RF-322, telas B28 e B29) acompanha cada linha: cadastrado, publicado, programado, incompleto, ausente e necessidade de produção. Módulos conforme `src/config/modulos.ts`.

| Telas do assinante | Conteúdo dinâmico | Módulo administrativo | Prompt da gestão |
|---|---|---|---|
| A16 a A19 Hoje | Áudio do dia, reflexão, sugestões do dia, avisos | `audios_diarios`, `distribuicao`, `editorial`, `notificacoes` | 10, 11 |
| A20 a A26 Minha Espiritualidade | Evangelho do dia, orações, exame de consciência, retiros | `conteudos`, `jornadas`, `categorias`, `editorial` | 10 |
| A27 a A29 Minha Mente | Áudios, exercícios, leituras | `conteudos`, `categorias` | 10 |
| A30 a A32 Conteúdo comum | Player, leitura, materiais | `conteudos` | 10 |
| A33 a A37 Meu Diário | Perguntas sugeridas (nunca as respostas) | `perguntas_diario` | 10 |
| A38 a A47 Meu Planner | Modelos e exercícios | `modelos_planner` | 10 |
| A48, A49 Preciso de uma Pausa | Pausas guiadas | `conteudos` | 10 |
| A50 a A53 Escola da Vida | Séries e aulas | `jornadas`, `conteudos` | 10 |
| A54 a A59 Explorar e Travessias | Travessias, jornadas, retiros, bibliotecas, categorias | `jornadas`, `conteudos`, `categorias` | 10 |
| A65 a A73 Assinatura, planos e pagamentos | Planos (nome, descrição, valor, duração, cobrança, métodos, parcelas, benefícios, condições de renovação, status comercial, versão), cancelamentos, reembolsos e comprovantes. Na Fase 1 em `src/mocks/dados.ts` e `src/config/comercial.ts` | `planos`, `assinaturas`, `financeiro` | 09, 12 |
| A74 Preferências de notificações | Categorias, canais e textos de finalidade. Na Fase 1 em `src/features/perfil/preferencias.ts` | `notificacoes`, `automacoes` | 11 |
| A17, A74 Notificações | Avisos e campanhas | `notificacoes`, `marketing`, `automacoes` | 11 |
| A12, A13 Ajuda com o aplicativo | Tópicos de ajuda e canais de suporte. Na Fase 1 estão em `src/features/ajuda/topicos.ts` e `src/config/suporte.ts` | `suporte` | 09 |
| A10 Tutorial | Textos das etapas e narrações gravadas. Na Fase 1 em `src/features/tutorial/` | `conteudos` [P] | 10 |
| A14, A15 Termos e privacidade | Versões vigentes dos documentos legais | `governanca` (C10, C28, exclusivo do Master) | 14 |
| A02 Boas-vindas | Frase-conceito e pilares | Fixo de marca, alteração só com autorização da responsável | não se aplica |

Na Fase 1 os textos acima ficam em código ou em dados simulados. A gestão administrativa é construída no prompt indicado, sem antecipação.

