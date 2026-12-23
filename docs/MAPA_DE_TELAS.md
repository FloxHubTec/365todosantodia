# Mapa de telas

Situação: **PROMPT 04 implementado** para A01 a A15 e para a parte de leitura de A65 (Minha assinatura, sem contratação) e a foto de A61 (`/app/perfil/foto`); também `/visualizacao`, versão pública de A75. **Visualizações da fundação (PROMPT 03)** para A16, A33, A54, A60, A75, A80, B04, B05, C02 e C23; as versões completas seguem o prompt indicado em cada linha. Demais telas planejadas.

**Rotas efetivas do PROMPT 04:** A06 (termos e privacidade) é a etapa 3 de `/cadastro`, com os documentos abertos em diálogo, em vez de `/cadastro/termos`; A65 está em `/app/perfil/assinatura` e a foto em `/app/perfil/foto`; Ajuda também existe dentro do app em `/app/ajuda`.

**Rotas (PROMPT 03, DT-024):** no Ambiente 01, as telas autenticadas recebem o prefixo `/app` (por exemplo, `/hoje` passa a `/app/hoje` e `/perfil/visualizacao` passa a `/app/perfil/visualizacao`). As telas públicas de acesso ficam na raiz (`/`, `/entrar`). Os ambientes 02 e 03 mantêm `/admin` e `/master`. O catálogo vivo de rotas está em `src/config/rotas.ts`.

Colunas: **ID**, **Tela**, **Rota proposta**, **Finalidade e funcionalidades**, **Dependências** (entidades, serviços ou telas), **Prompt** em que será construída.

Toda tela listada deve ter, quando aplicável: estado de carregamento, estado vazio, mensagem de erro compreensível e retorno claro.

Totais: **Ambiente 01: 89 telas. Ambiente 02: 96 telas. Ambiente 03: 36 telas. Total: 221.** (C31 e C32 incluídas pela diretriz de 06/12/2026; A61F, A62P, A62H, A65R e A73R desdobradas no PROMPT 08; A82 a A84, B04E, B10N, B11V, B11R, B11C, B12D, B36S, B46D, B47S, B47H e B51 desdobradas no PROMPT 09; no PROMPT 10, B14A, B14N, B14L, B15N, B15P, B16M, B16D, B20N, B25A, B13H, B16E, B17P, B18X, B26N, B26E, B27N, B27E e B27I desdobradas e B22 e B24 unificadas em B20; no PROMPT 11, B33N, B33M, B33MN, B33ME e B34F desdobradas; no PROMPT 12, B39T, B39P, B39C, B39R, B39A, B39E, B39O, B39K, B39F e B39U desdobradas; no PROMPT 13, B40V, B40S, B40C e B44D desdobradas; no PROMPT 14, C06M, C06S, C07N e C10S desdobradas.)

Implementadas no PROMPT 05 (prefixo `/app`, PD-084): A16 a A30, exceto A19 como tela própria (o humor fica dentro de Hoje), e A48, A49. Variações da mesma tela: categoria de Meu minuto com Deus em `/espiritualidade/categoria/:slug` (mesmo componente de A28; no catálogo interno, A20C) e orientação "Quando procurar ajuda" em `/apoio` (complemento de A48; no catálogo, A48A). `/planner` (A38) e `/escola` (A50) mostram "Este espaço está em preparação" até os PROMPTS 07 e 06. A31 e A32 ficam para o PROMPT 06; o exercício guiado de A32 já funciona dentro de A30.

Implementadas no PROMPT 06: A31 (`/conteudo/:id/ler`), A50 a A59. Rotas reais com prefixo `/app`: série em `/escola/series/:slug` e aula em `/escola/aulas/:etapaId` (identificador da etapa); Travessia em `/travessias/:slug` e etapa em `/travessias/:slug/etapa/:numero`. Variações: etapa de retiro em `/espiritualidade/retiros/:slug/etapa/:numero` (catálogo A25E, mesmo componente de A59), temas em `/explorar/tema/:slug` e `/escola/tema/:slug` (A54T e A50T, mesmo componente de A28). Escola da Vida deixou de mostrar "em preparação". Formatos, coleções e gestão correspondente em [MATRIZ_DE_CONTEUDOS.md](MATRIZ_DE_CONTEUDOS.md).

Implementadas no PROMPT 07: A33 a A47 (prefixo `/app`). Variações: Minhas reflexões em `/diario/reflexoes` (lista, busca e calendário; catálogo A35R), escrever em `/diario/escrever` (A34, também para pergunta, reflexão de etapa, gratidão e modelo), privacidade em `/diario/privacidade` (A33P), favoritos do diário em `/diario/favoritos` (A33F), lista de tarefas em `/planner/tarefas` (A41L) e modelos em `/planner/modelos` (A47M). Nova meta em `/planner/metas/nova`. Meu Planner deixou de mostrar "em preparação". Correspondência administrativa em [MATRIZ_DE_CONTEUDOS.md](MATRIZ_DE_CONTEUDOS.md) seção 10.

Implementadas no PROMPT 09 (Ambiente 02 e parte do 03): B04 a B06, B08 a B12, B36S, B46 a B51 e as variações desdobradas; no app, A82 a A84 (pedidos de ajuda). C31 tem a fila da FloxHub e a prévia "visualizar como" (somente leitura); a sessão de suporte com as telas reais (C32) segue para o PROMPT 14. B07 (cadastro manual) e B03 (minha conta administrativa) ficam pendentes (PENDENCIAS). Indicadores levam o período do dashboard na URL e a lista oferece "Voltar ao dashboard".

Implementadas no PROMPT 11: B29 a B36 com as variações B33N, B33M, B33MN, B33ME e B34F, e C22. No app, a seção "A partir do que você salvou e ouviu" em Explorar (A54) e o registro de consentimento em Preferências de notificações. Indicadores da central e das comunicações levam à lista filtrada pela URL (`?status=`, `?entregues=1`, `?acervo=`). Regras em [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) RN-16.

Implementadas no PROMPT 12: B37 a B39 com as variações B39T, B39P, B39C, B39R, B39A, B39E, B39O, B39K, B39F e B39U; no Ambiente 03, C18, C19 e C21 (as duas últimas reutilizam as telas da administração). Relatórios financeiros entram em B46 e B46D. No app, a situação do pedido de reembolso em A72 e A73R mostra a decisão da equipe. Indicadores e gráficos levam à lista filtrada pela URL (`?periodo=personalizado&de=&ate=&criterio=`, `?tipo=&situacao=&metodo=`). Regras em [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) RN-17.

Implementadas no PROMPT 13: B40 a B45 com as variações B40V, B40S, B40C e B44D; no Ambiente 03, C12, C14 a C17 e C20, além do painel FloxHub em C18. Dez relatórios do split entram em B46. Indicadores levam à lista ou ao extrato filtrado pela URL (`?beneficiario=`, `?tipo=`, `?situacao=`). Regras em [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) RN-18.

Implementadas no PROMPT 14: todo o Ambiente 03. C02 (painel executivo com indicadores ligados às listas e navegação global), C03 a C09 com C06M e C06S (governança, matriz e simulador), C10 e C10S, C11, C13, C23 a C29, C31 consolidada (fila, prévias, sessões e registro técnico no chamado) e C32 (sessão de suporte com as telas reais, somente leitura). C01 segue substituída pelo login único; C30 são os estados de sem permissão e não encontrado, já usados em todas as rotas. Regras em RN-19.

Implementadas no PROMPT 15: A79 (Sem internet), A11 e A64 consolidadas com o aplicativo instalável (manifesto, service worker, atualização com escolha da pessoa, abertura sem internet, downloads com limpeza e download automático). Matriz e condições em [PWA_E_OFFLINE.md](PWA_E_OFFLINE.md).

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
| A11 | Instalar no celular | `/instalar` | Botão de instalar quando o navegador oferece (manifesto e service worker do PROMPT 15), passo a passo para Android, iPhone e computador, instalar depois; nunca declara instalado sem confirmação do navegador | PWA | 04, 15 |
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

### Meu minuto com Deus (7)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A20 | Meu minuto com Deus | `/espiritualidade` | Entrada do módulo: Evangelho, orações, exame, retiros, conteúdos | Conteúdo, Categoria | 05 |
| A21 | Evangelho do dia | `/espiritualidade/evangelho` | Leitura do dia e reflexão, áudio quando houver | Conteúdo | 05 |
| A21H | Homilia dominical | `/espiritualidade/homilia` | Homilia do domingo (reflexão do Evangelho dominical), assinatura e domingos anteriores | Conteúdo | 05 |
| A22 | Oração | `/espiritualidade/oracao/:momento` | Oração da manhã ou da noite, texto e áudio | Conteúdo | 05 |
| A23 | Exame de consciência | `/espiritualidade/exame` | Roteiro guiado em etapas, sem gravar respostas fora do dispositivo | Conteúdo | 05 |
| A24 | Retiros digitais | `/espiritualidade/retiros` | Lista de retiros, incluindo Retiro Quaresmal, com elegibilidade | Jornada | 05 |
| A25 | Retiro | `/espiritualidade/retiros/:slug` | Etapas, progresso, continuar | Jornada, Progresso | 05 |
| A26 | Minhas práticas | `/espiritualidade/historico` | Histórico de práticas realizadas | Progresso | 05 |

### Bem estar (3)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| A27 | Bem estar | `/mente` | Categorias dinâmicas, aviso de finalidade educativa | Categoria, Conteúdo | 05 |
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
| A64 | Meus downloads | `/perfil/downloads` | Espaço usado, situação de cada arquivo, ordenar pelos maiores, abrir, cancelar, baixar de novo, remover um ou todos sem tocar nos registros pessoais, remoção automática dos antigos e download automático do áudio do dia pelas preferências | Download, PWA | 08, 15 |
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
| A79 | Sem internet | `/app/sem-internet` e aviso global de conexão | O que funciona sem internet, o que está guardado no aparelho e o que precisa de conexão; o aviso de conexão leva até aqui | PWA, Download | 15 |
| A80 | Página não encontrada | `*` | Mensagem simples e botão para Hoje | | 03 |
| A81 | Conteúdo indisponível no plano | estado em `/conteudo/:id` e outras | Explica o motivo (plano ou assinatura vencida) e mostra caminho para A66 e A65 | Assinatura | 08 |

---

## Ambiente 02 · Administração 365 Todo Santo Dia

Layout `AdminLayout`, desktop-first. Menu lateral agrupado e filtrado pelas permissões do administrador. Cabeçalho com o nome do ambiente aberto e "Voltar ao aplicativo" permanente; menu com o outro painel que a conta pode abrir (PERMISSOES seção 7). Indicadores dos dashboards abrem a lista do módulo correspondente com o filtro aplicado na URL (ex.: `/admin/assinantes?situacao=expirada&periodo=30d`), sem telas de detalhe decorativas. Menu agrupado em Visão geral, Gestão de assinantes, Gestão de conteúdos, Áreas do aplicativo, Relacionamento, Financeiro e Atendimento, com busca global no cabeçalho. Itens do menu exigem a ação da própria tela (ex.: pré-visualizar).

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

### Gestão de conteúdos (16)

Implementadas no PROMPT 10. B14 passou a ser a Central editorial; a biblioteca é B14L. B22 e B24 foram unificadas no editor de coleção B20 (mesma estrutura, DT-044); B23 leva à lista de B21 filtrada por retiros.

| ID | Tela | Rota | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| B14 | Central editorial | `/admin/conteudos` | 16 indicadores clicáveis (situação, disponível ao assinante, lacunas), pendências e alterações recentes. Cada número abre a lista com o mesmo total | BaseEditorial | 10 |
| B14A | Alimentação do aplicativo | `/admin/conteudos/alimentacao` | Por área do app: conteúdos, publicados, programados, incompletos, última atualização, necessidades, gerenciar e pré-visualizar | BaseEditorial | 10 |
| B14N | Pendências editoriais | `/admin/conteudos/pendencias` | Necessidades de alimentação e conflitos, por tipo e área, cada uma com link ao cadastro que resolve | BaseEditorial | 10 |
| B14L | Biblioteca de conteúdos | `/admin/conteudos/lista` | Áudios, vídeos, leituras, e-books, materiais e exercícios. Filtros por situação, tipo, módulo, incompletos, disponível e busca, na URL | Conteúdo | 10 |
| B15N | Novo conteúdo | `/admin/conteudos/novo?tipo=` | Mesmo editor de B15, para cadastro | Conteúdo | 10 |
| B15 | Editor de conteúdo | `/admin/conteudos/:id` | Informações, arquivo e texto, onde aparece, datas; essenciais para publicar; fluxo editorial com aprovação; vínculos; histórico de versões | Conteúdo, Mídia, Categoria, Autor | 10 |
| B15P | Pré-visualização | `/admin/previa?caminho=` | Tela real do app num quadro, celular ou computador, por plano, com texto ampliado; mostra itens não publicados e não grava uso | Todas as telas do app | 10 |
| B16M | Biblioteca de mídias | `/admin/midias` | Arquivos de áudio, vídeo, imagem, PDF e legenda, com formato e tamanho validados | ArquivoMidia | 10 |
| B16D | Ficha da mídia | `/admin/midias/:id` | Metadados, prévia, onde é usada, trocar arquivo guardando a versão anterior, remoção bloqueada se houver vínculo | ArquivoMidia | 10 |
| B19 | Séries e aulas | `/admin/series` | Séries, cursos e treinamentos; reordenação por botões | Jornada | 10 |
| B20N | Nova coleção | `/admin/jornadas/nova?tipo=` | Mesmo editor de B20, para cadastro | Jornada | 10 |
| B20 | Editor de coleção | `/admin/jornadas/:id` | Série, curso, treinamento, Travessia ou retiro: módulos, aulas ou etapas, materiais, liberação, período e edição | Jornada, Etapa | 10 |
| B21 | Travessias e retiros | `/admin/travessias` | Travessias, retiros e Retiro Quaresmal | Jornada | 10 |
| B23 | Retiros | `/admin/retiros` | Endereço mantido; abre B21 filtrada por retiros | Jornada | 10 |
| B25 | Categorias e subcategorias | `/admin/categorias` | Por módulo, ordem por botões, ícones aprovados, arquivar, excluir só sem vínculo, palavras-chave | Categoria | 10 |
| B25A | Autores | `/admin/autores` | Autores, colaboradores e apresentadores; créditos verdadeiros | Autor | 10 |

### Áreas do aplicativo (15)

| ID | Tela | Rota | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| B13H | Tela Hoje | `/admin/hoje` | Mensagens de acolhimento e atalhos para áudio do dia, Evangelho, pergunta e vitrine | BaseEditorial | 10 |
| B13 | Áudios diários | `/admin/conteudos/audios-diarios` | Áudios marcados para o áudio do dia, ouvir, reserva mínima e programação dos próximos 14 dias | Conteúdo, ProgramacaoAudio | 10 |
| B16E | Evangelho do dia | `/admin/evangelho` | 45 dias por data: referência, tempo litúrgico, texto com fonte e tradução, reflexão e áudio da mesma data | EvangelhoDoDia | 10 |
| B16 | Meu minuto com Deus | `/admin/modulos/espiritualidade` | Categorias na ordem do app, conteúdos e retiros | Categoria, Conteúdo | 10 |
| B17 | Bem estar | `/admin/modulos/mente` | Categorias, conteúdos e treinamentos | Categoria, Conteúdo | 10 |
| B17P | Preciso de uma Pausa | `/admin/modulos/pausa` | Categorias de acolhimento e conteúdos | Categoria, Conteúdo | 10 |
| B18 | Escola da Vida | `/admin/modulos/escola` | Categorias, conteúdos e séries | Categoria, Jornada | 10 |
| B18X | Explorar | `/admin/explorar` | Áreas (texto, ícone, ordem, ativa), destaques, recomendados pela equipe e novidades | VitrineExplorar | 10 |
| B26 | Perguntas do diário | `/admin/diario/perguntas` | Banco de perguntas, programação dos próximos dias e categorias. Sem acesso às respostas | PerguntaDiario | 10 |
| B26N | Nova pergunta | `/admin/diario/perguntas/nova` | Mesmo editor de B26E | PerguntaDiario | 10 |
| B26E | Editor de pergunta | `/admin/diario/perguntas/:id` | Texto, categoria, regra (qualquer dia, programada, dia específico, tema, jornada), fluxo editorial e histórico | PerguntaDiario | 10 |
| B27 | Modelos do planner | `/admin/planner/modelos` | Modelos e categorias de metas | ModeloPlanner | 10 |
| B27N | Novo modelo | `/admin/planner/modelos/novo` | Mesmo editor de B27E | ModeloPlanner | 10 |
| B27E | Editor de modelo | `/admin/planner/modelos/:id` | Tipo, título, descrição e itens; nova versão ao mudar itens, sem alterar cópias pessoais | ModeloPlanner | 10 |
| B27I | Institucional | `/admin/institucional` | Canais de suporte técnico (lidos pela Ajuda) e situação dos textos institucionais | CanalSuporte | 10 |

### Editorial e distribuição (4)

| ID | Tela | Rota | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| B28 | Calendário editorial | `/admin/editorial/calendario` | Dia, semana, mês e lista; filtros por área, tipo e situação; conflitos, datas sem programação e períodos sazonais; horário de Recife | BaseEditorial | 10 |
| B29 | Central de distribuição | `/admin/editorial/central` | Dez indicadores do período (previstas, realizadas, pendentes, interrompidas, atendidos, sem conteúdo elegível, disponíveis, reutilizáveis, inéditos por assinante, duplicidades impedidas), cada um com a lista correspondente; processar o dia (`gerenciar`), cobertura confirmada separada da projeção, por categoria, conteúdos ainda não usados, reserva por pessoa, revisão do acervo e execuções. Período na URL | Motor de distribuição, ConfiguracaoDistribuicao, ExecucaoDistribuicao | 11 |
| B30 | Simular distribuição | `/admin/editorial/previa` | Data, segmento, assinante, plano, categoria e conteúdo; mostra a decisão e o motivo de cada exclusão, sem gravar nada | Motor de distribuição, Segmento | 11 |
| B31 | Histórico de distribuição | `/admin/editorial/historico` | Filtros por período, pessoa, conteúdo, regra e situação (inclusive entregues); 20 por página; exportação CSV registrada | Distribuicao | 11 |

### Relacionamento (11)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| B32 | Automações | `/admin/automacoes` | Lista por grupo e status (`?status=`), último resultado, falhas, ações de ativar, pausar, desativar, arquivar e duplicar | Automação | 11 |
| B33N | Nova automação | `/admin/automacoes/nova` | Mesmo editor de B33, começa em rascunho (`criar`) | Automação | 11 |
| B33 | Editor de automação | `/admin/automacoes/:id` | Nome, objetivo, gatilho, prazo, público (segmento), canal, modelo, atraso, frequência, janela de horário, composição do público, versões; editar ativa exige `gerenciar` | Automação | 11 |
| B33M | Modelos de mensagem | `/admin/automacoes/modelos` | Lista por canal e status, com as automações que usam cada modelo e, nos modelos do WhatsApp enviados, a verificação da situação na Meta com qualidade, motivo da recusa e atalho para corrigir | ModeloMensagem | 11 |
| B33MN | Novo modelo de mensagem | `/admin/automacoes/modelos/novo` | Mesmo editor de B33ME, começa em rascunho | ModeloMensagem | 11 |
| B33ME | Editor de modelo de mensagem | `/admin/automacoes/modelos/:id` | Título ou assunto, texto, variáveis autorizadas, prévia com dados de exemplo, validação (travessão, variável, tamanho), dados da Meta (nome, idioma, categoria, cabeçalho, rodapé, botões, situação), envio do modelo do WhatsApp para a WABA (só com tudo salvo) e reenvio de um modelo recusado, e versões | ModeloMensagem | 11 |
| B34 | Execuções da automação | `/admin/automacoes/:id/execucoes` | Histórico, resultado e falhas (somente dados autorizados) | ExecucaoAutomacao | 11 |
| B34F | Fila e histórico de comunicações | `/admin/automacoes/fila` | Todos os itens com filtros por status, canal, automação e pessoa; processar a fila agora (`gerenciar`) com resumo | ExecucaoAutomacao | 11 |
| B35 | Notificações | `/admin/notificacoes` | Envio avulso para segmento ou todos: modelo, natureza (conta ou comercial), tela de destino, data e hora; entra na mesma fila | Automação, Notificação | 11 |
| B36 | Comunicações | `/admin/relacionamento` | Indicadores da fila com detalhamento, configuração dos canais, preferências por pessoa e registro de consentimentos (sem dados emocionais) | ConfiguracaoCanal, RegistroConsentimento, Segmento | 11 |
| B36S | Segmentos | `/admin/segmentos` | Segmentos dinâmicos (critérios do CRM) e estáticos (pessoas escolhidas), com contagem, edição e exclusão confirmada. Usados pelo PROMPT 11 | Segmento | 09 |

### Financeiro (21)

| ID | Tela | Rota proposta | Finalidade e funcionalidades | Dependências | Prompt |
|---|---|---|---|---|---|
| B37 | Central financeira | `/admin/financeiro` | 18 indicadores com definição, critério de data e detalhamento (vendas, contratado, receita bruta e líquida, pagamentos por situação, renovações, reativações, cancelamentos, reembolsos, estornos, contestações, a receber, liquidado, tarifas registradas, projeção), 9 gráficos com tabela e detalhamento, pontos de atenção, filtro de período | Pagamento, Venda | 12 |
| B38 | Todas as vendas | `/admin/financeiro/vendas` | Lista com identificador, assinante e número, plano e versão, duração, operação, data, valor final, forma, situação, vigência e origem; critério de data (contratação, pagamento, vencimento, liquidação), plano, forma, parcelamento, situação, operação, busca, ordenação, 20 por página, exportação CSV registrada | Venda | 12 |
| B39 | Venda | `/admin/financeiro/vendas/:id` | Resumo de valores, contratação e assinante, cobranças (cancelar a aberta), parcelas com tarifa estimada e registrada e liquidação, distribuição prevista pela regra guardada, reembolso (registrar e decidir), estornos e contestações, conciliação (análise e ajuste), transações e histórico; imprimir ou salvar em PDF | Venda, Transação, DistribuicaoFinanceira | 12 |
| B39T | Transações | `/admin/financeiro/transacoes` | 11 tipos em registros próprios com identificador interno; filtros por tipo, situação, forma e período; entradas e saídas somadas à parte dos informativos; exportação CSV registrada | Transação | 12 |
| B39P | Cobranças PIX | `/admin/financeiro/pix` | Criadas, pendentes, confirmadas, expiradas, canceladas e reembolsos relacionados; cancelar cobrança em aberto. Sem QR Code nem chave real | Pagamento | 12 |
| B39C | Cobranças no cartão | `/admin/financeiro/cartao` | À vista e parcelado, aprovadas, recusadas, parcelas, liquidações, estornos e contestações. Sem dado de cartão | Pagamento | 12 |
| B39R | Recorrência | `/admin/financeiro/recorrencia` | Assinante, plano, periodicidade, valor, próxima e última cobrança, situação da recorrência e da assinatura, histórico; previsão separada da receita | Assinatura, Pagamento | 12 |
| B39A | Contas a receber | `/admin/financeiro/a-receber` | Contratado, cobrado, confirmado, a liquidar, liquidado, previsto por recorrência e em disputa; parcelas pela data estimada de liquidação, com filtro de datas | Parcela, RegistroExterno | 12 |
| B39E | Reembolsos | `/admin/financeiro/reembolsos` | Pedidos com transação original, valores pedido e elegível, motivo, situação, responsável e decisão; registrar pedido e decidir (integral, parcial ou recusa) com justificativa | Pagamento, HistoricoFinanceiro | 12 |
| B39O | Estornos e contestações | `/admin/financeiro/ocorrencias` | Estornos e contestações informados pelo provedor, motivo, documentos, resultado (sem presumir decisão) e situação atual da assinatura | OcorrenciaFinanceira | 12 |
| B39K | Conciliação | `/admin/financeiro/conciliacao` | Contagem por situação (conciliado, pendente, divergência, registro ausente, em análise), diferença e motivo por venda, marcar em análise e registrar ajuste | RegistroExterno, AjusteFinanceiro | 12 |
| B39F | Tarifas | `/admin/financeiro/tarifas` | Estrutura com 7 tipos e versão dos parâmetros; estimadas e registradas por parcela; responsabilidade pendente | ParametrosFinanceiros | 12 |
| B39U | Cupons | `/admin/financeiro/cupons` | Código, descrição, tipo e valor, vigência, planos, limites, situação e versão; simulação por plano com a divisão; ativar só se compatível | Cupom | 12 |
| B40 | Distribuição financeira | `/admin/financeiro/distribuicao` | Painel do 365 (vendas, bruto, remuneração FloxHub, receita bruta e líquida, ajustes, divergências e, para quem abre a carteira, a receber, disponível, tarifas, transferido e saques), alertas e distribuição por venda com filtros | DistribuicaoSplit | 13 |
| B40V | Distribuição da venda | `/admin/financeiro/distribuicao/:id` | Regra guardada, divisão por parcela, tarifas por empresa, ajustes, itens da conciliação e lançamentos nas duas carteiras | DistribuicaoSplit, Lancamento | 13 |
| B40S | Simulador de split | `/admin/financeiro/simulador` | Valor, duração, forma, parcelas, desconto, tarifa e responsabilidade; viabilidade e divisão por parcela. Não grava nada | RegraSplit | 13 |
| B40C | Conciliação do split | `/admin/financeiro/conciliacao-split` | Venda a venda: bruto, confirmado, tarifas, distribuição prevista e registrada, líquidos, liquidações e extratos; conferência das carteiras | ConciliacaoSplit | 13 |
| B41 | Carteira | `/admin/financeiro/carteira` | Disponível, a receber, pendente, reservado, em processamento, transferido, tarifas e ajustes, calculados dos lançamentos; últimos lançamentos. Outra empresa: só leitura | Carteira | 13 |
| B42 | Extrato | `/admin/financeiro/extrato` | Lançamentos com saldo acumulado, filtros por período, tipo e situação; exportação com colunas escolhidas e registrada | Lancamento | 13 |
| B43 | Recebimentos futuros | `/admin/financeiro/recebimentos-futuros` | Parcelas a liquidar por data estimada, tarifa e reserva; antecipação só calculada | RecebimentoFuturo | 13 |
| B44 | Saques | `/admin/financeiro/saques` | Saques da carteira por situação | Saque | 13 |
| B44D | Saque | `/admin/financeiro/saques/:id` | Valor, conta de destino, situação e histórico do saque simulado | Saque | 13 |
| B45 | Solicitar saque | `/admin/financeiro/saques/novo` | Valor validado (saldo e limites), conta de destino autorizada, revisão com ciência e pedido idempotente (simulado) | Saque, Beneficiario | 13 |
| B46 | Relatórios | `/admin/relatorios` | 11 relatórios operacionais (base, ativas, expiradas, vencimentos, novos assinantes, renovações, cancelamentos, reativações, distribuição por plano, engajamento autorizado, atendimento) no PROMPT 09; 12 financeiros no PROMPT 12 (vendas por período e por plano, receita bruta, pagamentos, contas a receber, liquidações, renovações, cancelamentos, reembolsos, estornos e contestações, tarifas, conciliação), com aviso gerencial e impressão ou PDF | Vários | 09 e 12 |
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
| C02 | Painel Master | `/master` | Visão executiva (assinantes, assinaturas, vendas, receita contratada, remuneração FloxHub, conteúdos, automações, administradores, chamados, ocorrências, falhas, integrações) ligada às listas; situação operacional sem métricas inventadas; navegação global | Vários | 14 |
| C03 | Administradores | `/master/administradores` | Lista com busca, situação, funções, último acesso, ações liberadas e conflitos | FichaAdministrador | 14 |
| C04 | Administrador | `/master/administradores/:id` | Dados, funções, concessões e negações individuais, suspender, reativar, arquivar e restaurar com motivo, conflitos, permissões efetivas, histórico, operações recentes, visualizar como | FichaAdministrador, Permissão | 14 |
| C05 | Novo administrador | `/master/administradores/novo` | Convite com dados, departamento, funções e motivo (sem e-mail na demonstração) | FichaAdministrador | 14 |
| C06 | Funções e permissões | `/master/funcoes` | Funções dinâmicas com administradores, módulos e operações críticas; arquivadas sob filtro | Função | 14 |
| C06M | Matriz de permissões | `/master/permissoes` | Ambiente, área, módulo e ação por função, com escopo e operações críticas | Função | 14 |
| C06S | Simulador de permissões | `/master/permissoes/simulador` | Administrador ou combinação de funções: ações com motivo, menu, rotas, escopo financeiro, restrições e conflitos, sem gravar | Função, Permissão | 14 |
| C07 | Editor de função | `/master/funcoes/:id` | Matriz módulo × ação × escopo só com módulos delegáveis, motivo, duplicar, arquivar e reativar, administradores vinculados, histórico | Função, Permissão | 14 |
| C07N | Nova função | `/master/funcoes/nova` | Mesmo editor para criar | Função | 14 |
| C08 | Módulos da plataforma | `/master/modulos` | Catálogo de módulos, ações, escopos, se pode ser concedido e funções que usam. Ativar e desativar módulos inteiros para a Administração 365, com motivo, histórico e auditoria (PD-168) | Módulo | 14 |
| C09 | Usuários | `/master/usuarios` | Contas de assinantes e da equipe com busca, tipo, situação, último acesso, visualizar como, suspender, liberar, excluir (confirmação simples, Sim ou Cancelar) e atalho para plano ou função, sem dados íntimos | Usuário | 14 |
| C10 | Configurações gerais | `/master/configuracoes` | Parâmetros da plataforma, preferências operacionais com efeito (período padrão dos logs, aviso para a equipe) com motivo e histórico, onde fica cada configuração | ConfiguracaoOperacional | 14 |
| C10S | Segurança | `/master/configuracoes/seguranca` | O que é simulado hoje e o que a segunda fase exige, sem declarar segurança efetiva | | 14 |
| C11 | Integrações | `/master/integracoes` | Credenciais por serviço em abas horizontais, guardadas cifradas no banco, com origem, dica dos últimos 4 caracteres, histórico, motivo único por aba, salvar em lote (gravar e remover) e teste de conexão; campos só de escrita. Nas abas Asaas e Mercado Pago, endereço do webhook e eventos recomendados para configurar no provedor. Lista dos serviços previstos com finalidade e requisitos | Integração | 14 |
| C12 | Pagamentos (consolidado em C11) | `/master/integracoes` | Credenciais do Asaas e do Mercado Pago no cofre com teste de conexão, escolha do ambiente do Asaas (Sandbox ou Produção), endereço de webhook e eventos recomendados | CredencialIntegracao | 13, 14 |
| C13 | Canais de comunicação | `/master/integracoes/comunicacao` | Abas WhatsApp e E-mail, cada uma só com o conteúdo do seu canal: credenciais no cofre com teste de conexão (para o WhatsApp, também o endereço do webhook da Meta e os eventos, os modelos do WhatsApp com as regras da Meta (categoria, componentes, limites, situação e qualidade), a sincronização sob demanda com os modelos da WABA, a importação de um template como modelo local em rascunho com os parâmetros ligados às variáveis autorizadas, o envio de teste de um modelo para uma assinante) e os requisitos de consentimento do canal. No E-mail, um modelo escolhido pode ser enviado como e-mail de teste para um endereço | Integração | 14 |
| C14 | Beneficiários | `/master/financeiro/beneficiarios` | FloxHub e 365 Todo Santo Dia, situação cadastral e carteira | Beneficiario | 13 |
| C15 | Beneficiário | `/master/financeiro/beneficiarios/:id` | Razão social, CNPJ, responsável, carteira no gateway, conta bancária, PIX, administradores financeiros, histórico | Beneficiário | 13 |
| C16 | Regras de split | `/master/financeiro/regras` | Versões com vigência, valor por mês, responsabilidade pelas tarifas, motivo e situação (programada, vigente, encerrada) | RegraSplit | 13 |
| C17 | Nova versão de regra | `/master/financeiro/regras/nova` | Versão com início a partir de amanhã, valor por mês com prévia, tarifas e motivo; nunca retroativa | RegraSplit | 13 |
| C18 | Financeiro consolidado | `/master/financeiro` | Divisão prevista entre FloxHub e 365 pela regra de cada venda, alerta de venda abaixo do repasse, tarifas estimadas e registradas, a receber, retido por contestação e últimas alterações financeiras | Venda, HistoricoFinanceiro | 12 |
| C19 | Conciliação | `/master/financeiro/conciliacao` | Mesma tela de B39K, no ambiente do ADM Master | RegistroExterno | 12 |
| C20 | Todos os saques | `/master/financeiro/saques` | Saques das duas empresas, só consulta | Saque | 13 |
| C21 | Ocorrências financeiras | `/master/financeiro/ocorrencias` | Mesma tela de B39O; reembolsos em B39E | OcorrenciaFinanceira | 12 |
| C22 | Motor de distribuição | `/master/distribuicao` | Modo (híbrido, calendário, histórico), ordem de reutilização, alerta e horizonte, com motivo; versões; diagnóstico por número do assinante (só referências) | ConfiguracaoDistribuicao | 11 |
| C23 | Logs e auditoria | `/master/auditoria` | 19 categorias com contagem; filtros por pessoa, número, período, horário, categoria, módulo, ação, resultado, dispositivo, correlação, chamado e origem; exportação CSV e impressão registradas; período padrão das configurações | EventoAuditoria | 14 |
| C24 | Registro de auditoria | `/master/auditoria/:id` | Todos os campos do evento, exemplos identificados, registros relacionados pela correlação; sem edição | EventoAuditoria | 14 |
| C25 | Linha do tempo | `/master/auditoria/linha-do-tempo/:usuarioId` | Atividades de uma pessoa em ordem cronológica | EventoAuditoria | 14 |
| C26 | Exportações | `/master/auditoria/exportacoes` | Toda exportação e impressão de qualquer módulo, com responsável e filtros (CSV abre no Excel; PDF pela impressão) | EventoAuditoria | 14 |
| C27 | Monitoramento e infraestrutura | `/master/infraestrutura` | Versão, serviços simulados, falhas, negações, sincronização pendente, falhas de automação, divergências financeiras e do split, ocorrências por tipo; sem métricas de infraestrutura | Vários | 14 |
| C28 | Privacidade e LGPD | `/master/privacidade` | Pedidos de exclusão de conta, documentos legais vigentes, retenção em preparação (PD-167) | SolicitacaoExclusao | 14 |
| C29 | Minha conta Master | `/master/minha-conta` | Dados da conta, sessão atual, atalhos para senha e atividades, sair | Administrador | 14 |
| C30 | Sem permissão e não encontrado | `/master/*` | Estados de erro, com o acesso negado registrado na auditoria | | 14 |
| C31 | Central de suporte | `/master/suporte` | Buscar usuário por nome, e-mail ou número; diagnóstico: situação da assinatura, conteúdos disponibilizados, falhas de acesso, erros de reprodução, dispositivo, conexão, downloads e sincronização; atalhos para a funcionalidade administrativa de correção. **PROMPT 09:** fila "Com a FloxHub", prévia somente leitura do que um assinante vê e das permissões efetivas de um administrador, registradas na auditoria | Usuário, Assinatura, Log, Diagnóstico | 09, 14 |
| C32 | Sessão de suporte (visualizar como) | `/master/suporte/sessao/:id` | Telas reais do aplicativo ou da Administração 365 num quadro, identidade de leitura sem senha, faixa fixa, largura celular, tablet ou computador, conteúdo privado bloqueado na origem, nada gravado; encerrar volta ao ADM Master; início e fim na auditoria | SessaoSuporte | 14 |

---

## Correspondência editorial: tela do assinante, conteúdo dinâmico e módulo responsável

Diretriz permanente de 06/12/2026 (RF-321). Toda área alimentada editorialmente tem gestão administrativa: cadastrar, editar, organizar, programar, publicar, despublicar e arquivar, sem alterar o código. A Central editorial (RF-322, B14, B14A e B28; distribuição em B29) acompanha cada linha: cadastrado, publicado, programado, incompleto, ausente e necessidade de produção. Módulos conforme `src/config/modulos.ts`.

| Telas do assinante | Conteúdo dinâmico | Módulo administrativo | Prompt da gestão |
|---|---|---|---|
| A16 a A19 Hoje | Áudio do dia, mensagens de acolhimento, pergunta do dia, avisos | `audios_diarios` (B13), `areas_app` (B13H), `distribuicao`, `notificacoes` | 10, 11 |
| A20 a A26 Meu minuto com Deus | Evangelho do dia, orações, exame de consciência, retiros | `areas_app` (B16, B16E), `conteudos`, `jornadas`, `categorias` | 10 |
| A27 a A29 Bem estar | Áudios, exercícios, leituras, treinamentos | `areas_app` (B17), `conteudos`, `jornadas`, `categorias` | 10 |
| A30 a A32 Conteúdo comum | Player, leitura, materiais, legendas | `conteudos` (B15), `midias` (B16M) | 10 |
| A33 a A37 Meu Diário | Perguntas sugeridas e sua programação (nunca as respostas) | `perguntas_diario` (B26) | 10 |
| A38 a A47 Meu Planner | Modelos e categorias de metas | `modelos_planner` (B27) | 10 |
| A48, A49 Preciso de uma Pausa | Categorias de acolhimento e pausas guiadas | `areas_app` (B17P), `conteudos`, `categorias` | 10 |
| A50 a A53 Escola da Vida | Séries, cursos, módulos e aulas | `jornadas` (B19, B20), `areas_app` (B18), `conteudos` | 10 |
| A54 a A59 Explorar e Travessias | Vitrine, Travessias, retiros, bibliotecas, categorias | `areas_app` (B18X), `jornadas` (B21), `conteudos`, `categorias` | 10 |
| A65 a A73 Assinatura, planos e pagamentos | Planos (nome, descrição, valor, duração, cobrança, métodos, parcelas, benefícios, condições de renovação, status comercial, versão), cancelamentos, reembolsos e comprovantes. Na Fase 1 em `src/mocks/dados.ts` e `src/config/comercial.ts` | `planos`, `assinaturas`, `financeiro` | 09, 12 |
| A74 Preferências de notificações | Categorias, canais e textos de finalidade. Na Fase 1 em `src/features/perfil/preferencias.ts` | `notificacoes`, `automacoes` | 11 |
| A17, A74 Notificações | Avisos e campanhas | `notificacoes`, `marketing`, `automacoes` | 11 |
| A12, A13 Ajuda com o aplicativo | Canais de suporte (cadastrados em B27I e lidos pelo app) e tópicos de ajuda (em `src/features/ajuda/topicos.ts`, edição pela equipe em PD-140) | `institucional`, `suporte` | 09, 10 |
| A10 Tutorial | Textos das etapas e narrações gravadas. Na Fase 1 em `src/features/tutorial/`; situação em B27I, edição pela equipe em PD-140 | `institucional` | 10 (preparado) |
| A14, A15 Termos e privacidade | Versões vigentes dos documentos legais | `governanca` (C10, C28, exclusivo do Master) | 14 |
| A02 Boas-vindas | Frase-conceito e pilares | Fixo de marca, alteração só com autorização da responsável | não se aplica |

Desde o PROMPT 10, as linhas com prompt 10 leem a base editorial compartilhada (DT-074): o que a equipe salva aparece no app pelas mesmas leituras. Tutorial e tópicos de ajuda seguem em código, com a situação visível em B27I (PD-140). Na Fase 1 a base fica no navegador de quem edita (PD-142).

