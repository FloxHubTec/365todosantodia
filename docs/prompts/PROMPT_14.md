# PROMPT 14/16 | ADM MASTER FLOXHUB, GOVERNANÇA, SUPORTE GLOBAL E AUDITORIA

Texto integral recebido da responsável em 07/12/2026. Registro de execução em [INDICE_EXECUCAO.md](INDICE_EXECUCAO.md). Complementado pelas diretrizes de [acesso unificado](DIRETRIZ_ACESSO_UNIFICADO.md) e de [gestão integral dos conteúdos](DIRETRIZ_GESTAO_CONTEUDOS.md).

## 1. OBJETIVO

Implementar integralmente o ambiente ADM Master FloxHub, responsável pela governança tecnológica, administração global, controle de permissões, suporte técnico, configurações, monitoramento e auditoria do 365 Todo Santo Dia.

Consultar seletivamente CLAUDE.md, STATUS_DO_PROJETO.md, TOKEN_EFFICIENCY.md, PERMISSOES.md, DESIGN_SYSTEM.md e documentação de segurança e privacidade.

Aplicar todas as diretrizes permanentes.

Reutilizar os módulos administrativos existentes.

Não desenvolver um segundo sistema administrativo independente.

## 2. AUTORIDADE DO ADM MASTER

A FloxHub será a autoridade administrativa máxima da plataforma.

O ADM Master deverá possuir acesso às funcionalidades administrativas necessárias para:

- Gestão integral da operação.
- Gestão de assinantes.
- Gestão editorial.
- Gestão de planos.
- Gestão financeira.
- Configuração de beneficiários.
- Configuração de split.
- Gestão de administradores.
- Criação de funções.
- Concessão de permissões.
- Suporte tecnológico.
- Configuração de integrações.
- Monitoramento.
- Auditoria.
- Diagnóstico.
- Configurações gerais.

A autoridade administrativa não deverá permitir acesso indiscriminado a senhas, credenciais protegidas, dados completos de cartão ou registros íntimos dos assinantes.

## 3. DASHBOARD EXECUTIVO FLOXHUB

Implementar uma visão consolidada contendo indicadores de:

- Assinantes.
- Assinaturas.
- Vendas.
- Receita contratada.
- Remuneração FloxHub.
- Conteúdos.
- Distribuições.
- Automações.
- Administradores.
- Chamados.
- Ocorrências técnicas.
- Falhas registradas.
- Integrações futuras.
- Situação operacional.

Todos os indicadores deverão corresponder aos dados disponíveis.

Permitir detalhamento dos registros.

Não inventar métricas de disponibilidade, infraestrutura, segurança ou desempenho.

## 4. NAVEGAÇÃO GLOBAL

Permitir acesso aos módulos administrativos existentes e às áreas exclusivas do ADM Master.

Organizar o menu por:

- Visão executiva.
- Assinantes.
- Administração 365.
- Conteúdos.
- Distribuição.
- Automações.
- Financeiro.
- Beneficiários.
- Administradores.
- Funções e permissões.
- Suporte.
- Monitoramento.
- Logs e auditoria.
- Integrações.
- Configurações.

Reutilizar as páginas administrativas existentes sempre que possível.

Não duplicar formulários, tabelas ou serviços.

## 5. GESTÃO DE ADMINISTRADORES

Implementar cadastro e gerenciamento demonstrativo de administradores.

Prever:

- Nome.
- Fotografia opcional.
- E-mail.
- Telefone.
- Função.
- Departamento.
- Status.
- Data de criação.
- Último acesso conhecido.
- Permissões.
- Escopo de dados.
- Histórico administrativo.

Permitir:

- Criar administrador.
- Editar.
- Atribuir função.
- Conceder permissões.
- Revogar permissões.
- Suspender.
- Reativar.
- Arquivar.

Essas operações deverão ser exclusivas do ADM Master.

Não permitir que administradores subordinados criem outros administradores ou alterem suas próprias permissões.

## 6. FUNÇÕES PERSONALIZADAS

Implementar criação dinâmica de funções administrativas.

Não limitar a plataforma a um conjunto fixo de funções.

Exemplos:

- Administrador geral 365.
- Gestor editorial.
- Editor de conteúdos.
- Responsável financeiro.
- Atendimento.
- Analista de relacionamento.
- Consultor autorizado.

Cada função poderá possuir:

- Nome.
- Descrição.
- Permissões.
- Escopo.
- Status.
- Histórico.
- Administradores vinculados.

Permitir criar, editar, duplicar e arquivar funções.

Preservar histórico de alterações.

## 7. MATRIZ DE PERMISSÕES

Implementar uma matriz granular organizada por:

- Ambiente.
- Módulo.
- Submódulo.
- Ação.
- Função.
- Administrador.
- Escopo de dados.

Prever permissões de:

- Visualizar.
- Criar.
- Editar.
- Excluir.
- Aprovar.
- Publicar.
- Despublicar.
- Agendar.
- Arquivar.
- Exportar.
- Gerenciar.
- Solicitar.
- Autorizar.

Criar permissões especiais para operações críticas, especialmente financeiras.

Definir uma regra determinística de resolução de conflitos entre funções e permissões individuais, respeitando restrições não delegáveis.

Documentar a regra adotada.

## 8. RESTRIÇÕES NÃO DELEGÁVEIS

Manter exclusivamente sob autoridade do ADM Master:

- Criação de administradores.
- Criação de funções administrativas.
- Concessão de permissões.
- Revogação de permissões.
- Configuração de integrações.
- Configuração de beneficiários.
- Alteração da regra de split.
- Central de Logs e Auditoria.
- Visualização global de suporte.

Não permitir a concessão indireta dessas atribuições por meio de funções personalizadas.

Não permitir elevação de privilégios.

## 9. SIMULADOR DE PERMISSÕES

Implementar uma ferramenta para verificar a experiência de determinada função ou administrador.

Permitir consultar:

- Módulos acessíveis.
- Menus disponíveis.
- Rotas autorizadas.
- Ações permitidas.
- Ações bloqueadas.
- Escopo dos dados.
- Restrições especiais.
- Permissões efetivas.

Permitir identificar conflitos.

A simulação não deverá alterar automaticamente permissões reais da demonstração.

## 10. VISÃO GLOBAL DOS TRÊS AMBIENTES

Implementar uma central de visualização contendo:

- Visualizar como assinante.
- Visualizar como administrador 365.
- Retornar ao ADM Master.

Utilizar as interfaces reais dos respectivos ambientes.

Não criar réplicas estáticas ou versões paralelas das telas.

Permitir consultar a experiência correspondente ao perfil e às permissões selecionadas.

Não exigir credenciais de outros usuários.

## 11. VISUALIZAR COMO ASSINANTE

Permitir selecionar um assinante demonstrativo por:

- Nome.
- Número exclusivo.
- E-mail.
- Identificador autorizado.

Apresentar a experiência correspondente considerando:

- Perfil.
- Plano.
- Vigência.
- Benefícios.
- Conteúdos disponíveis.
- Áudio diário atribuído.
- Categorias.
- Jornadas.
- Notificações.
- Elegibilidade.
- Restrições.
- Preferências de visualização autorizadas.

Reutilizar as páginas reais do aplicativo.

Permitir testar diferentes dimensões de visualização.

Não registrar progresso, consumo, downloads ou atividades pessoais durante a sessão de suporte.

Não realizar pagamentos, alterações de conta ou ações em nome do assinante por meio do modo de visualização.

## 12. VISUALIZAR COMO ADMINISTRADOR

Permitir selecionar um administrador ou função.

Apresentar a experiência correspondente às permissões efetivas.

Validar:

- Menu.
- Módulos.
- Indicadores.
- Filtros.
- Relatórios.
- Botões.
- Ações permitidas.
- Ações bloqueadas.
- Escopo financeiro.
- Restrições.

Não executar operações administrativas ou financeiras em nome do administrador visualizado.

Não permitir que a sessão de visualização conceda privilégios adicionais.

## 13. SEGURANÇA DO MODO DE SUPORTE

O modo de visualização deverá ser inicialmente somente para leitura.

Apresentar identificação clara de que se trata de uma sessão administrativa de suporte.

Permitir retornar ao ADM Master a qualquer momento.

Preparar:

- Identificador da sessão.
- Administrador responsável.
- Usuário visualizado.
- Motivo.
- Chamado relacionado, quando aplicável.
- Horário de início.
- Horário de encerramento.

Registrar eventos de auditoria.

Não utilizar autenticação real em nome do usuário.

Não implementar controle remoto do dispositivo.

## 14. PROTEÇÃO DOS DADOS PRIVADOS

Durante visualização e diagnóstico, não disponibilizar:

- Textos do diário.
- Respostas privadas.
- Registros emocionais.
- Textos de gratidão.
- Metas pessoais.
- Tarefas privadas.
- Senhas.
- Tokens.
- Credenciais.
- Dados completos de cartões.

Nas telas que contenham informações privadas, utilizar dados fictícios ou representações mascaradas.

A restrição deverá existir na origem dos dados de suporte, não apenas na apresentação visual.

A autorização definitiva deverá ser implementada no backend na segunda fase.

## 15. CENTRAL DE SUPORTE TECNOLÓGICO

Consolidar os chamados implementados no PROMPT 09.

Permitir:

- Consultar chamados encaminhados.
- Atribuir responsáveis.
- Classificar ocorrências.
- Registrar análise.
- Consultar diagnóstico.
- Relacionar eventos técnicos.
- Registrar correção.
- Atualizar status.
- Resolver.
- Reabrir.

Preparar filtros por:

- Assinante.
- Administrador.
- Categoria.
- Período.
- Prioridade.
- Responsável.
- Status.
- Módulo.

Não inventar prazos contratuais de atendimento.

## 16. DIAGNÓSTICO INDIVIDUALIZADO

Preparar ferramentas para investigar:

- Falhas de login.
- Problemas de sessão.
- Acesso indevidamente bloqueado.
- Plano não reconhecido.
- Conteúdo indisponível.
- Áudio não reproduzido.
- Vídeo indisponível.
- E-book não encontrado.
- Jornada não liberada.
- Falha de salvamento.
- Download interrompido.
- Problema de instalação.
- Erro de sincronização.
- Pagamento não atualizado.
- Automação não executada.
- Problemas de acessibilidade.

Utilizar informações técnicas minimizadas.

Diferenciar informações simuladas, locais, reportadas e futuramente verificadas pelo servidor.

Não apresentar diagnóstico fictício como ocorrência real.

## 17. MONITORAMENTO OPERACIONAL

Implementar uma central demonstrativa de monitoramento.

Prever:

- Versão da aplicação.
- Estado dos serviços simulados.
- Ocorrências por módulo.
- Erros de reprodução.
- Erros de carregamento.
- Falhas de armazenamento.
- Eventos de sincronização.
- Falhas de automação.
- Divergências financeiras.
- Problemas de permissão.

Preparar futura integração com serviços de observabilidade.

Não inventar métricas de infraestrutura ou disponibilidade.

Identificar claramente dados demonstrativos.

## 18. CENTRAL DE LOGS E AUDITORIA

Implementar módulo exclusivo do ADM Master.

Prever categorias:

- Autenticação.
- Sessão.
- Acesso.
- Navegação.
- Conteúdos.
- Distribuição.
- Operações administrativas.
- Alterações de permissões.
- Publicações.
- Operações financeiras.
- Beneficiários.
- Split.
- Saques.
- Automações.
- Exportações.
- Suporte.
- Integrações.
- Erros.
- Sincronização.

Registrar os eventos administrativos relevantes dos próprios usuários ADM Master.

Não permitir delegação de acesso à Central de Logs e Auditoria.

## 19. ESTRUTURA DOS LOGS

Cada evento deverá possuir, quando aplicável:

- Identificador.
- Categoria.
- Tipo de ação.
- Data e horário.
- Responsável.
- Perfil.
- Módulo.
- Recurso relacionado.
- Resultado.
- Identificador de correlação.
- Origem.
- Contexto técnico minimizado.

Preparar registros de alterações anteriores e posteriores somente quando não incluírem informações privadas ou sensíveis.

Não registrar senhas, tokens, chaves privadas, dados completos de cartão ou conteúdo íntimo.

## 20. FILTROS E CONSULTA DE LOGS

Permitir pesquisa por:

- Usuário.
- Administrador.
- Número de assinante.
- Período.
- Data.
- Horário.
- Categoria.
- Módulo.
- Ação.
- Resultado.
- Dispositivo reportado.
- Identificador de correlação.
- Chamado relacionado.

Disponibilizar detalhamento individual e linha do tempo.

Preparar exportação CSV, Excel e PDF conforme recursos disponíveis.

Registrar a exportação como evento administrativo.

## 21. INTEGRIDADE DA AUDITORIA

Preparar arquitetura futura de registros protegidos contra alterações indevidas.

Na primeira fase, não permitir edição manual pela interface.

Não declarar que armazenamento local garante imutabilidade ou integridade criptográfica.

A proteção efetiva, retenção, controle de acesso e armazenamento seguro serão implementados na segunda fase.

Não excluir registros automaticamente sem política autorizada.

## 22. CONFIGURAÇÕES GERAIS

Implementar central de configurações autorizadas para:

- Informações institucionais.
- Domínio.
- Idioma.
- Fuso horário.
- Moeda.
- Canais de suporte.
- Configurações editoriais.
- Configurações comerciais.
- Configurações financeiras.
- Parâmetros de distribuição.
- Preferências operacionais.
- Segurança.
- Retenção de dados, como preparação.

Não inventar definições jurídicas, comerciais ou financeiras definitivas.

## 23. CENTRAL DE INTEGRAÇÕES

Preparar interfaces para futuras integrações com:

- Supabase.
- Autenticação.
- Banco de dados.
- Armazenamento.
- Asaas.
- Mercado Pago.
- WhatsApp.
- E-mail.
- Webhooks.
- Notificações push.
- Monitoramento.

Apresentar claramente a situação demonstrativa das integrações.

Não exibir serviços não conectados como efetivamente ativos.

Não solicitar ou armazenar credenciais reais.

Não conectar serviços externos.

## 24. CONFIGURAÇÕES DE SEGURANÇA

Preparar interfaces e requisitos futuros para:

- Sessões administrativas.
- Autenticação reforçada.
- Autorização efetiva.
- Controle de dispositivos.
- Revogação de sessões.
- Alertas de segurança.
- Backup.
- Recuperação.
- Retenção.
- Proteção de dados.

Não declarar esses mecanismos como segurança efetiva antes da integração real.

## 25. OPERAÇÕES CRÍTICAS

Preparar confirmações reforçadas para:

- Alteração de permissões.
- Suspensão de administradores.
- Alteração de beneficiários.
- Alteração de regras financeiras.
- Configurações de integração.
- Exportações sensíveis.
- Solicitações financeiras.

Registrar justificativa e responsável quando necessário.

Não permitir operações irreversíveis indevidas.

## 26. TESTES OBRIGATÓRIOS

Validar:

- Gestão de administradores.
- Funções personalizadas.
- Matriz de permissões.
- Concessão e revogação.
- Restrições não delegáveis.
- Impedimento de elevação de privilégios.
- Visualização como assinante.
- Visualização como administrador.
- Retorno ao ADM Master.
- Ausência de efeitos colaterais nas sessões de suporte.
- Proteção de registros privados.
- Suporte.
- Diagnóstico.
- Auditoria.
- Filtros de logs.
- Exportações.
- Configurações.
- Acesso financeiro.
- Separação de beneficiários.
- Responsividade.
- Acessibilidade.
- Tipagem.
- Build.
- Análise estática.
- Regressão dos ambientes.

## 27. DOCUMENTAÇÃO E CONTINUIDADE

Atualizar PERMISSOES.md, SEGURANCA_E_PRIVACIDADE.md, STATUS_DO_PROJETO.md, CHANGELOG.md e demais documentos diretamente afetados.

Registrar limitações da segurança simulada.

Aplicar todas as diretrizes permanentes de design, UX Writing e economia de tokens.

Não realizar integrações reais.

Apresentar relatório conciso e registrar checkpoint.

Após cumprimento dos critérios técnicos, avançar automaticamente para o PROMPT 15.

FIM DO PROMPT 14/16.
