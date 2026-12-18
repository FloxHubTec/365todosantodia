# Inventário de telas e rotas da Fase 1

Gerado em 08/12/2026 a partir do catálogo vivo `src/config/rotas.ts` (PROMPT 16, seção 3). Finalidade e funcionalidades de cada tela: [MAPA_DE_TELAS.md](MAPA_DE_TELAS.md), pelo identificador. Origem dos dados: sempre os serviços de `src/services`, sobre os adaptadores simulados (ARQUITETURA seção 2). Cobertura procurada nos arquivos de teste: "tela" conta os arquivos do Vitest que abrem a rota; "visual" é a revisão em 5 larguras e contraste no Chrome; "axe" é a verificação automática de acessibilidade; "PWA" é o teste no build de produção. A situação "fundacao" indica tela criada na fundação e mantida, já em uso.

Nenhuma rota sem implementação, nenhuma tela duplicada e nenhuma funcionalidade inacessível pelo catálogo foram encontradas. As seis rotas que antes não eram abertas por endereço em teste (A08, A20C, A50T, B10N, B47H, C32) ganharam teste em `src/routes/prompt16.auditoria.test.tsx`.

## Resumo por ambiente

| Ambiente | Rotas no catálogo | Implementadas | Sem teste automático |
|---|---|---|---|
| Público | 16 | 16 | 0 |
| Assinante | 79 | 79 | 0 |
| Administração 365 | 90 | 90 | 0 |
| ADM Master | 34 | 34 | 0 |
| Desenvolvimento | 1 | 1 | 0 |

Rotas sem teste automático: nenhuma.

## Rotas

| ID | Ambiente | Rota | Tela | Permissão | Prompt | Situação | Testes | Sem internet |
|---|---|---|---|---|---|---|---|---|
| A01 | Público | `/` | Abertura | sessão do ambiente | 04 | fundacao | tela (2), visual, PWA | Abre sem internet; entrar e cadastrar pedem conexão |
| A02 | Público | `/boas-vindas` | Boas-vindas | sessão do ambiente | 04 | fundacao | tela (2), visual, axe | Abre sem internet; entrar e cadastrar pedem conexão |
| A03 | Público | `/entrar` | Entrar | sessão do ambiente | 04 | fundacao | tela (4), visual, axe | Abre sem internet; entrar e cadastrar pedem conexão |
| A04 | Público | `/cadastro` | Criar conta | sessão do ambiente | 04 | fundacao | tela (2), visual, axe | Abre sem internet; entrar e cadastrar pedem conexão |
| A05 | Público | `/cadastro/foto` | Foto do perfil no cadastro | sessão do ambiente | 04 | fundacao | tela (1) | Abre sem internet; entrar e cadastrar pedem conexão |
| A06 | Público | `/cadastro` | Termos e privacidade (etapa do cadastro) | sessão do ambiente | 04 | fundacao | tela (2), visual, axe | Abre sem internet; entrar e cadastrar pedem conexão |
| A07 | Público | `/recuperar-senha` | Recuperar senha | sessão do ambiente | 04 | fundacao | tela (2), visual, axe | Abre sem internet; entrar e cadastrar pedem conexão |
| A08 | Público | `/redefinir-senha` | Criar nova senha | sessão do ambiente | 04 | fundacao | tela (1) | Abre sem internet; entrar e cadastrar pedem conexão |
| A09 | Público | `/recuperar-acesso` | Recuperar acesso | sessão do ambiente | 04 | fundacao | tela (1), axe | Abre sem internet; entrar e cadastrar pedem conexão |
| A10 | Público | `/tutorial` | Conheça o aplicativo | sessão do ambiente | 04 | fundacao | tela (2), visual, axe | Abre sem internet; entrar e cadastrar pedem conexão |
| A11 | Público | `/instalar` | Instalar no celular | sessão do ambiente | 15 | implementada | tela (1), visual, axe | Abre sem internet; entrar e cadastrar pedem conexão |
| A12 | Público | `/ajuda` | Ajuda com o aplicativo | sessão do ambiente | 04 | fundacao | tela (4), visual, axe | Abre sem internet; entrar e cadastrar pedem conexão |
| A13 | Público | `/ajuda/:topico` | Tópico de ajuda | sessão do ambiente | 04 | fundacao | tela (3), visual, axe | Abre sem internet; entrar e cadastrar pedem conexão |
| A75P | Público | `/visualizacao` | Ajustar visualização (antes de entrar) | sessão do ambiente | 04 | fundacao | tela (1), axe | Abre sem internet; entrar e cadastrar pedem conexão |
| A14 | Público | `/termos` | Termos de uso | sessão do ambiente | 04 | fundacao | tela (1), visual, axe | Abre sem internet; entrar e cadastrar pedem conexão |
| A15 | Público | `/privacidade` | Política de privacidade | sessão do ambiente | 04 | fundacao | tela (1), axe | Abre sem internet; entrar e cadastrar pedem conexão |
| A16 | Assinante | `/app/hoje` | Hoje | sessão do ambiente | 05 | implementada | tela (14), visual, axe, PWA | Abre sem internet; conteúdo só se baixado |
| A17 | Assinante | `/app/avisos` | Avisos | sessão do ambiente | 05 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A18 | Assinante | `/app/ouvir/:conteudoId` | Player | sessão do ambiente | 05 | implementada | tela (3), visual, axe, PWA | Abre sem internet; conteúdo só se baixado |
| A20 | Assinante | `/app/espiritualidade` | Minha Espiritualidade | sessão do ambiente | 05 | implementada | tela (1), visual, axe | Abre sem internet; conteúdo só se baixado |
| A21 | Assinante | `/app/espiritualidade/evangelho` | Evangelho do dia | sessão do ambiente | 05 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A22 | Assinante | `/app/espiritualidade/oracao/:momento` | Oração | sessão do ambiente | 05 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A23 | Assinante | `/app/espiritualidade/exame` | Exame de consciência | sessão do ambiente | 05 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A24 | Assinante | `/app/espiritualidade/retiros` | Retiros digitais | sessão do ambiente | 05 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A25 | Assinante | `/app/espiritualidade/retiros/:slug` | Retiro | sessão do ambiente | 05 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A26 | Assinante | `/app/espiritualidade/historico` | Minhas práticas | sessão do ambiente | 05 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A20C | Assinante | `/app/espiritualidade/categoria/:slug` | Categoria de espiritualidade | sessão do ambiente | 05 | implementada | tela (1) | Abre sem internet; conteúdo só se baixado |
| A27 | Assinante | `/app/mente` | Minha Mente | sessão do ambiente | 05 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A28 | Assinante | `/app/mente/:slug` | Categoria de Minha Mente | sessão do ambiente | 05 | implementada | tela (1), visual, axe | Abre sem internet; conteúdo só se baixado |
| A29 | Assinante | `/app/mente/treinamentos/:slug` | Treinamento | sessão do ambiente | 05 | implementada | tela (1), visual, axe | Abre sem internet; conteúdo só se baixado |
| A30 | Assinante | `/app/conteudo/:id` | Conteúdo | sessão do ambiente | 05 | implementada | tela (4), visual, axe | Abre sem internet; conteúdo só se baixado |
| A48 | Assinante | `/app/pausa` | Preciso de uma Pausa | sessão do ambiente | 05 | implementada | tela (4), visual, axe | Abre sem internet; conteúdo só se baixado |
| A49 | Assinante | `/app/pausa/:slug` | Pausa por tema | sessão do ambiente | 05 | implementada | tela (1), visual, axe | Abre sem internet; conteúdo só se baixado |
| A48A | Assinante | `/app/apoio` | Quando procurar ajuda | sessão do ambiente | 05 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A31 | Assinante | `/app/conteudo/:id/ler` | Leitura | sessão do ambiente | 06 | implementada | tela (4), visual, axe | Abre sem internet; conteúdo só se baixado |
| A50 | Assinante | `/app/escola` | Escola da Vida | sessão do ambiente | 06 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A50T | Assinante | `/app/escola/tema/:slug` | Tema da Escola da Vida | sessão do ambiente | 06 | implementada | tela (1) | Abre sem internet; conteúdo só se baixado |
| A51 | Assinante | `/app/escola/series/:slug` | Série | sessão do ambiente | 06 | implementada | tela (3), visual, axe | Abre sem internet; conteúdo só se baixado |
| A52 | Assinante | `/app/escola/aulas/:etapaId` | Aula | sessão do ambiente | 06 | implementada | tela (4), visual, axe | Abre sem internet; conteúdo só se baixado |
| A53 | Assinante | `/app/escola/progresso` | Meu progresso na Escola | sessão do ambiente | 06 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A54 | Assinante | `/app/explorar` | Explorar | sessão do ambiente | 06 | implementada | tela (5), visual, axe | Abre sem internet; conteúdo só se baixado |
| A54T | Assinante | `/app/explorar/tema/:slug` | Tema do Explorar | sessão do ambiente | 06 | implementada | tela (1), visual, axe | Abre sem internet; conteúdo só se baixado |
| A55 | Assinante | `/app/explorar/busca` | Resultados da busca | sessão do ambiente | 06 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A56 | Assinante | `/app/explorar/biblioteca/:tipo` | Biblioteca | sessão do ambiente | 06 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A57 | Assinante | `/app/travessias` | Travessias | sessão do ambiente | 06 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A58 | Assinante | `/app/travessias/:slug` | Travessia | sessão do ambiente | 06 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A59 | Assinante | `/app/travessias/:slug/etapa/:numero` | Etapa da travessia | sessão do ambiente | 06 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A25E | Assinante | `/app/espiritualidade/retiros/:slug/etapa/:numero` | Etapa do retiro | sessão do ambiente | 06 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A33 | Assinante | `/app/diario` | Meu Diário | sessão do ambiente | 07 | implementada | tela (4), visual, axe, PWA | Abre sem internet; conteúdo só se baixado |
| A34 | Assinante | `/app/diario/escrever` | Escrever | sessão do ambiente | 07 | implementada | tela (2), visual, axe, PWA | Abre sem internet; conteúdo só se baixado |
| A34E | Assinante | `/app/diario/:id/editar` | Editar anotação | sessão do ambiente | 07 | implementada | tela (2), visual, axe, PWA | Abre sem internet; conteúdo só se baixado |
| A35 | Assinante | `/app/diario/:id` | Registro do diário | sessão do ambiente | 07 | implementada | tela (2), visual, axe, PWA | Abre sem internet; conteúdo só se baixado |
| A35R | Assinante | `/app/diario/reflexoes` | Minhas reflexões | sessão do ambiente | 07 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A36 | Assinante | `/app/diario/calendario` | Calendário emocional | sessão do ambiente | 07 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A37 | Assinante | `/app/diario/exportar` | Exportar meus registros | sessão do ambiente | 07 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A33P | Assinante | `/app/diario/privacidade` | Como seus registros são guardados | sessão do ambiente | 07 | implementada | tela (1), axe | Abre sem internet; conteúdo só se baixado |
| A33F | Assinante | `/app/diario/favoritos` | Favoritos do diário | sessão do ambiente | 07 | implementada | tela (1), axe | Abre sem internet; conteúdo só se baixado |
| A38 | Assinante | `/app/planner` | Meu Planner (meu dia) | sessão do ambiente | 07 | implementada | tela (3), visual, axe, PWA | Abre sem internet; conteúdo só se baixado |
| A39 | Assinante | `/app/planner/semana` | Minha semana | sessão do ambiente | 07 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A40 | Assinante | `/app/planner/mes` | Meu mês | sessão do ambiente | 07 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A41L | Assinante | `/app/planner/tarefas` | Minhas tarefas | sessão do ambiente | 07 | implementada | tela (1), axe | Abre sem internet; conteúdo só se baixado |
| A41 | Assinante | `/app/planner/tarefas/:id` | Tarefa | sessão do ambiente | 07 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A42 | Assinante | `/app/planner/metas` | Minhas metas | sessão do ambiente | 07 | implementada | tela (1), visual, axe | Abre sem internet; conteúdo só se baixado |
| A43 | Assinante | `/app/planner/metas/:id` | Meta | sessão do ambiente | 07 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A44 | Assinante | `/app/planner/habitos` | Meus hábitos | sessão do ambiente | 07 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A45 | Assinante | `/app/planner/gratidao` | Minha gratidão | sessão do ambiente | 07 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A46 | Assinante | `/app/planner/lembretes` | Meus lembretes | sessão do ambiente | 07 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A47 | Assinante | `/app/planner/historico` | Histórico de atividades | sessão do ambiente | 07 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A47M | Assinante | `/app/planner/modelos` | Modelos de planejamento | sessão do ambiente | 07 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A60 | Assinante | `/app/perfil` | Meu Perfil | sessão do ambiente | 08 | implementada | tela (6), visual, axe | Abre sem internet; conteúdo só se baixado |
| A61 | Assinante | `/app/perfil/editar` | Editar meus dados | sessão do ambiente | 08 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A61F | Assinante | `/app/perfil/foto` | Minha foto | sessão do ambiente | 04 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A62 | Assinante | `/app/perfil/jornada` | Minha Jornada 365 | sessão do ambiente | 08 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A62P | Assinante | `/app/perfil/progresso` | Meu progresso | sessão do ambiente | 08 | implementada | tela (1), visual, axe | Abre sem internet; conteúdo só se baixado |
| A62H | Assinante | `/app/perfil/historico` | Meu histórico | sessão do ambiente | 08 | implementada | tela (1), visual, axe | Abre sem internet; conteúdo só se baixado |
| A63 | Assinante | `/app/perfil/favoritos` | Meus favoritos | sessão do ambiente | 08 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A64 | Assinante | `/app/perfil/downloads` | Meus downloads | sessão do ambiente | 08 | implementada | tela (2), visual, axe, PWA | Abre sem internet; conteúdo só se baixado |
| A79 | Assinante | `/app/sem-internet` | Sem internet | sessão do ambiente | 15 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A65 | Assinante | `/app/perfil/assinatura` | Minha assinatura | sessão do ambiente | 08 | implementada | tela (5), visual, axe | Abre sem internet; conteúdo só se baixado |
| A65R | Assinante | `/app/perfil/assinatura/renovacao` | Gerenciar renovação | sessão do ambiente | 08 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A66 | Assinante | `/app/planos` | Planos | sessão do ambiente | 08 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A67 | Assinante | `/app/checkout/:planoId` | Pagamento | sessão do ambiente | 08 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A68 | Assinante | `/app/checkout/:pedidoId/pix` | Pagar com PIX | sessão do ambiente | 08 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A69 | Assinante | `/app/checkout/:pedidoId/cartao` | Pagar com cartão | sessão do ambiente | 08 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A70 | Assinante | `/app/checkout/:pedidoId/resultado` | Resultado do pagamento | sessão do ambiente | 08 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A71 | Assinante | `/app/perfil/assinatura/cancelar` | Cancelar assinatura | sessão do ambiente | 08 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A72 | Assinante | `/app/perfil/pagamentos` | Meus pagamentos | sessão do ambiente | 08 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A73 | Assinante | `/app/perfil/pagamentos/:id` | Comprovante | sessão do ambiente | 08 | implementada | tela (3), visual, axe | Abre sem internet; conteúdo só se baixado |
| A73R | Assinante | `/app/perfil/pagamentos/:id/reembolso` | Pedir reembolso | sessão do ambiente | 08 | implementada | tela (3), visual, axe | Abre sem internet; conteúdo só se baixado |
| A74 | Assinante | `/app/perfil/notificacoes` | Preferências de notificações | sessão do ambiente | 08 | implementada | tela (3), visual, axe | Abre sem internet; conteúdo só se baixado |
| A75 | Assinante | `/app/perfil/visualizacao` | Ajustar visualização | sessão do ambiente | 03 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A76 | Assinante | `/app/perfil/seguranca` | Segurança e privacidade | sessão do ambiente | 08 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A82 | Assinante | `/app/ajuda/pedido` | Pedir ajuda com o aplicativo | sessão do ambiente | 09 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A83 | Assinante | `/app/ajuda/pedidos` | Meus pedidos de ajuda | sessão do ambiente | 09 | implementada | tela (2), visual, axe | Abre sem internet; conteúdo só se baixado |
| A84 | Assinante | `/app/ajuda/pedidos/:id` | Pedido de ajuda | sessão do ambiente | 09 | implementada | tela (1), visual | Abre sem internet; conteúdo só se baixado |
| B04 | Administração 365 | `/admin` | Dashboard | dashboard:implementada | 09 | implementada | tela (5), visual, axe | Abre com aviso de dados deste aparelho |
| B04E | Administração 365 | `/admin/engajamento` | Engajamento | engajamento:implementada | 09 | implementada | tela (1), visual, axe | Abre com aviso de dados deste aparelho |
| B05 | Administração 365 | `/admin/assinantes` | Todos os assinantes | assinantes:implementada | 09 | implementada | tela (4), visual, axe | Abre com aviso de dados deste aparelho |
| B06 | Administração 365 | `/admin/assinantes/:id` | Ficha do assinante | crm:implementada | 09 | implementada | tela (1), visual, axe | Abre com aviso de dados deste aparelho |
| B08 | Administração 365 | `/admin/crm` | CRM | crm:implementada | 09 | implementada | tela (1), visual, axe | Abre com aviso de dados deste aparelho |
| B09 | Administração 365 | `/admin/planos` | Planos | planos:implementada | 09 | implementada | tela (1), visual, axe | Abre com aviso de dados deste aparelho |
| B10N | Administração 365 | `/admin/planos/novo` | Novo plano | planos:implementada | 09 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| B10 | Administração 365 | `/admin/planos/:id` | Editar plano | planos:implementada | 09 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B11 | Administração 365 | `/admin/assinaturas` | Assinaturas | assinaturas:implementada | 09 | implementada | tela (1), visual, axe | Abre com aviso de dados deste aparelho |
| B11V | Administração 365 | `/admin/assinaturas/vencimentos` | Vencimentos | assinaturas:implementada | 09 | implementada | tela (1), visual, axe | Abre com aviso de dados deste aparelho |
| B11R | Administração 365 | `/admin/assinaturas/renovacoes` | Renovações | assinaturas:implementada | 09 | implementada | tela (1), visual, axe | Abre com aviso de dados deste aparelho |
| B11C | Administração 365 | `/admin/assinaturas/cancelamentos` | Cancelamentos | assinaturas:implementada | 09 | implementada | tela (1), visual, axe | Abre com aviso de dados deste aparelho |
| B12 | Administração 365 | `/admin/acessos` | Gestão de acessos | acessos:implementada | 09 | implementada | tela (1), visual, axe | Abre com aviso de dados deste aparelho |
| B12D | Administração 365 | `/admin/acessos/:id` | Acesso do assinante | acessos:implementada | 09 | implementada | tela (1), visual, axe | Abre com aviso de dados deste aparelho |
| B14 | Administração 365 | `/admin/conteudos` | Central editorial | editorial:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B14A | Administração 365 | `/admin/conteudos/alimentacao` | Alimentação do aplicativo | editorial:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B14N | Administração 365 | `/admin/conteudos/pendencias` | Pendências editoriais | editorial:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B14L | Administração 365 | `/admin/conteudos/lista` | Biblioteca de conteúdos | conteudos:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B15N | Administração 365 | `/admin/conteudos/novo` | Novo conteúdo | conteudos:criar | 10 | implementada | tela (2), axe | Abre com aviso de dados deste aparelho |
| B15 | Administração 365 | `/admin/conteudos/:id` | Editor de conteúdo | conteudos:implementada | 10 | implementada | tela (3), visual, axe | Abre com aviso de dados deste aparelho |
| B16M | Administração 365 | `/admin/midias` | Biblioteca de mídias | midias:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B16D | Administração 365 | `/admin/midias/:id` | Ficha da mídia | midias:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B19 | Administração 365 | `/admin/series` | Séries e aulas | jornadas:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B21 | Administração 365 | `/admin/travessias` | Travessias e retiros | jornadas:implementada | 10 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| B23 | Administração 365 | `/admin/retiros` | Retiros | jornadas:implementada | 10 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| B20N | Administração 365 | `/admin/jornadas/nova` | Nova coleção | jornadas:criar | 10 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| B20 | Administração 365 | `/admin/jornadas/:id` | Editor de coleção | jornadas:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B25 | Administração 365 | `/admin/categorias` | Categorias | categorias:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B25A | Administração 365 | `/admin/autores` | Autores | autores:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B28 | Administração 365 | `/admin/editorial/calendario` | Calendário editorial | editorial:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B15P | Administração 365 | `/admin/previa` | Pré-visualização | conteudos:previsualizar | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B29 | Administração 365 | `/admin/editorial/central` | Central de distribuição | distribuicao:implementada | 11 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B30 | Administração 365 | `/admin/editorial/previa` | Simular distribuição | distribuicao:implementada | 11 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B31 | Administração 365 | `/admin/editorial/historico` | Histórico de distribuição | distribuicao:implementada | 11 | implementada | tela (3), visual, axe | Abre com aviso de dados deste aparelho |
| B13H | Administração 365 | `/admin/hoje` | Tela Hoje | areas_app:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B13 | Administração 365 | `/admin/conteudos/audios-diarios` | Áudios diários | audios_diarios:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B16E | Administração 365 | `/admin/evangelho` | Evangelho do dia | areas_app:implementada | 10 | implementada | tela (3), visual, axe | Abre com aviso de dados deste aparelho |
| B16 | Administração 365 | `/admin/modulos/espiritualidade` | Minha Espiritualidade | areas_app:implementada | 10 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| B17 | Administração 365 | `/admin/modulos/mente` | Minha Mente | areas_app:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B17P | Administração 365 | `/admin/modulos/pausa` | Preciso de uma Pausa | areas_app:implementada | 10 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| B18 | Administração 365 | `/admin/modulos/escola` | Escola da Vida | areas_app:implementada | 10 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| B18X | Administração 365 | `/admin/explorar` | Explorar | areas_app:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B26 | Administração 365 | `/admin/diario/perguntas` | Perguntas do diário | perguntas_diario:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B26N | Administração 365 | `/admin/diario/perguntas/nova` | Nova pergunta | perguntas_diario:criar | 10 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| B26E | Administração 365 | `/admin/diario/perguntas/:id` | Editor de pergunta | perguntas_diario:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B27 | Administração 365 | `/admin/planner/modelos` | Modelos do planner | modelos_planner:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B27N | Administração 365 | `/admin/planner/modelos/novo` | Novo modelo | modelos_planner:criar | 10 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| B27E | Administração 365 | `/admin/planner/modelos/:id` | Editor de modelo | modelos_planner:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B27I | Administração 365 | `/admin/institucional` | Institucional | institucional:implementada | 10 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B36S | Administração 365 | `/admin/segmentos` | Segmentos | segmentos:implementada | 09 | implementada | tela (1), visual, axe | Abre com aviso de dados deste aparelho |
| B32 | Administração 365 | `/admin/automacoes` | Automações | automacoes:implementada | 11 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B33N | Administração 365 | `/admin/automacoes/nova` | Nova automação | automacoes:criar | 11 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| B33 | Administração 365 | `/admin/automacoes/:id` | Editor de automação | automacoes:implementada | 11 | implementada | tela (3), visual, axe | Abre com aviso de dados deste aparelho |
| B34 | Administração 365 | `/admin/automacoes/:id/execucoes` | Execuções da automação | automacoes:implementada | 11 | implementada | tela (3), visual, axe | Abre com aviso de dados deste aparelho |
| B34F | Administração 365 | `/admin/automacoes/fila` | Fila e histórico de comunicações | automacoes:implementada | 11 | implementada | tela (3), visual, axe | Abre com aviso de dados deste aparelho |
| B33M | Administração 365 | `/admin/automacoes/modelos` | Modelos de mensagem | automacoes:implementada | 11 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B33MN | Administração 365 | `/admin/automacoes/modelos/novo` | Novo modelo de mensagem | automacoes:criar | 11 | implementada | tela (2), axe | Abre com aviso de dados deste aparelho |
| B33ME | Administração 365 | `/admin/automacoes/modelos/:id` | Editor de modelo de mensagem | automacoes:implementada | 11 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B35 | Administração 365 | `/admin/notificacoes` | Notificações | notificacoes:implementada | 11 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B36 | Administração 365 | `/admin/relacionamento` | Comunicações | marketing:implementada | 11 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B37 | Administração 365 | `/admin/financeiro` | Central financeira | financeiro:implementada | 12 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B38 | Administração 365 | `/admin/financeiro/vendas` | Todas as vendas | vendas:implementada | 12 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B39 | Administração 365 | `/admin/financeiro/vendas/:id` | Venda | vendas:implementada | 12 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B39T | Administração 365 | `/admin/financeiro/transacoes` | Transações | transacoes:implementada | 12 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B39P | Administração 365 | `/admin/financeiro/pix` | Cobranças PIX | transacoes:implementada | 12 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B39C | Administração 365 | `/admin/financeiro/cartao` | Cobranças no cartão | transacoes:implementada | 12 | implementada | tela (1), visual | Abre com aviso de dados deste aparelho |
| B39R | Administração 365 | `/admin/financeiro/recorrencia` | Recorrência | recebimentos:implementada | 12 | implementada | tela (1), visual | Abre com aviso de dados deste aparelho |
| B39A | Administração 365 | `/admin/financeiro/a-receber` | Contas a receber | recebimentos:implementada | 12 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B39E | Administração 365 | `/admin/financeiro/reembolsos` | Reembolsos | reembolsos:implementada | 12 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B39O | Administração 365 | `/admin/financeiro/ocorrencias` | Estornos e contestações | transacoes:implementada | 12 | implementada | tela (1), visual | Abre com aviso de dados deste aparelho |
| B39K | Administração 365 | `/admin/financeiro/conciliacao` | Conciliação | conciliacao:implementada | 12 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B39F | Administração 365 | `/admin/financeiro/tarifas` | Tarifas | tarifas:implementada | 12 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B39U | Administração 365 | `/admin/financeiro/cupons` | Cupons | cupons:implementada | 12 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B40 | Administração 365 | `/admin/financeiro/distribuicao` | Distribuição financeira | distribuicao_financeira:implementada | 13 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B40V | Administração 365 | `/admin/financeiro/distribuicao/:id` | Distribuição da venda | distribuicao_financeira:implementada | 13 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B40S | Administração 365 | `/admin/financeiro/simulador` | Simulador de split | distribuicao_financeira:implementada | 13 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B40C | Administração 365 | `/admin/financeiro/conciliacao-split` | Conciliação do split | distribuicao_financeira:implementada | 13 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B41 | Administração 365 | `/admin/financeiro/carteira` | Carteira | carteira:implementada | 13 | implementada | tela (3), visual, axe, PWA | Abre com aviso de dados deste aparelho |
| B42 | Administração 365 | `/admin/financeiro/extrato` | Extrato | carteira:implementada | 13 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B43 | Administração 365 | `/admin/financeiro/recebimentos-futuros` | Recebimentos futuros | carteira:implementada | 13 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B44 | Administração 365 | `/admin/financeiro/saques` | Saques | carteira:implementada | 13 | implementada | tela (1), visual | Abre com aviso de dados deste aparelho |
| B44D | Administração 365 | `/admin/financeiro/saques/:id` | Saque | carteira:implementada | 13 | implementada | tela (3), visual, axe | Abre com aviso de dados deste aparelho |
| B45 | Administração 365 | `/admin/financeiro/saques/novo` | Solicitar saque | saques:criar | 13 | implementada | tela (3), visual, axe | Abre com aviso de dados deste aparelho |
| B46 | Administração 365 | `/admin/relatorios` | Relatórios | relatorios:implementada | 09 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B46D | Administração 365 | `/admin/relatorios/:tipo` | Relatório | relatorios:implementada | 09 | implementada | tela (1), visual, axe | Abre com aviso de dados deste aparelho |
| B47 | Administração 365 | `/admin/suporte` | Central de suporte | suporte:implementada | 09 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B47S | Administração 365 | `/admin/suporte/solicitacoes` | Solicitações | suporte:implementada | 09 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| B47H | Administração 365 | `/admin/suporte/historico` | Histórico de atendimentos | suporte:implementada | 09 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| B48 | Administração 365 | `/admin/suporte/:id` | Pedido de ajuda | suporte:implementada | 09 | implementada | tela (3), visual, axe | Abre com aviso de dados deste aparelho |
| B51 | Administração 365 | `/admin/busca` | Busca no painel | sessão do ambiente | 09 | implementada | tela (1), visual, axe | Abre com aviso de dados deste aparelho |
| C02 | ADM Master | `/master` | Painel Master | sessão do ambiente | 14 | implementada | tela (3), visual, axe | Abre com aviso de dados deste aparelho |
| C18 | ADM Master | `/master/financeiro` | Financeiro consolidado | split:implementada | 12 | implementada | tela (2), visual, axe, PWA | Abre com aviso de dados deste aparelho |
| C19 | ADM Master | `/master/financeiro/conciliacao` | Conciliação | conciliacao:implementada | 12 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| C21 | ADM Master | `/master/financeiro/ocorrencias` | Ocorrências financeiras | transacoes:implementada | 12 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| C20 | ADM Master | `/master/financeiro/saques` | Todos os saques | split:implementada | 13 | implementada | tela (1), visual | Abre com aviso de dados deste aparelho |
| C14 | ADM Master | `/master/financeiro/beneficiarios` | Beneficiários | split:implementada | 13 | implementada | tela (1), visual | Abre com aviso de dados deste aparelho |
| C15 | ADM Master | `/master/financeiro/beneficiarios/:id` | Beneficiário | split:implementada | 13 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C16 | ADM Master | `/master/financeiro/regras` | Regras de split | split:implementada | 13 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C17 | ADM Master | `/master/financeiro/regras/nova` | Nova versão de regra | split:criar | 13 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C22 | ADM Master | `/master/distribuicao` | Motor de distribuição | config_distribuicao:implementada | 11 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C03 | ADM Master | `/master/administradores` | Administradores | governanca:implementada | 14 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C05 | ADM Master | `/master/administradores/novo` | Novo administrador | governanca:criar | 14 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C04 | ADM Master | `/master/administradores/:id` | Administrador | governanca:implementada | 14 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C09 | ADM Master | `/master/usuarios` | Usuários | governanca:implementada | 14 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C06 | ADM Master | `/master/funcoes` | Funções e permissões | governanca:implementada | 14 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C07N | ADM Master | `/master/funcoes/nova` | Nova função | governanca:criar | 14 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| C07 | ADM Master | `/master/funcoes/:id` | Editor de função | governanca:implementada | 14 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C06M | ADM Master | `/master/permissoes` | Matriz de permissões | governanca:implementada | 14 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C06S | ADM Master | `/master/permissoes/simulador` | Simulador de permissões | governanca:implementada | 14 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C08 | ADM Master | `/master/modulos` | Módulos da plataforma | governanca:implementada | 14 | implementada | tela (1), visual | Abre com aviso de dados deste aparelho |
| C31 | ADM Master | `/master/suporte` | Central de suporte técnico | sessão do ambiente | 09 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C32 | ADM Master | `/master/suporte/sessao/:id` | Sessão de suporte | sessão do ambiente | 14 | implementada | tela (1) | Abre com aviso de dados deste aparelho |
| C27 | ADM Master | `/master/infraestrutura` | Monitoramento | infraestrutura:implementada | 14 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C23 | ADM Master | `/master/auditoria` | Logs e auditoria | auditoria:implementada | 14 | implementada | tela (5), visual, axe | Abre com aviso de dados deste aparelho |
| C24 | ADM Master | `/master/auditoria/:id` | Registro de auditoria | auditoria:implementada | 14 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C25 | ADM Master | `/master/auditoria/linha-do-tempo/:usuarioId` | Linha do tempo | auditoria:implementada | 14 | implementada | tela (1), visual | Abre com aviso de dados deste aparelho |
| C26 | ADM Master | `/master/auditoria/exportacoes` | Exportações | auditoria:implementada | 14 | implementada | tela (1), visual | Abre com aviso de dados deste aparelho |
| C11 | ADM Master | `/master/integracoes` | Integrações | integracoes:implementada | 14 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C12 | ADM Master | `/master/integracoes` | Pagamentos (consolidado em C11) | integracoes:implementada | 13 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C13 | ADM Master | `/master/integracoes/comunicacao` | Canais de comunicação | integracoes:implementada | 14 | implementada | tela (1), visual | Abre com aviso de dados deste aparelho |
| C10 | ADM Master | `/master/configuracoes` | Configurações gerais | infraestrutura:implementada | 14 | implementada | tela (2), visual, axe | Abre com aviso de dados deste aparelho |
| C10S | ADM Master | `/master/configuracoes/seguranca` | Segurança | infraestrutura:implementada | 14 | implementada | tela (1), visual | Abre com aviso de dados deste aparelho |
| C28 | ADM Master | `/master/privacidade` | Privacidade e LGPD | infraestrutura:implementada | 14 | implementada | tela (1), visual | Abre com aviso de dados deste aparelho |
| C29 | ADM Master | `/master/minha-conta` | Minha conta Master | sessão do ambiente | 14 | implementada | tela (1), visual | Abre com aviso de dados deste aparelho |
| DEV | Desenvolvimento | `/dev/design-system` | Catálogo do Design System | sessão do ambiente | 03 | fundacao | PWA | Não existe no build de produção |
