# Permissões

Fonte oficial do modelo de acesso. As regras de governança estão em [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) (RN-08 e RN-09) e não são repetidas aqui.

Fase 1: experiência simulada (menus e botões filtrados por uma matriz fictícia). Fase 2: autorização efetiva no backend e com RLS no PostgreSQL. Esconder na interface não substitui a verificação no servidor.

## 1. Perfis

| Perfil | Ambiente | Origem das permissões |
|---|---|---|
| Assinante | 01 | Fixas: só os próprios dados e os conteúdos do plano |
| Administrador 365 | 01 e 02 | No app, acesso institucional (seção 7). No painel, funções e permissões concedidas pela FloxHub |
| ADM Master FloxHub | 01, 02 e 03 | Total. Não pode ser alterado por nenhum outro perfil |

Login único para os três perfis; o destino após entrar é sempre Hoje (seção 7).

## 2. Modelo

```
Permissão = módulo + ação + escopo
Administrador recebe: funções (conjuntos de permissões) + permissões individuais (concessões ou negações)
```

Resolução proposta [P]: negação individual > concessão individual > permissões das funções. Sem permissão explícita, o acesso é negado.

### Ações

`visualizar`, `criar`, `editar`, `excluir`, `publicar`, `agendar`, `aprovar`, `exportar`, `autorizar`, `gerenciar`.

### Escopos de dados [P]

| Escopo | Significado |
|---|---|
| `todos` | Todos os registros do módulo |
| `proprios` | Apenas registros criados pelo administrador |
| `conta_365` | Apenas dados financeiros da beneficiária 365 |
| `agregado` | Apenas números agregados, sem dados pessoais |

## 3. Catálogo de módulos e ações aplicáveis

Chave técnica entre parênteses. "Delegável" indica se pode ser concedido a administradores 365.

| Módulo | Ações aplicáveis | Delegável |
|---|---|---|
| Dashboard (`dashboard`) | visualizar | Sim |
| Assinantes (`assinantes`) | visualizar, criar, editar, exportar | Sim |
| CRM e fichas (`crm`) | visualizar, exportar | Sim |
| Planos e benefícios (`planos`) | visualizar, criar, editar; `aprovar` para preço, condições, ativar, desativar, arquivar e descartar versão futura; `gerenciar` para benefícios e matriz de conteúdos | Sim |
| Assinaturas, vencimentos, renovações e cancelamentos (`assinaturas`) | visualizar, exportar | Sim |
| Segmentos e etiquetas (`segmentos`) | visualizar, criar, editar, excluir | Sim |
| Observações administrativas (`observacoes`) | visualizar, criar, editar | Sim |
| Indicadores de engajamento (`engajamento`) | visualizar (só contagens de uso; nunca diário, humor ou registros pessoais) | Sim |
| Gestão de acessos (`acessos`) | visualizar; `autorizar` para liberação excepcional, extensão, suspensão e restauração, sempre com justificativa | Sim |
| Programação dos áudios diários (`audios_diarios`) | visualizar, agendar (o áudio em si é um conteúdo) | Sim |
| Conteúdos e bibliotecas (`conteudos`) | visualizar, criar, editar, aprovar, agendar, publicar, despublicar, arquivar, excluir, previsualizar, exportar | Sim |
| Séries, cursos, Travessias e retiros (`jornadas`) | visualizar, criar, editar, aprovar, agendar, publicar, despublicar, arquivar, excluir, previsualizar | Sim |
| Categorias e subcategorias (`categorias`) | visualizar, criar, editar, arquivar, excluir | Sim |
| Biblioteca de mídias (`midias`) | visualizar, criar, editar, arquivar, excluir | Sim |
| Autores e apresentadores (`autores`) | visualizar, criar, editar, arquivar | Sim |
| Perguntas do diário (`perguntas_diario`) | visualizar, criar, editar, aprovar, agendar, publicar, despublicar, arquivar, excluir, previsualizar | Sim |
| Modelos do planner (`modelos_planner`) | visualizar, criar, editar, aprovar, agendar, publicar, despublicar, arquivar, excluir, previsualizar | Sim |
| Hoje, Evangelho, mensagens, módulos e Explorar (`areas_app`) | visualizar, editar, agendar | Sim |
| Institucional e canais de suporte (`institucional`) | visualizar, editar | Sim |
| Central, calendário e pendências editoriais (`editorial`) | visualizar, exportar | Sim |
| Central de distribuição, histórico e simulador (`distribuicao`) | visualizar, gerenciar, exportar | Sim |
| Automações, modelos de mensagem e fila (`automacoes`) | visualizar, criar, editar, gerenciar | Sim |
| Notificações (`notificacoes`) | visualizar, criar, agendar | Sim |
| Marketing e comunicações (`marketing`) | visualizar, criar, editar, exportar | Sim |
| Central financeira, dashboard (`financeiro`) | visualizar, exportar | Sim, escopo `conta_365` ou `agregado` |
| Vendas (`vendas`) | visualizar, exportar | Sim |
| Transações, cobranças PIX e cartão, estornos e contestações (`transacoes`) | visualizar, exportar, gerenciar (cancelar cobrança em aberto) | Sim |
| Recorrência e contas a receber (`recebimentos`) | visualizar, exportar | Sim |
| Tarifas (`tarifas`) | visualizar | Sim |
| Reembolsos (`reembolsos`) | visualizar, criar (registrar pedido), aprovar (decidir) | Sim |
| Conciliação (`conciliacao`) | visualizar, gerenciar (marcar em análise) | Sim |
| Cupons (`cupons`) | visualizar, criar, editar, gerenciar (ativar, pausar, encerrar) | Sim |
| Ajustes financeiros (`ajustes_financeiros`) | visualizar, criar | **Não** (só ADM Master na demonstração) |
| Saques próprios (`saques`) | visualizar, criar | Sim, somente escopo `conta_365` |
| Distribuição financeira, simulador e conciliação do split (`distribuicao_financeira`) | visualizar, exportar | Sim |
| Carteira, extrato e recebimentos futuros da própria empresa (`carteira`) | visualizar, exportar | Sim, somente escopo `conta_365` |
| Relatórios (`relatorios`) | visualizar, exportar | Sim |
| Suporte (`suporte`) | visualizar, criar (registrar pedido em nome da pessoa), editar (responder, nota interna, status, prioridade, responsável), encaminhar (à FloxHub). Status de análise técnica e ocorrências técnicas são só do ADM Master | Sim |
| Administradores e funções (`governanca`) | todas | **Não** |
| Integrações (`integracoes`) | todas | **Não** |
| Beneficiários e split (`split`) | todas | **Não** (365 vê a divisão das vendas pelo módulo `distribuicao_financeira`) |
| Configuração do motor e diagnóstico (`config_distribuicao`) | todas | **Não** |
| Logs e Auditoria (`auditoria`) | todas | **Não, em hipótese alguma** |
| Infraestrutura e LGPD (`infraestrutura`) | todas | **Não** |

### Regras do PROMPT 12 (central financeira) [C]
- Decidir reembolso (`reembolsos:aprovar`), cancelar cobrança (`transacoes:gerenciar`), marcar conciliação em análise (`conciliacao:gerenciar`), ativar ou pausar cupom (`cupons:gerenciar`) e registrar ajuste (`ajustes_financeiros:criar`) são conferidos no serviço, não só na tela, e exigem justificativa quando mudam valores ou situações.
- Financeiro consolidado do ADM Master (C18) exige `split:visualizar`; conciliação (C19) e ocorrências (C21) do ADM Master reutilizam as telas da administração.
- Nenhuma tela financeira mostra diário, registros emocionais ou dados de cartão.

### Regras do PROMPT 13 (split, carteiras e saques) [C]
- Carteira própria: o ADM Master opera a da FloxHub e consulta a do 365 somente para leitura; quem tem `carteira:visualizar` na equipe do 365 vê só a do 365. O serviço confere a carteira em toda leitura, exportação e saque (RN-18.10).
- Decisão de 22/12/2026: só o ADM Master pede saque. A função Gestão completa 365 (Padre Alex e gestora) aprova reembolso e apenas consulta saques.
- Saque exige `saques:criar` e só sai da carteira própria; pedido para a outra empresa é recusado como falta de permissão, mesmo para o ADM Master.
- Exportar extrato exige `carteira:exportar` e fica registrado. Indicadores de carteira só aparecem a quem abre a carteira.
- Regras de split (C16, C17), beneficiários (C14, C15) e todos os saques (C20) exigem o módulo `split`, não delegável. A configuração do provedor, agora na tela de Integrações (C11), exige `integracoes`.
- Integrações (C11) exigem o módulo `integracoes`, não delegável: só o ADM Master lê (`visualizar`) e altera ou testa credenciais (`gerenciar`). O valor do segredo é só de escrita e nunca volta à interface.
- O painel da FloxHub (C18) exige `split:visualizar`; o do 365 (B40), `distribuicao_financeira:visualizar`.


### Regras do PROMPT 14 (governança, suporte global e auditoria) [C]
- Regra de resolução, a mesma em menu, rota, botão, serviço, simulador e matriz (`utils/permissoes.ts`): ação inexistente no módulo, negada; ADM Master, permitida; conta não administrativa, negada; administrador suspenso ou arquivado, negada; módulo não delegável, negada (mesmo com função ou concessão); negação individual, negada; concessão individual com escopo válido, permitida; alguma função ativa com a permissão, permitida; senão, negada (RN-19.3).
- Administradores, funções, concessões e revogações: só o ADM Master (`governanca`), com motivo e histórico. Ninguém altera as próprias permissões; a conta ADM Master não recebe individuais e não é suspensa pela governança. Função e concessão nunca levam módulo exclusivo do ADM Master (sem elevação de privilégio).
- Simulador de permissões e matriz só leem: nada muda nas permissões reais.
- Sessão de suporte (seção 6) implementada: telas reais num quadro, identidade de leitura sem senha, gravação recusada na origem, dados íntimos vazios na origem, ações administrativas bloqueadas, início e fim na auditoria.
- Configurações gerais, monitoramento e privacidade exigem `infraestrutura`; integrações e canais, `integracoes`; Central de Logs, `auditoria`. Todos não delegáveis.
- Interruptor de módulos (C08, PD-168): só o ADM Master (`governanca:gerenciar`) desativa um módulo inteiro, com motivo. O módulo desativado é negado a administradores mesmo com função ou concessão, em menu, rota, serviço e servidor; o ADM Master nunca é afetado. Dashboard, Suporte e os módulos exclusivos do Master não podem ser desligados. As permissões continuam guardadas e voltam a valer ao ativar.
### Regras do PROMPT 09 (gestão de assinantes) [C]

- Cada ação é verificada no serviço, não só escondida na tela (`exigir` em `services/gestao.ts`, `gestaoPlanos.ts`, `suporte.ts` e `relatorios.ts`). Sem a permissão, o serviço recusa com a mensagem de acesso negado.
- Exportações (assinantes e relatórios) exigem a ação `exportar` do módulo e ficam registradas com quantidade, colunas e filtros, sem o conteúdo exportado.
- Observações administrativas marcadas como "visível só à FloxHub" aparecem apenas ao ADM Master.
- Ocorrências técnicas do suporte, contexto técnico completo e o status "Em análise técnica" são exclusivos do ADM Master.
- A busca global procura só nos módulos que o perfil pode ver. Identificador técnico só aparece ao ADM Master.
- A Coordenação 365 de demonstração tem relatórios negados individualmente, sem exportar, sem alterar preço e sem autorizar acessos, para que a demonstração mostre os bloqueios.
- "Visualizar como" (prévia de assinante e de administrador) é exclusivo do ADM Master, somente leitura e registrado. A sessão de suporte completa segue a seção 6 e chega no PROMPT 14.

### Regras do PROMPT 10 (gestão editorial) [C]

- Cada ação editorial é verificada em `services/editorial.ts` com `exigir`; o menu e os botões só refletem a mesma regra (DT-070, DT-079).
- Publicar ou programar a partir do rascunho exige também `aprovar` no módulo. Quem só tem `publicar` publica o que já foi aprovado (RN-15.3, PD-146).
- Excluir vale só para item nunca publicado e sem vínculos; o restante é arquivado (RN-15.4). Só o ADM Master exclui conteúdo ou jornada já publicados (decisão de 22/12/2026).
- Exportar a Biblioteca de conteúdos exige `conteudos.exportar`; exportar as Pendências editoriais exige `editorial.exportar`. O arquivo leva só a lista filtrada e as colunas escolhidas, sem dado de assinante, e a operação é registrada. Nenhuma função de demonstração da equipe tem essas ações; o ADM Master tem.
- A pré-visualização exige `conteudos.previsualizar` e só funciona dentro do quadro da administração, com sessão de equipe (RN-15.13, DT-076).
- A base editorial nunca contém diário, humor, respostas ou dados de assinantes; nenhuma tela editorial mostra dado pessoal.
- A função de demonstração Editorial cadastra conteúdos, séries e perguntas e publica o que foi aprovado; não aprova, não arquiva, não exclui e não altera categorias, áreas do aplicativo nem textos institucionais. A Coordenação 365 só visualiza.

### Regras do PROMPT 11 (distribuição, automações e comunicações) [C]

- Permissões verificadas em `services/distribuicao.ts` e `services/relacionamento.ts` com `exigir`; menu e botões só refletem a mesma regra.
- Central, histórico e simulador exigem `distribuicao.visualizar`. Processar o dia exige `distribuicao.gerenciar` e é registrado; exportar o histórico exige `distribuicao.exportar` e é registrado. O simulador não grava nada.
- Configurar o motor e diagnosticar um assinante é exclusivo do ADM Master (`config_distribuicao`, não delegável). Cada versão exige motivo e é registrada. O diagnóstico mostra só referências (RN-16.17).
- Automações: `criar` para nova automação, novo modelo e duplicar; `editar` para rascunho e modelo; `gerenciar` para editar automação ativa ou modelo usado por ela, mudar o status de automação ou modelo e processar a fila (RN-16.10).
- Envio avulso (B35) exige `notificacoes.criar`; programar para uma data exige `notificacoes.agendar`. Sem `agendar`, o envio fica em rascunho.
- Configuração dos canais exige `marketing.editar`. E-mail e WhatsApp não podem ser ativados na Fase 1.
- Nenhuma tela de automação, fila ou comunicação mostra diário, humor, planner ou texto montado da mensagem; a fila guarda só referências (RN-07.9, RN-16.14).
- Funções de demonstração: a Coordenação 365 visualiza central, automações, notificações e comunicações e cria rascunhos de automação e de envio avulso, sem processar o dia, sem ativar e sem processar a fila; a função Editorial visualiza a central de distribuição.

## 4. Bloqueios absolutos

Valem para qualquer função ou permissão individual criada, inclusive por erro de configuração:

1. Nenhum administrador 365 acessa `auditoria`, `governanca`, `integracoes`, `split`, `config_distribuicao`, `infraestrutura`.
2. Ninguém, nem o ADM Master, lê conteúdo de diário, humor, gratidão ou respostas de exercícios.
3. Nenhum administrador altera as próprias permissões.
4. Nenhum administrador 365 solicita saque de recursos da FloxHub nem vê credenciais ou movimentações particulares da FloxHub.

Na Fase 2 esses bloqueios devem existir no banco (políticas RLS e funções), não apenas na interface.

## 5. Funções de exemplo para a Fase 1 [P]

Apenas dados fictícios de demonstração. As funções reais serão criadas pela FloxHub.

| Função de exemplo | Módulos |
|---|---|
| Editorial | conteúdos e jornadas (criar, editar, agendar, publicar, pré-visualizar), mídias (enviar), perguntas do diário, programação dos áudios diários; visualização de categorias, autores, áreas, institucional e central editorial |
| Relacionamento | assinantes (visualizar), CRM, notificações, automações, suporte |
| Financeiro 365 | central financeira (`conta_365`, visualizar e exportar), vendas, transações e recebimentos (visualizar e exportar), tarifas, conciliação e cupons (visualizar), reembolsos (visualizar e registrar pedido, sem decidir), saques, distribuição financeira (visualizar e exportar), carteira do 365 (visualizar e exportar), relatórios (visualizar e exportar) |
| Coordenação 365 | dashboard e visualização de todos os módulos delegáveis; na central financeira, consulta de vendas, transações, recebimentos, tarifas, reembolsos e cupons, sem exportar, decidir, cancelar nem ver conciliação; distribuição financeira só para consulta, sem carteira e sem saques |

## 6. Sessão de suporte do ADM Master (diretriz de 06/12/2026)

A FloxHub, como ADM Master e responsável pelo suporte tecnológico, tem visão global de ambientes, módulos, configurações e ferramentas (RF-410 a RF-416). Regras:

1. **Somente leitura** no início. A sessão é identificada na tela como "Sessão de suporte" e pode ser encerrada a qualquer momento.
2. **Mesmas interfaces**: visualizar como assinante ou como administrador 365 reutiliza as telas reais, com os dados daquele usuário. Nenhuma versão paralela.
3. **Sem senha do usuário**: o diagnóstico nunca pede nem usa a senha de quem está sendo atendido.
4. **Dados que continuam bloqueados** mesmo na sessão de suporte: diário, humor, gratidão e respostas de exercícios (bloqueio 2 da seção 4), registros emocionais sensíveis, senhas, credenciais e informações financeiras protegidas. Na tela aparecem como "Conteúdo privado do assinante".
5. **Auditoria**: início, encerramento e ações relevantes da sessão vão para a Central de Logs e Auditoria (C23), com quem atendeu, quem foi atendido, horário e motivo.
6. **Correções** só pelas funcionalidades administrativas autorizadas (por exemplo, Gestão de acessos), nunca editando dados pela visualização.
7. Fase 1: simulado com dados fictícios (PROMPT 14). Fase 2: autorização efetiva no servidor, diagnóstico real e auditoria imutável.

A delegação de partes da Central de suporte a administradores 365 foi decidida em 16/12/2026 (PD-090): vale a matriz da seção 5 (visualizar, criar, editar, encaminhar), e a análise técnica, as ocorrências técnicas e o contexto técnico completo continuam exclusivos do ADM Master. A escrita dos chamados passa pelo servidor (`/api/suporte/escrita`), que confere o perfil e grava com `service_role`; o assinante só lê e atende os próprios pedidos.

## 7. Acesso unificado e navegação entre ambientes (diretriz de 07/12/2026)

Texto integral em [prompts/DIRETRIZ_ACESSO_UNIFICADO.md](prompts/DIRETRIZ_ACESSO_UNIFICADO.md). Regras de acesso:

1. **Uma identidade, uma sessão**. Entrar leva qualquer perfil a Hoje. Abrir um painel autorizado não pede novo login nem troca de perfil.
2. **Camadas distintas**: identidade autenticada (sessão), função administrativa (perfil e funções), ambiente aberto (rota), permissões efetivas (`pode`, sempre calculadas pela conta, nunca pelo ambiente) e contexto de suporte (seção 6).
3. **Acesso institucional** (RN-02.10): administrador ativo e ADM Master usam o app sem assinatura comercial, com todos os planos liberados, e não contam como assinantes.
4. **Registros pessoais por conta**: diário, planner, favoritos, progresso e foto pertencem ao titular da sessão (o assinante ou, para contas administrativas, o próprio usuário). Usar o app com a própria conta não é sessão de suporte e não mascara nada.
5. **Atalhos**: Perfil, seção "Área administrativa" (só contas com painel). Administrador 365: "Acessar painel administrativo 365". ADM Master: esse e "Acessar ADM Master". Nos painéis: "Voltar ao aplicativo" fixo no cabeçalho e, no menu, o outro painel que a conta pode abrir.
6. **Sem redução de autorização**: assinante não abre `/admin` nem `/master`; administrador 365 não abre `/master`; bloqueios da seção 4 valem em qualquer ambiente. As guardas de rota continuam sendo a verificação demonstrativa.

