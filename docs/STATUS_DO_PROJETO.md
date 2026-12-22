# Status do projeto

Última atualização: 21/12/2026.

## 1. Situação

| Item | Valor |
|---|---|
| Fase | 2 (backend e integrações), em andamento. Fase 1 preservada |
| Prompt atual | Fase 2 autorizada por Douglas Cuimar em 14/12/2026. Etapas 1 a 9 executadas e todos os repositórios com adaptador real. Restam infraestrutura externa, credenciais e homologação. Controle em [TASK.md](../TASK.md) |
| Prompts concluídos | 01 a 16, com 01-A (05 a 16 aguardando validação da responsável) |
| Diretrizes permanentes | Comunicação e UX writing (01); eficiência de tokens (01-A); gestão integral, visão global e suporte do ADM Master (06/12/2026, ROADMAP); proibição de estética associada à IA (06/12/2026, DESIGN_SYSTEM 12.1); sem efeitos decorativos (06/12/2026, DESIGN_SYSTEM 12.2); acesso unificado (07/12/2026, PERMISSOES seção 7); gestão integral e compartilhada dos conteúdos (07/12/2026, PROMPTS 10, 14 e 16) |
| Última entrega validada pela responsável | Nenhuma ainda |
| Produção de conteúdo (20/12/2026) | Automação dos áudios pronta em `scripts/audios/` (DT-137), testada em modo simulado. Aguarda chave da ElevenLabs, ID da voz clonada, trilha licenciada e aprovação da amostra FM-01 |
| Próxima etapa | Etapa 4 do TASK.md: catálogo real no adaptador do Supabase. O deploy e a homologação da Fase 1 continuam pendentes em paralelo |

## 2. Implementação

| Item | Situação |
|---|---|
| Código-fonte | Fundação completa em `src/` (camadas em ARQUITETURA seção 9) |
| Servidor | `servidor/`: Next.js 16.5.1 só API (App Router), rota de saúde, leitura de ambiente com falha clara, erro padronizado e log técnico (DT-117) |
| Banco | Supabase Postgres: 56 tabelas, todas com RLS, 64 políticas, 30 migrações versionadas em `supabase/` com histórico `schema_migrations` gravado, semente só de teste (removida da produção em 16/12/2026) e tipos gerados (DT-118). As tabelas `integracoes_credenciais` e `whatsapp_eventos` (16/12/2026) ficam sem policy, acessíveis só pelo `service_role`. Em 16/12/2026 foram aplicadas à produção, pela API de gerenciamento, as migrações do WhatsApp, dos campos do split, da chave das beneficiárias, da leitura própria do suporte e das versões de planos (`planos_versoes`, PD-187); o histórico de migrações foi criado e os tipos do banco regenerados. Em 17/12/2026, a 28ª migração (`saque_aprovacao`, PD-163) acrescentou `aprovado_por` aos saques a 29ª (`modulos_desativados_leitura`, PD-168) liberou a leitura da lista de módulos desligados a qualquer conta autenticada, mantendo a escrita no servidor, e a 30ª (`usuario_ultimo_acesso`, PD-139) criou a coluna `usuarios.ultimo_acesso`, que faltava na produção. Em 18/12/2026, as migrações de parâmetros da regra (`regra_parametros`) e de desempenho das consultas (`desempenho_consultas`, índices para a RLS) foram aplicadas à produção. Em 21/12/2026, o histórico foi reconciliado: as 8 migrações locais sem registro já estavam aplicadas (conferidas no esquema real) e só foram registradas (38 versões). As extensões `pg_cron` e `pg_net` foram habilitadas e o job `365-processar-fila` processa a fila de automações a cada 15 minutos pelo Vault |
| Telas | PROMPT 15: aplicativo instalável com manifesto e service worker, Sem internet (A79), Instalar (A11) e Meus downloads (A64) consolidados; matriz em PWA_E_OFFLINE. PROMPT 14: todo o ADM Master, com Painel Master executivo, Administradores, Novo administrador, ficha do administrador, Usuários, Funções e permissões, editor de função, Matriz, Simulador de permissões, Módulos, Configurações gerais e Segurança, Integrações, Canais, Monitoramento, Privacidade e LGPD, Minha conta Master, Central de Logs e Auditoria com registro, linha do tempo e exportações, Central de suporte com sessões e a Sessão de suporte com as telas reais (C02 a C32). PROMPT 13: Distribuição financeira com painel do 365, distribuição por venda, simulador e conciliação do split, Carteira, Extrato, Recebimentos futuros, Saques e Solicitar saque (B40 a B45 e desdobramentos); no ADM Master, Pagamentos (verificação do provedor, sem credenciais), Beneficiários, Regras de split, Nova versão de regra e Todos os saques (C12, C14 a C17, C20), painel FloxHub em C18 e 10 relatórios do split em B46. PROMPT 12: Central financeira, Todas as vendas e ficha da venda, Transações, cobranças PIX e cartão, Recorrência, Contas a receber, Reembolsos, Estornos e contestações, Conciliação, Tarifas e Cupons (B37 a B39 e desdobramentos), 12 relatórios financeiros em B46 e, no ADM Master, Financeiro consolidado, Conciliação e Ocorrências (C18, C19, C21); no app, a decisão do reembolso em Meus pagamentos. PROMPT 11: Central de distribuição, Simular distribuição, Histórico de distribuição, Automações (lista, editor, execuções, fila), Modelos de mensagem, Notificações, Comunicações e, no ADM Master, Motor de distribuição (B29 a B36 e desdobramentos, C22); no app, sugestões pessoais em Explorar e registro de consentimento nas preferências. PROMPT 10: Central editorial, Alimentação do aplicativo, Pendências, Biblioteca de conteúdos e editor, Biblioteca de mídias, séries e aulas, Travessias e retiros, editor de coleção, categorias, autores, calendário editorial, pré-visualização, Tela Hoje, áudios diários, Evangelho do dia, Espiritualidade, Mente, Pausa, Escola, Explorar, perguntas do diário, modelos do planner e Institucional (B13 a B28 e desdobramentos, MAPA_DE_TELAS). PROMPT 09: Administração 365 com Dashboard, Engajamento, Todos os assinantes, ficha, CRM, segmentos, planos (com versões e matriz de conteúdos), assinaturas, vencimentos, renovações, cancelamentos, gestão de acessos, central de suporte, solicitações, histórico, pedido de ajuda, relatórios, busca e minha conta administrativa; no ADM Master, a central de suporte técnico com prévia "visualizar como"; no app, pedir ajuda e acompanhar os pedidos (A82 a A84). PROMPT 08: A60 a A78 e A81, com Meu progresso, Meu histórico, Gerenciar renovação e Pedir reembolso (MAPA_DE_TELAS). PROMPT 07: A33 a A47, Minhas reflexões, privacidade e favoritos do diário, lista de tarefas e modelos do planner. PROMPT 06: A31, A50 a A59, etapa de retiro e temas do Explorar e da Escola. PROMPT 05: A16, A17, A18, A20 a A30 A48, A49, Apoio e Categoria; o exercício de A32 funciona dentro de A30. Nenhum módulo do assinante segue em preparação. PROMPT 04: A01 a A15 completas, Minha assinatura (leitura), Minha foto, Ajuda no app e Ajustar visualização pública. Fundação (PROMPT 03): A16, A33, A54, A60, A75, A80, B04, B05, C02, C23. Total planejado: 163 |
| Sessão | Autenticação real disponível pelo adaptador do Supabase Auth (`VITE_PROVEDOR_DADOS=supabase`), com entrar, cadastrar, recuperar, restaurar, sair e alterar senha; a demonstração continua no mock com os 3 perfis fixos. Segundo fator e sessão de suporte pendentes (PD-175, PD-176) |
| Dependências | DECISOES_TECNICAS, seção "Dependências instaladas no PROMPT 03" |
| Integrações | Supabase conectado em modo real para os 23 repositórios. Dados financeiros protegidos passam pelo servidor Next com `service_role`. Cofre de credenciais das integrações cifrado no banco e gerenciado em `/master/integracoes` (DT-131), com teste de conexão. Canais de comunicação (C13) com WhatsApp e e-mail no cofre, webhook da Meta verificado, modelos do WhatsApp validados pelas regras da Meta e, em 19/12/2026, sincronização sob demanda com a lista de templates da WABA (situação e qualidade atualizadas nos modelos locais; os que só existem na Meta são listados) a importação de um template como modelo local em rascunho, com cada parâmetro ligado a uma variável autorizada, o envio de um modelo local para a WABA (criação na Meta, que analisa antes de aprovar), a conferência da situação de um modelo na lista, com motivo da recusa e reenvio de um modelo recusado, e o envio de teste de um modelo para uma assinante, fora da fila, com valores de exemplo, e o envio de e-mail de teste de um modelo escolhido para um endereço. Em 19/12/2026, o e-mail também passou a ser processado na fila das automações pelo servidor, com o modelo guardado e os valores das variáveis vindos da fila, e os segredos do agendador (`SERVICO_AGENDADOR_TOKEN` e `CRON_SECRET`) foram gerados para o ambiente local. Em 19/12/2026, cada aba da C13 passou a reunir só o conteúdo do seu canal (credenciais, webhook, modelos e requisitos), sem misturar WhatsApp e e-mail, e os links das mensagens (exemplo e real) passaram a usar a origem do aplicativo em uso, com `ORIGEM_PERMITIDA` no servidor, em vez do domínio fixo. Em 16/12/2026, os campos do split previstos no MODELO_DE_DADOS passaram a existir nas tabelas reais (migração `split_campos_completos`) e o atendimento do ADM Master grava cada mudança no próprio chamado. Em 21/12/2026, o checkout do app passou a aceitar cupom de desconto, com prévia no servidor e revalidação ao criar o pagamento. Asaas, Resend e WhatsApp seguem parciais ou pendentes de credenciais, número oficial e homologação |
| Repositório git | github.com/FloxHubTec/365todosantodia, branch `main`. Sincronizado com o GitHub até o PROMPT 16 (08/12/2026; ver CHANGELOG) |
| Servidor local | `npm run dev`, http://127.0.0.1:5173 |
| Deploy | Guias em [DEPLOY_VERCEL.md](DEPLOY_VERCEL.md) e [DEPLOY_VPS.md](DEPLOY_VPS.md) (Ubuntu, nginx e systemd). Servidor Next publicado na Vercel em https://365todosantodia-wine.vercel.app (rota `/api/saude` respondendo em 21/12/2026). Página de vendas publicada pela Cloudflare Pages, a partir do repositório FloxHubTec/nova-pagina-365-todo-santo-dia, em lancamento.365todosantodia.com.br. Cron da Vercel (`CRON_SECRET`) continua pendente. Frontend publicado em app.365todosantodia.com.br (Cloudflare Pages) desde 22/12/2026, com o pages.dev ainda ativo |

Endereços locais do PROMPT 15: `/instalar`, `/app/sem-internet`, `/app/perfil/downloads`. O service worker só existe no build de produção: `npm run build` e `npx vite preview --port 4173`, abrir http://127.0.0.1:4173, entrar, esperar alguns segundos e então testar sem internet (modo offline do navegador). Teste automático: `npx playwright test -c playwright.pwa.config.ts`.

Endereços locais do PROMPT 14 (entrar como ADM Master; a Coordenação 365, Carla, mostra os bloqueios): `/master`, `/master/administradores`, `/master/administradores/adm-demo-financeiro`, `/master/administradores/novo`, `/master/usuarios`, `/master/funcoes`, `/master/funcoes/nova`, `/master/permissoes`, `/master/permissoes/simulador`, `/master/modulos`, `/master/suporte` (escolher uma pessoa e abrir sessão de suporte), `/master/auditoria`, `/master/auditoria/exportacoes`, `/master/configuracoes`, `/master/configuracoes/seguranca`, `/master/integracoes`, `/master/integracoes/comunicacao`, `/master/infraestrutura`, `/master/privacidade`, `/master/minha-conta`.

Endereços locais do PROMPT 13 (entrar como ADM Master; a carteira do 365 abre com `?beneficiario=casa365`, só para leitura): `/admin/financeiro/distribuicao`, `/admin/financeiro/distribuicao/50000000-0000-4000-8000-000000000002`, `/admin/financeiro/simulador`, `/admin/financeiro/conciliacao-split`, `/admin/financeiro/carteira`, `/admin/financeiro/extrato`, `/admin/financeiro/recebimentos-futuros`, `/admin/financeiro/saques`, `/admin/financeiro/saques/novo`, `/master/financeiro/beneficiarios`, `/master/financeiro/regras`, `/master/financeiro/regras/nova`, `/master/financeiro/saques`, `/admin/relatorios#split`.

Endereços locais do PROMPT 12: `/admin/financeiro`, `/admin/financeiro/vendas`, `/admin/financeiro/vendas/50000000-0000-4000-8000-000000000002`, `/admin/financeiro/transacoes`, `/admin/financeiro/pix`, `/admin/financeiro/cartao`, `/admin/financeiro/recorrencia`, `/admin/financeiro/a-receber`, `/admin/financeiro/reembolsos`, `/admin/financeiro/ocorrencias`, `/admin/financeiro/conciliacao`, `/admin/financeiro/tarifas`, `/admin/financeiro/cupons`, `/admin/relatorios#financeiros`, `/master/financeiro`, `/app/perfil/pagamentos`.

Endereços locais do PROMPT 11: `/admin/editorial/central`, `/admin/editorial/previa`, `/admin/editorial/historico`, `/admin/automacoes`, `/admin/automacoes/aut-venc-7`, `/admin/automacoes/fila`, `/admin/automacoes/modelos`, `/admin/notificacoes`, `/admin/relacionamento`, `/master/distribuicao`, `/app/explorar` (seção "A partir do que você salvou e ouviu").

Endereços locais do PROMPT 10: `/admin/conteudos` (Central editorial), `/admin/conteudos/alimentacao`, `/admin/conteudos/pendencias`, `/admin/conteudos/lista`, `/admin/conteudos/cont-advento-1`, `/admin/conteudos/audios-diarios`, `/admin/midias`, `/admin/series`, `/admin/travessias`, `/admin/jornadas/jor-retiro-quaresmal`, `/admin/categorias`, `/admin/autores`, `/admin/editorial/calendario`, `/admin/previa?caminho=%2Fapp%2Fhoje`, `/admin/hoje`, `/admin/evangelho`, `/admin/modulos/espiritualidade`, `/admin/explorar`, `/admin/diario/perguntas`, `/admin/planner/modelos`, `/admin/institucional`. Todas as ações aparecem com o ADM Master; a conta Carla (Coordenação 365 e Editorial) mostra o que exige aprovação.

Endereços locais do PROMPT 09: `/admin` (Dashboard), `/admin/engajamento`, `/admin/assinantes`, `/admin/assinantes/10000000-0000-4000-8000-000000000001`, `/admin/crm`, `/admin/segmentos`, `/admin/planos`, `/admin/assinaturas`, `/admin/assinaturas/vencimentos`, `/admin/assinaturas/renovacoes`, `/admin/assinaturas/cancelamentos`, `/admin/acessos`, `/admin/suporte`, `/admin/suporte/solicitacoes`, `/admin/suporte/chamado-101`, `/admin/relatorios`, `/admin/busca?q=maria`, `/master/suporte`, `/app/ajuda/pedido`, `/app/ajuda/pedidos`. Relatórios, preços e exportação aparecem com o perfil ADM Master; a Coordenação 365 mostra os bloqueios.

Endereços locais do PROMPT 08: `/app/perfil`, `/app/perfil/editar`, `/app/perfil/jornada`, `/app/perfil/progresso`, `/app/perfil/historico`, `/app/perfil/favoritos`, `/app/perfil/downloads`, `/app/perfil/assinatura`, `/app/planos`, `/app/checkout/30000000-0000-4000-8000-000000000001` (Mensal), `/app/perfil/pagamentos`, `/app/perfil/notificacoes`, `/app/perfil/seguranca`.

Endereços locais do PROMPT 07: `/app/diario`, `/app/diario/escrever?tipo=pergunta`, `/app/diario/reflexoes`, `/app/diario/calendario`, `/app/diario/exportar`, `/app/planner`, `/app/planner/semana`, `/app/planner/mes`, `/app/planner/metas`, `/app/planner/habitos`, `/app/planner/gratidao`, `/app/planner/lembretes`, `/app/planner/modelos`. Endereços locais do PROMPT 06: `/app/explorar`, `/app/explorar/busca?q=perdao`, `/app/explorar/biblioteca/audios`, `/app/escola`, `/app/escola/series/conversar-melhor-em-familia`, `/app/escola/aulas/aula-familia-1`, `/app/escola/progresso`, `/app/travessias`, `/app/travessias/7-dias-de-gratidao`, `/app/conteudo/cont-ebook-oracao/ler`. Endereços locais do PROMPT 05: `/app/hoje`, `/app/avisos`, `/app/espiritualidade`, `/app/mente`, `/app/pausa`, `/app/apoio`, `/app/ouvir/cont-pausa-fe`. Endereços locais: `/` abertura, `/boas-vindas`, `/entrar`, `/cadastro`, `/recuperar-senha`, `/tutorial`, `/instalar`, `/ajuda`, `/visualizacao`, `/termos`, `/privacidade`, `/app/hoje`, `/app/perfil/assinatura`, `/app/perfil/foto`, `/app/perfil/visualizacao`, `/admin`, `/admin/assinantes`, `/master`, `/master/auditoria`, `/dev/design-system`.

## 3. Testes realizados

17/12/2026, Ondas 2 a 5 aplicáveis: preços confirmados e marcador ilustrativo retirado dos três planos e das versões vigentes na produção (ensaio revertido antes, soma dos preços inalterada em R$ 1.860,00); interruptor de módulos (PD-168) coberto pelo teste de resolução de permissões (módulo desativado nega mesmo com concessão, Master não é afetado) e pelas 48 verificações das regras e telas do PROMPT 14; segunda aprovação de saque acima de R$ 500,00 implementada no servidor com a migração `saque_aprovacao` aplicada (28ª versão) e 10 testes do servidor aprovados; política de retenção registrada e exibida. Tipos e lint aprovados nos dois projetos.

17/12/2026, Onda 1 administrativa: B03 renderizada em teste de rota para administrador e Master (permissões somente leitura e aviso de acesso integral), 7 testes da suíte de telas do PROMPT 09 aprovados; último acesso gravado na entrada e lido pela administração, com teste do adaptador de autenticação; chamados com módulo afetado e administrador de abertura, filtros e classificação cobertos por 25 testes das regras do PROMPT 09 e 5 do servidor. Tipos aprovados nos dois projetos.

16/12/2026, tabela de planos (PD-135): os três planos de exemplo foram gravados na produção pela operação real do servidor, com versão vigente no histórico; conferência no banco mostrou 3 planos ativos, ilustrativos, versão 1, com PIX e cartão. A aprovação comercial dos preços definitivos continua pendente.

16/12/2026, versões de planos (PD-187): migração `planos_versoes` ensaiada inteira em transação com rollback e aplicada à produção pela API de gerenciamento (27ª versão no histórico), com `arquivado_em` e `vigente_desde` em `planos` e a tabela `planos_versoes` sob RLS; tipos do banco regenerados. Ensaio SQL do ciclo completo (nova versão, versão futura única, aplicação e arquivamento) revertido ao final e teste de integração das operações reais do servidor contra o banco, com plano temporário removido: criar, versionar, programar, aplicar, arquivar e descartar passaram. Tipos e lint aprovados nos dois projetos; 48 testes das suítes de planos e 51 do servidor aprovados.

16/12/2026, planos no modo real: corrigidas as chamadas com `this` nos adaptadores Supabase (planos, assinaturas e distribuição), que quebravam `/admin/planos` sob o proxy de carregamento sob demanda; matriz de conteúdos por plano passou a listar conteúdos e jornadas reais; salvar plano agora revalida no servidor criar, aprovar condições, gerenciar benefícios e mudar a situação de venda, e a versão comercial é decidida pelo servidor. Tipos e lint aprovados nos dois projetos; teste de fumaça do modo real com `listarCatalogo` e `listarItensVinculaveis` aprovado; 42 testes das suítes de planos aprovados. Conferência visual no navegador pendente (PD-183) e histórico de versões/arquivamento no modo real pendentes (PD-187).

15/12/2026, CRUD no modo real: tipos e lint aprovados nos dois projetos; 4 testes novos do adaptador editorial real; 51 testes nas suítes afetadas (editorial, matriz de perfis e autenticação); 37 testes do servidor; teste SQL de escrita do Master aprovado em transação revertida, provando que o navegador não escreve direto no catálogo e que a escrita privilegiada grava. Conferência visual no navegador pendente (PD-183).

15/12/2026, alinhamento dos menus: tipos e lint aprovados; 10 testes da matriz de perfis com as contas reais da demonstração aprovados; migração das funções de demonstração aplicada (Coordenação 365 com 35 permissões, Editorial com 30). `rotas.test.tsx`: 14 ou 15 de 15 por execução, com falhas intermitentes de tempo sob carga em telas diferentes a cada rodada (PD-152, PD-177), sem regressão nos arquivos alterados.

14/12/2026, Fase 2, Etapa 9: 37 testes no servidor aprovados e build limpo sem avisos; execução real com os seis cabeçalhos de segurança presentes; varredura de 578 arquivos versionados sem segredos; `.env` e `.env.local` ignorados confirmados. Pendências: backup, domínio, LGPD, celulares físicos e cofre (PD-041, PD-042, PD-172, PD-181).

14/12/2026, Fase 2, Etapa 4: contrato do catálogo com 22 verificações aprovadas, 11 no adaptador simulado e 11 no Supabase real com a chave pública, depois da correção de leitura anônima; tipos, lint e build da SPA aprovados; servidor com tipos, lint e build aprovados; varredura do pacote sem chave de serviço nem token de acesso.

14/12/2026, Fase 2, Etapa 3 (interface): tipos e lint da SPA aprovados; 88 testes das telas e serviços afetados aprovados; servidor com tipos, lint e build aprovados. Teste ponta a ponta com conta Master real pendente.

14/12/2026, Fase 2, Etapa 3 (complemento): teste SQL de auditoria e sessão de suporte aprovado em transação revertida; tipos, lint e build do servidor aprovados; rotas de suporte e de sessão respondendo 401 sem token e a rota de saúde 200.

14/12/2026, Fase 2, Etapa 3: tipos e lint aprovados; 10 testes novos aprovados; teste SQL de conta nova aprovado em transação revertida; `/api/saude` em 200 e `/api/sessao` em 401 no build de produção. Suíte completa: 925 testes, com falhas intermitentes de tempo sob carga, todas em telas que passam isoladas (PD-152, PD-177).

14/12/2026, Fase 2, Etapa 2: ensaio das 5 migrações em transação revertida; aplicação no projeto Supabase de teste; conferência de 34 tabelas com RLS em todas e 39 políticas; teste de RLS aprovado (anônimo, titular, administrador sem permissão, administrador autorizado e negação individual vencendo a função), com rollback ao final. `supabase db reset` não executado por falta de Docker. Tipos do banco gerados e confrontados com `src/types` (mapa em `supabase/README.md`).

14/12/2026, Fase 2, Etapa 1: tipos, lint e build do servidor Next.js aprovados; rota `/api/saude` respondendo HTTP 200 no build de produção; lint da raiz aprovado depois de isolar `servidor/`. Deploy na Vercel pendente. Nenhum teste visual executado porque a SPA não foi alterada.

08/12/2026, PROMPT 16: tipos, lint, 915 testes automatizados (8 novos da auditoria), 8 testes no build de produção e 1.211 verificações visuais no Chrome (com alvos de toque de 48 px), todos aprovados. `npm audit`: 0 vulnerabilidades. Pacote principal em 633,31 kB (191,43 kB comprimido). Varreduras de texto, segredos e dados pessoais sem achados. Relatórios: RELATORIO_FINAL_FASE_1, RELATORIO_OTIMIZACAO_FASE_1, HOMOLOGACAO_FASE_1.

08/12/2026, PROMPT 15: tipos, lint, 907 testes automatizados (21 novos), 6 testes do aplicativo instalável no build de produção (reabertura e navegação sem internet, diário e áudio sem internet, limpeza, troca de conta, atualização) e 1.210 verificações visuais no Chrome, todos aprovados. `npm audit`: 0 vulnerabilidades. Pacote principal em 736,04 kB (215,48 kB comprimido), PD-151. Emulação no computador; celulares físicos pendentes (PD-172).

08/12/2026, PROMPT 14: tipos, lint, 886 testes automatizados (72 novos, com 14 telas no axe), build e 1.203 verificações visuais no Chrome (20 telas novas em 5 larguras e texto extra grande em 320 px), todos aprovados. `npm audit`: 0 vulnerabilidades. Pacote principal em 732,52 kB (214,38 kB comprimido), PD-151. Nomes acessíveis que juntavam palavras, painel executivo pesado e serviços pesados no pacote principal encontrados e corrigidos.

08/12/2026, PROMPT 13: tipos, lint, 814 testes automatizados (110 novos, com 12 telas no axe), build e 1.082 verificações visuais no Chrome (17 telas novas em 5 larguras e texto extra grande em 320 px), todos aprovados. `npm audit`: 0 vulnerabilidades. Pacote principal em 694,05 kB (204,52 kB comprimido), PD-151. Valor reservado de venda retida contado a mais e versão de regra não encontrada mal identificada encontrados e corrigidos.

08/12/2026, PROMPT 12: tipos, lint, 704 testes automatizados (70 novos, com 12 telas no axe), build e 979 verificações visuais no Chrome (15 telas novas em 5 larguras e texto extra grande em 320 px), todos aprovados. `npm audit`: 0 vulnerabilidades. Pacote principal em 659,88 kB (196,10 kB comprimido), PD-151. Gráficos em reais que alargavam a página em 320 px encontrados e corrigidos; teste do PROMPT 08 sobre o aviso de reembolso atualizado pela mudança de comportamento.

08/12/2026, PROMPT 11: tipos, lint, 634 testes automatizados (86 novos, com 11 telas no axe), build e 888 verificações visuais no Chrome (11 telas novas em 5 larguras e texto extra grande em 320 px), todos aprovados. `npm audit`: 0 vulnerabilidades. Pacote principal em 627,34 kB (187,65 kB comprimido), PD-151. Numa execução anterior, 7 testes de tela excederam o tempo com a máquina carregada e passaram na repetição (PD-152). Avisos fora de hora, indicador sem lista, formato do número no diagnóstico e rolagens em 320 px encontrados e corrigidos.

07/12/2026, PROMPT 10: tipos, lint, 548 testes automatizados (91 novos), build e 821 verificações visuais no Chrome, todos aprovados (6 repetidas depois de reinício do servidor de desenvolvimento, 56 depois dos últimos ajustes). `npm audit`: 0 vulnerabilidades. Pacote principal em 597,29 kB (180,02 kB comprimido), PD-129. Editor que abria "não encontrado" depois de salvar, rolagens horizontais a 320 px, datas em formato técnico e colunas estreitas encontrados e corrigidos.

07/12/2026, PROMPT 09: tipos, lint, 457 testes automatizados (45 novos e 21 telas novas no axe), build e 675 verificações visuais no Chrome (23 telas novas em 5 larguras), todos aprovados. `npm audit`: 0 vulnerabilidades. Pacote principal em 575,51 kB (174,32 kB comprimido), PD-129. Rolagem horizontal no painel a 320 px e contraste do "Carregando..." no Diário encontrados e corrigidos.

07/12/2026, PROMPT 08: tipos, lint, 391 testes automatizados, build e 536 verificações visuais no Chrome (incluindo PIX e cartão demonstrativos de ponta a ponta e texto extra grande nas telas novas), todos aprovados. `npm audit`: 0 vulnerabilidades. Pacote principal em 523,69 kB (159,93 kB comprimido), PD-129. Limites em [TESTES.md](TESTES.md) seção 4.

07/12/2026, diretriz de acesso unificado: tipos, lint, 318 testes automatizados (16 novos de acesso unificado), axe em 4 telas novas, build e 18 verificações visuais no Chrome, todos aprovados. O pacote principal passou de 500 kB (504 kB, 155 kB comprimido): medida de partida para a otimização do PROMPT 16.

06/12/2026, PROMPT 07: tipos, lint, 302 testes automatizados, build e 419 verificações visuais no Chrome (incluindo teclado no calendário e texto extra grande nas telas novas), todos aprovados. `npm audit`: 0 vulnerabilidades. Limites em [TESTES.md](TESTES.md) seção 4.

06/12/2026, PROMPT 06: tipos, lint, 233 testes automatizados, build e 321 verificações visuais no Chrome (incluindo vídeo real com legenda, áudio e vídeo nunca juntos e PDF no leitor do Chrome), todos aprovados. `npm audit`: 0 vulnerabilidades. Limites em [TESTES.md](TESTES.md) seção 4.

06/12/2026, PROMPT 05: tipos, lint, 176 testes automatizados, build e 215 verificações visuais no Chrome (incluindo reprodução real de áudio), todos aprovados. `npm audit`: 0 vulnerabilidades. Detalhes em [TESTES.md](TESTES.md) seção 4.

06/12/2026, PROMPT 04: tipos, lint, 123 testes automatizados, build e 111 verificações visuais no Chrome, todos aprovados. `npm audit`: 0 vulnerabilidades. Detalhes e limites em [TESTES.md](TESTES.md) seção 4.

## 4. Arquivos principais

`src/routes/rotas.tsx` (rotas), `src/config/rotas.ts` (catálogo), `src/adapters/mock/index.ts` e `baseLocal.ts` (autenticação e base demonstrativas), `src/contexts/SessaoContext.tsx` (sessão e acesso), `src/services/permissoes.ts` (autorização), `src/mocks/dados.ts` e `src/mocks/conteudos.ts` (dados fictícios), `src/features/player/ProvedorPlayer.tsx` (reprodução), `src/adapters/mock/motorDistribuicao.ts` (distribuição), `src/services/jornadas.ts` e `elegibilidade.ts` (liberação e acesso), `src/adapters/mock/motorBusca.ts` e `publicacao.ts` (busca e estados editoriais), `src/mocks/escola.ts`, `midias.ts` e `fabrica.ts` (acervo do PROMPT 06), `src/adapters/mock/pessoal.ts` e `motorPerguntas.ts` (diário e planner no aparelho), `src/services/diario.ts`, `planner.ts` e `exportacao.ts`, `src/mocks/pessoal.ts`, `src/adapters/mock/editorial.ts` (base editorial única), `src/services/editorial.ts` e `src/utils/editorial.ts` (gestão editorial), `src/adapters/previa.ts` (pré-visualização), [MATRIZ_DE_CONTEUDOS.md](MATRIZ_DE_CONTEUDOS.md), `src/styles/tokens.css` (tokens), `src/storage/` (dados locais), `eslint.config.js`, `playwright.config.ts`, `tsconfig.json`, `tsconfig.node.json`.

## 5. Estruturas reutilizáveis

Especificações em [DESIGN_COMPONENTES.md](DESIGN_COMPONENTES.md). Esta tabela lista o que já existe no código. Antes de criar algo, procure aqui.

| Tipo | Nome | Caminho | Finalidade |
|---|---|---|---|
| Componente | Botao, BotaoLink, BotaoIcone | `src/components/ui/Botao.tsx` | Ações; variantes primário, secundário, terciário, crítico; tamanhos app e admin; carregamento |
| Componente | BotaoVoltar | `src/components/ui/BotaoVoltar.tsx` | Voltar com destino padrão quando não há histórico |
| Componente | Campo, AreaTexto, Seletor | `src/components/ui/Campo.tsx` | Campos com rótulo, ajuda e erro ligados por ARIA; `obrigatorio` e `acessorio` (botão dentro do campo) |
| Componente | CampoSenha | `src/components/ui/CampoSenha.tsx` | Senha com Mostrar e Ocultar, aceita preenchimento automático e colar |
| Componente | CaixaSelecao, GrupoOpcoes, Interruptor | `src/components/ui/Escolhas.tsx` | Escolhas; CaixaSelecao com erro e obrigatório; Interruptor mostra Ligado ou Desligado em texto |
| Componente | CampoBusca | `src/components/ui/CampoBusca.tsx` | Busca com espera de 300 ms e botão limpar |
| Componente | Card, CardLink | `src/components/ui/Card.tsx` | Superfícies padrão, clara e plana |
| Componente | SeloStatus | `src/components/ui/SeloStatus.tsx` | Situação com ícone, texto e cor |
| Componente | Avatar | `src/components/ui/Avatar.tsx` | Foto ou iniciais, 40, 56 e 96 px |
| Componente | Dialogo, DialogoConfirmacao | `src/components/ui/Sobreposicao.tsx` | Modal e gaveta com `<dialog>` nativo |
| Componente | Alerta | `src/components/ui/Alerta.tsx` | Mensagem em bloco por tom |
| Componente | Dica | `src/components/ui/Dica.tsx` | Dica por foco e passagem do ponteiro |
| Componente | Carregando, Esqueleto, EsqueletoLista | `src/components/ui/Carregando.tsx` | Estados de carregamento |
| Componente | EstadoVazio, EstadoErro | `src/components/ui/Estados.tsx` | Estados vazio e de erro com ação |
| Componente | CabecalhoPagina, CabecalhoSecao | `src/components/ui/Cabecalhos.tsx` | Títulos de página (`h1`) e seção |
| Componente | Abas | `src/components/ui/Abas.tsx` | Abas ARIA com setas, Home e End |
| Componente | TrilhaNavegacao | `src/components/ui/TrilhaNavegacao.tsx` | Trilha de navegação dos painéis |
| Componente | Paginacao | `src/components/ui/Paginacao.tsx` | "Mostrando X a Y de Z", anterior e próxima |
| Componente | Tabela | `src/components/ui/Tabela.tsx` | Tabela genérica com ordenação, legenda e vazio |
| Componente | CartaoMetrica | `src/components/ui/CartaoMetrica.tsx` | Indicador que abre a lista filtrada |
| Componente | IndicadorProgresso | `src/components/ui/IndicadorProgresso.tsx` | Barra ou etapas |
| Componente | ItemNotificacao | `src/components/ui/ItemNotificacao.tsx` | Item da lista de avisos |
| Componente | ProvedorAvisos, useAvisos | `src/components/feedback/Avisos.tsx` | Avisos temporários (6 s, pausa com foco) |
| Componente | IndicadorConexao | `src/components/feedback/IndicadorConexao.tsx` | Faixa de sem internet e de conexão restabelecida |
| Funcionalidade | IdentificacaoAssinante | `src/features/assinantes/IdentificacaoAssinante.tsx` | Foto, nome, número com Copiar, plano, situação, validade |
| Funcionalidade | MetricasAssinantes | `src/features/assinantes/MetricasAssinantes.tsx` | Indicadores de assinantes para Admin e Master |
| Funcionalidade | SITUACAO_ASSINATURA | `src/features/assinaturas/situacao.ts` | Texto e tom de cada situação, fonte única |
| Funcionalidade | GavetaNotificacoes | `src/features/notificacoes/GavetaNotificacoes.tsx` | Gaveta de avisos do assinante |
| Funcionalidade | ConviteNotificacoes | `src/features/notificacoes/ConviteNotificacoes.tsx` | Explica antes e só pede permissão ao toque |
| Funcionalidade | CONDICOES, explicarCondicao, AvisoAssinatura, AcessoRestrito | `src/features/assinaturas/` | Textos e telas de cada condição de acesso |
| Funcionalidade | LinksApoio, AvisoSemInternet, AvisoDemonstracao, useFocoNoTitulo | `src/features/acesso/` | Apoio das telas de entrada: Ajuda e Visualização, aviso offline, aviso de demonstração, foco no título a cada etapa |
| Funcionalidade | ETAPAS_TUTORIAL, estado do tutorial, OuvirExplicacao, NARRACOES | `src/features/tutorial/` | Apresentação de 9 etapas, retomada local, narração opcional com legenda |
| Funcionalidade | EditorFoto, reduzirImagem | `src/features/perfil/` | Foto da galeria ou câmera, prévia, trocar, remover, iniciais |
| Funcionalidade | detectarPlataforma, convite de instalação | `src/features/instalacao/` | Instruções por sistema e convite nativo só ao toque |
| Funcionalidade | TOPICOS_AJUDA, ContatoSuporte, useBaseAjuda | `src/features/ajuda/` | 12 tópicos; canais só quando configurados (PD-088) |
| Funcionalidade | DOCUMENTOS, ConteudoDocumento | `src/features/legal/` | Termos e privacidade demonstrativos |
| Layout | AppLayout, PainelLayout, PublicoLayout | `src/layouts/` | Assinante, Admin e Master, público |
| Rotas | ExigirAmbiente, ExigirModulo, ExigirAcessoConteudo | `src/routes/guardas.tsx` | Guardas demonstrativas por ambiente, módulo e situação da assinatura |
| Contexto | ProvedorSessao, ProvedorPreferencias, ProvedorConexao | `src/contexts/` | Sessão, preferências de visualização, conectividade |
| Hook | useConsulta, usePermissao, useAmbienteVisual | `src/hooks/` | Carregamento com estados, permissão, tema do ambiente |
| Serviço | pode, podeAcessarAmbiente, modulosVisiveis | `src/services/permissoes.ts` | Autorização centralizada |
| Serviço | avaliarAcesso | `src/services/acessoAssinatura.ts` | Condição de acesso pela assinatura (regra pura) |
| Serviço | assinantes, autenticacao, administracao, notificacoes | `src/services/` | Único caminho até os adaptadores |
| Armazenamento | criarRepositorioLocal, fila de sincronização, preferências locais | `src/storage/` | IndexedDB versionado e `localStorage` |
| Utilitário | formatarMoeda, formatarData, saudacao e demais | `src/utils/formatacao.ts` | pt-BR, America/Recife, centavos |
| Utilitário | validarNome, validarEmail, validarCelular, validarSenhaNova, mascararCelular | `src/utils/validacao.ts` | Validações com mensagens que dizem o que fazer |
| Utilitário | gerarNumeroPublico | `src/utils/assinante.ts` | Número `365-XXXXXXXX` aleatório com nova tentativa |
| Configuração | CANAIS_SUPORTE | `src/config/suporte.ts` | Canais de suporte; vazio até a responsável informar |
| Configuração | MODULOS, CATALOGO_ROTAS | `src/config/` | Módulos, ações, delegação e catálogo de rotas |
| Testes | renderizarApp | `src/tests/auxiliares.tsx` | App completo em rota e perfil de teste |
| Funcionalidade | PlayerVideo | `src/features/player/PlayerVideo.tsx` | Vídeo com controles em texto, legendas e coordenação com o áudio |
| Funcionalidade | LeitorTexto, LeitorPdf | `src/features/conteudos/Leitores.tsx` | Leitura com letra ajustável e PDF nativo ou no aparelho |
| Funcionalidade | DetalheJornada, PaginaEtapa | `src/features/jornadas/` | Página única de série, curso, treinamento, Travessia e retiro, e de cada aula ou etapa |
| Funcionalidade | CardJornada, MarcadorEtapa, rotaDaJornada, rotaDaEtapa, useResumoJornada | `src/features/conteudos/jornadas.tsx` | Cartão, estado da etapa e rotas de coleções |
| Funcionalidade | AvisoAcesso, ChecklistInterativo, MateriaisComplementares | `src/features/conteudos/` | Acesso, checklist e materiais |
| Funcionalidade | CarrosselDestaques, ListaAreas, ListaVitrine, useItensReferenciados | `src/features/explorar/Vitrine.tsx` | Vitrine editorial do Explorar |
| Funcionalidade | ContinuarDeOndeParei, useContinuidade | `src/features/explorar/Continuidade.tsx` | Tudo o que a pessoa começou, pronto para Hoje e Perfil |
| Funcionalidade | VOCABULARIO, BIBLIOTECAS, TIPO_RESULTADO | `src/features/conteudos/rotulos.ts` | Textos por tipo de coleção, biblioteca e resultado |
| Serviço | situacaoDasEtapas, resumoJornada, concluirEtapaNaParticipacao | `src/services/jornadas.ts` | Liberação e progresso (regra pura) |
| Serviço | acessoAoConteudo, acessoAJornada | `src/services/elegibilidade.ts` | Acesso por plano, período e indisponibilidade (regra pura) |
| Serviço | registrarOcorrencia, diagnosticarConteudo | `src/services/diagnostico.ts` | Ocorrências técnicas e diagnóstico para o ADM Master |
| Adaptador | buscarNoAcervo, visivelAoAssinante | `src/adapters/mock/` | Busca local e estados editoriais |
| Dados | conteudo, etapa, jornada, PLANOS | `src/mocks/fabrica.ts` | Fábrica do acervo fictício |
| Utilitário | normalizar, palavras, minutosDeLeitura, formatarTamanho | `src/utils/texto.ts` | Texto sem acento, leitura e tamanho de arquivo |
| Componente | CalendarioMensal | `src/components/ui/CalendarioMensal.tsx` | Calendário mensal acessível do diário e do planner |
| Funcionalidade | EditorRegistro, TIPO_REGISTRO, useRegistrosDiario | `src/features/diario/` | Editor único do diário com rascunho e confirmação de saída |
| Funcionalidade | usePlanner, ItemTarefa, VisaoPlanner, NavegarPeriodo, useLembretesNoAplicativo | `src/features/planner/` | Dados e ações do planner, item de tarefa, navegação, lembretes no aplicativo |
| Funcionalidade | ProvedorModoSuporte, TextoPrivado, useModoSuporte | `src/features/privacidade/ModoSuporte.tsx` | Máscara de conteúdo íntimo na sessão de suporte |
| Serviço | obterPerguntaDoDia, filtrarRegistros, resumoEmocional | `src/services/diario.ts` | Diário, busca local e resumo descritivo |
| Serviço | tarefasDoDia, alternarConclusao, reprogramar, moverTarefa, progressoMeta, habitoPrevisto, alternarRegistro, historicoAtividades, lembreteNoDia | `src/services/planner.ts` | Regras puras do planner |
| Serviço | montarLinhas, gerarTexto, gerarCsv | `src/services/exportacao.ts` | Exportação pessoal |
| Serviço | estadoTecnicoLocal | `src/services/diagnostico.ts` | Estado técnico sem conteúdo pessoal |
| Adaptador | diarioMock, plannerMock, escolherPergunta, ColecaoPessoal | `src/adapters/mock/pessoal.ts`, `motorPerguntas.ts`, `contratos.ts` | Coleções pessoais por assinante e pergunta estável |
| Utilitário | somarDias, diasDaSemana, gradeDoMes, nomeDoMes, mesDe | `src/utils/datas.ts` | Datas civis para calendários |
| Utilitário | salvarNoAparelho | `src/utils/arquivo.ts` | Gera arquivo no próprio aparelho |
| Utilitário | temAcessoInstitucional, planoLibera, ACESSO_INSTITUCIONAL | `src/utils/acessoInstitucional.ts` | Regra única de acesso institucional e de liberação por plano (RN-02.10) |
| Rotas | INICIO_APLICATIVO, INICIO_PAINEL, painelDoPerfil, atalhosDeAmbiente | `src/routes/destinos.ts` | Destino após entrar e atalhos entre ambientes sem novo login |
| Contexto | titularId, planoAcesso, acessoInstitucional | `src/contexts/SessaoContext.tsx` | Dono dos registros pessoais e plano usado na elegibilidade |
| Componente | IdentificacaoInstitucional, AreaAdministrativa | `src/features/perfil/AcessoInstitucional.tsx` | Perfil de contas administrativas e atalhos para os painéis |
| Adaptador | planoDoTitular | `src/adapters/mock/baseLocal.ts` | Plano de acesso de qualquer titular, inclusive institucional |
| Utilitário | dividirEmParcelas, textoParcelas, montarCondicoes, operacaoPara, novaVigencia, aplicarMudancaVencida, codigoPixDemonstrativo | `src/utils/comercial.ts` | Regras comerciais puras em centavos; fonte única de valores e vigências |
| Serviço | listarPlanos, iniciarPagamento, pagarComCartao, simularRetornoPix, solicitarReembolso, cancelarAssinatura, definirRenovacaoAutomatica, inclusoNoPlano | `src/services/comercial.ts` | Planos, assinatura e pagamentos para as telas |
| Serviço | atualizarDadosPessoais, alterarSenha, solicitarExclusao, montarExportacaoConta | `src/services/conta.ts` | Dados e direitos do titular |
| Serviço | montarRegistros, resumirJornada, INDICADORES, tempoDeParticipacao, fracaoDoConteudo | `src/services/jornada365.ts` | Minha Jornada 365, histórico e progresso a partir de uma lista única |
| Configuração | REGRA_FINANCEIRA_VIGENTE, VALIDADE_PIX_MINUTOS, POLITICA_VIGENCIA, MOTIVOS_CANCELAMENTO | `src/config/comercial.ts` | Parâmetros comerciais propostos da Fase 1 |
| Rótulos | SITUACAO_CONTA, SITUACAO_PAGAMENTO, METODO_PAGAMENTO, OPERACAO_PAGAMENTO, EVENTO_ASSINATURA | `src/features/assinaturas/situacao.ts` | Textos e tons de cada estado |
| Componente | ListaAtalhos, ListaDados, IndicadorApp | `src/features/perfil/Blocos.tsx` | Atalhos, pares rótulo e valor e indicadores que abrem a lista |
| Componente | ValoresPlano, ListaBeneficios, QrIlustrativo, SemContratacaoNaEquipe, textoCobranca, textoFormaPagamento | `src/features/comercial/Comercial.tsx` | Peças de planos, checkout e pagamentos |
| Função | gerarComprovante | `src/features/comercial/comprovante.ts` | Comprovante demonstrativo em texto |
| Hook | useRegistrosAtividade | `src/features/perfil/useRegistrosAtividade.ts` | Registros de atividade do titular |
| Hook | usePreferenciasNotificacao, usePreferenciasDownload | `src/features/perfil/preferencias.ts` | Preferências por conta neste aparelho |
| Função | filtrarRegistros, criteriosNaBusca, criteriosDaBusca, etiquetasCalculadas, ordenarRegistros | `src/utils/crm.ts` | Fonte única de indicadores, listas, segmentos, relatórios e exportação (DT-069) |
| Função | calcularIndicadores, DEFINICOES, criteriosDoFiltro, séries dos gráficos | `src/utils/indicadores.ts` | Números do dashboard e textos "Como cada número é calculado" |
| Função | periodoDaBusca, periodoNaBusca, descreverPeriodo | `src/utils/periodos.ts` | Período na URL e na tela |
| Função | gerarCsvTabela, celulaCsv | `src/utils/csv.ts` | CSV seguro para Excel em português (DT-071) |
| Função | transicaoPermitida, filtrarChamados, calcularMetricasSuporte, filtroChamadosDaBusca | `src/utils/suporte.ts` | Regras e métricas dos pedidos de ajuda (RN-14.7) |
| Serviço | Operador, exigir, registrarOperacao e consultas da gestão | `src/services/gestao.ts` | Autorização no serviço (DT-070) |
| Componente | GraficoBarras, DialogoExportacao, PainelFiltrosCRM, CriteriosEmUso, FiltrosPainel, SeloSituacao | `src/features/administracao/` | Peças do painel (DESIGN_COMPONENTES 5.1) |
| Hook | useOperador, useFiltroPainel | `src/features/administracao/comum.tsx` | Operador da sessão e filtro do dashboard na URL |
| Componente | SeloEditorial, ListaFaltas, PainelPublicacao, HistoricoEditorial, BotoesOrdem, EscolhaDeItens, CampoArquivo, PreviaMidia, Grupo | `src/features/editorial/comum.tsx` | Peças da gestão editorial (DESIGN_COMPONENTES 5.2) |
| Componente | DialogoNovaMidia, DialogoTrocarArquivo | `src/features/editorial/DialogoMidia.tsx` | Cadastro e troca de arquivo de mídia |
| Serviço | editorial | `src/services/editorial.ts` | Operações editoriais com permissão verificada; `useBaseEditorial(id)` em `features/editorial/comum.tsx` |
| Utilitário | editorial | `src/utils/editorial.ts` | Essenciais, fluxo, indicadores, necessidades, calendário, validação de arquivo, `filtrarConteudos` |
| Adaptador | comPrevia | `src/adapters/previa.ts` | Modo de pré-visualização sobre os repositórios |
| Utilitário | avaliarConteudos, decidirComExplicacao, decidirDistribuicao, reservaInedita, situacaoDaDistribuicao | `src/utils/distribuicao.ts` | Motor de distribuição puro (DT-080) |
| Serviço | distribuicao | `src/services/distribuicao.ts` | Áudio do dia, processamento, central, simulador, histórico, configuração e diagnóstico |
| Utilitário | detectarEventos, planejarFila, motivoDeCancelamento, processarItem, permitidoPelaPessoa, proximaJanela, validarModelo, renderizar | `src/utils/relacionamento.ts` | Regras puras das automações (DT-082) |
| Serviço | relacionamento | `src/services/relacionamento.ts` | Automações, modelos, canais, fila, envio avulso, painel e diagnóstico com permissão verificada |
| Utilitário | recomendarConteudos | `src/utils/recomendacoes.ts` | Sugestões pessoais por sinais autorizados (DT-086) |

## 6. Protocolo de retomada

1. Ler esta página e o [INDICE.md](INDICE.md).
2. Consultar [prompts/INDICE_EXECUCAO.md](prompts/INDICE_EXECUCAO.md): etapa atual, último checkpoint e próxima ação. A execução de 08 a 16 está autorizada; não repetir etapas concluídas.
3. Abrir apenas os documentos indicados no índice para a tarefa.
4. Verificar o estado real dos arquivos antes de editar.
5. Ao concluir, atualizar as seções 1 a 5 desta página, o CHANGELOG e as PENDENCIAS.

## 7. Problemas e riscos abertos

- Validações de identidade pendentes: logotipo (PD-001), vetor (PD-004), paleta e fontes (PD-017), divergências das referências (PD-007, PD-008, PD-009, PD-014, PD-015), padrões do admin sem referência (PD-016).
- Limite de monitoramento de arquivos da máquina (PD-081), contornado por polling.
- Prefixo `/app` nas rotas do assinante precisa de validação (PD-084).
- E-mail do autor dos commits locais parece provisório (PD-086). Os commits até o PROMPT 04 já foram enviados com esse e-mail.
- Decisões de acesso e assinatura a validar: momento do número (PD-087), política de acesso (PD-020, PD-021, PD-023, PD-092). Canais de suporte (PD-088) e narração do tutorial (PD-089) dependem da responsável.
- Diretriz de suporte do Master: delegação (PD-090) e transparência ao titular (PD-091) antes do PROMPT 14.
- Decisões financeiras abertas (PD-050 a PD-054) afetam os PROMPTS 12 e 13.
- Prompt 05: Fortemente sem classificação definitiva (PD-098); limiar de conclusão (PD-094); contatos de apoio não verificados, por isso a tela não mostra números (PD-095); ícone de Bem estar aguarda confirmação (PD-099).
- Prompt 06: vídeos e legendas oficiais (PD-101, PD-102), vídeo no iPhone (PD-103), PDF no Android (PD-104), calendário dos retiros (PD-105), edições anteriores (PD-106), coleções de exemplo (PD-107), critério de conclusão (PD-108), nomes das áreas do Explorar (PD-111).
- Logotipo com dourado metálico em degradê, mantido por ser identidade (PD-112).
- Prompt 08: validade do PIX (PD-122), política de vigência e troca de plano (PD-022, PD-123), reembolso (PD-124), envio real de notificações (PD-125), dados da assinatura sem internet (PD-126), exclusão da conta (PD-127), confirmação de e-mail e celular (PD-128), pacote principal acima de 500 kB (PD-129).
- Prompt 07: sincronização e conflitos (PD-113), aparelho compartilhado (PD-114), acesso após vencimento (PD-115), perguntas oficiais (PD-116), notificação real de lembretes (PD-117), calendário abaixo de 360 px (PD-119), sobreposição no cabeçalho com texto extra grande, fora do escopo (PD-120).
- Prompt 10: textos institucionais pela equipe (PD-140), documentos jurídicos (PD-141), alterações editoriais só no navegador de quem editou (PD-142), validação de arquivos no servidor (PD-143), direitos de mídia (PD-144), recomendações por pessoa (PD-145), política de aprovação (PD-146); pacote principal em 597 kB (PD-129).
- Prompt 09: cadastro manual (PD-130) e minha conta administrativa (PD-131) não construídos; Excel e PDF (PD-132); dados administrativos só no navegador (PD-133); SLA (PD-134); preços (PD-135); Fortemente e Retiro Quaresmal na matriz (PD-136); regras das ações de acesso (PD-137); exportação de contatos (PD-138); acesso recente (PD-139); pacote principal em 575 kB (PD-129).
- Prompt 11: configurações demonstrativas a aprovar (PD-147), e-mail e WhatsApp reais (PD-148), agendadores no servidor (PD-149), duplicados pelo conteúdo do arquivo (PD-150), tamanho do pacote (PD-151), tempo da suíte sob carga (PD-152).
- Continuação automática ao atingir o limite de uso (`autoContinueAtUsageLimit`) não está configurada em nenhum arquivo de configuração; retomada depende de checkpoint (prompts/INDICE_EXECUCAO.md).
- Pendências abertas no total: ver [PENDENCIAS.md](PENDENCIAS.md).
