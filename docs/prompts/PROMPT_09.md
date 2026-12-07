# PROMPT 09/16 | DASHBOARD ADMINISTRATIVO, CRM DE ASSINANTES E SUPORTE TÉCNICO

Texto integral recebido da responsável em 07/12/2026. Registro de execução em [INDICE_EXECUCAO.md](INDICE_EXECUCAO.md).

## 1. OBJETIVO

Implementar o ambiente administrativo operacional do 365 Todo Santo Dia, incluindo dashboard interativo, CRM de assinantes, fichas individuais, gestão de planos, assinaturas, acessos, relacionamento, relatórios e central de suporte.

Atue como engenheiro frontend sênior, arquiteto de software, Product Designer e especialista em sistemas SaaS, CRM, Business Intelligence, gestão de assinaturas, governança e suporte tecnológico.

Antes de iniciar, consulte de maneira direcionada:

- CLAUDE.md.
- STATUS_DO_PROJETO.md.
- TOKEN_EFFICIENCY.md.
- DESIGN_SYSTEM.md.
- MATRIZ_DE_CONTEUDOS.md.
- PERMISSOES.md.
- Seções pertinentes da arquitetura, requisitos, regras de negócio e modelo de dados.
- Diretriz permanente de gestão integral, visão global e suporte ADM Master.
- Diretrizes permanentes de UX Writing e proibição de estética associada à inteligência artificial.
- Implementações dos PROMPTS 01 a 08 diretamente relacionadas a esta etapa.

Verifique as estruturas administrativas criadas no PROMPT 03.

Reutilize componentes, layouts, serviços e contratos de dados existentes.

Não repetir integralmente a leitura da documentação.

Não reconstruir funcionalidades anteriormente aprovadas.

## 2. ESCOPO AUTORIZADO

Implementar:

- Dashboard administrativo.
- Indicadores interativos.
- Gráficos interativos.
- CRM de assinantes.
- Busca global administrativa.
- Ficha individual do assinante.
- Gestão de planos.
- Gestão de assinaturas.
- Gestão autorizada de acessos.
- Segmentação da base.
- Acompanhamento de vencimentos.
- Acompanhamento de renovações.
- Histórico de cancelamentos.
- Indicadores de engajamento permitidos.
- Histórico de relacionamento.
- Central de suporte.
- Solicitações de atendimento.
- Diagnóstico técnico demonstrativo.
- Relatórios.
- Exportação de dados autorizados.
- Aplicação das permissões simuladas.
- Preparação para visualização global pelo ADM Master.

Utilizar exclusivamente dados fictícios e serviços simulados.

Não implementar backend ou integrações reais.

## 3. HIERARQUIA ADMINISTRATIVA

Preservar obrigatoriamente a hierarquia estabelecida.

### ADM MASTER FLOXHUB

Responsável pela governança integral, suporte tecnológico, manutenção, configurações, segurança, permissões, integrações e auditoria.

Possui autoridade sobre os ambientes administrativos da plataforma, respeitando a privacidade dos registros pessoais dos assinantes.

### ADMINISTRAÇÃO 365 TODO SANTO DIA

Ambiente destinado ao Padre Alex e aos integrantes autorizados de sua equipe.

Cada administrador deverá visualizar exclusivamente os módulos, informações e ações permitidos pela FloxHub.

Nenhum administrador subordinado poderá elevar suas próprias permissões.

A criação de administradores, atribuição de funções e gerenciamento avançado de permissões permanecerão sob responsabilidade do ADM Master.

A implementação completa dessa governança ocorrerá no PROMPT 14.

## 4. IDENTIDADE VISUAL ADMINISTRATIVA

Utilizar a abordagem desktop-first estabelecida no Design System.

O ambiente administrativo deverá possuir aparência profissional, adequada à utilização prolongada e à análise de informações.

Priorizar:

- Superfícies sólidas.
- Identidade institucional.
- Verde profundo.
- Dourado fosco em elementos selecionados.
- Fundos neutros quando necessários à legibilidade.
- Tabelas organizadas.
- Indicadores claros.
- Gráficos funcionais.
- Hierarquia visual.
- Espaçamentos consistentes.
- Iconografia vetorial discreta.

É proibido utilizar:

- Sparkles e símbolos associados à inteligência artificial.
- Varinhas mágicas.
- Robôs decorativos.
- Glow.
- Blur decorativo.
- Pontos luminosos artificiais.
- Degradês decorativos.
- Glassmorphism decorativo.
- Sombras luminosas.
- Fundos abstratos artificiais.
- Travessões como recurso de pontuação nas interfaces.
- Linguagem artificial ou excessivamente genérica.

Não transformar o dashboard em uma coleção excessiva de cards.

Não utilizar efeitos visuais que dificultem a análise dos dados.

A sofisticação deverá resultar da organização, tipografia, consistência e qualidade da interface.

## 5. ESTRUTURA DE NAVEGAÇÃO ADMINISTRATIVA

Reutilizar o AdminLayout existente.

Organizar a navegação lateral por grupos funcionais, respeitando o mapa de telas oficial.

Prever os seguintes grupos:

### Visão geral

- Dashboard.

### Gestão de assinantes

- Todos os assinantes.
- CRM.
- Planos.
- Assinaturas.
- Vencimentos.
- Renovações.
- Cancelamentos.

### Gestão de conteúdos

- Central editorial.
- Áudios diários.
- Minha Espiritualidade.
- Minha Mente.
- Escola da Vida.
- Travessias e retiros.
- Bibliotecas.
- Diário e Planner.
- Calendário editorial.

### Relacionamento

- Segmentos.
- Automações.
- Notificações.
- Comunicações.

### Financeiro

- Visão financeira.
- Vendas.
- Pagamentos.
- Distribuição financeira.
- Carteira própria.
- Relatórios.

### Atendimento

- Central de suporte.
- Solicitações.
- Histórico de atendimentos.

A implementação integral dos módulos editoriais, automações e financeiros ocorrerá nos próximos prompts.

Não antecipar a construção completa desses módulos.

Não apresentar páginas futuras como concluídas.

Os itens disponíveis deverão respeitar as permissões do administrador conectado.

## 6. DASHBOARD ADMINISTRATIVO

Implementar o dashboard como central de acompanhamento da operação.

Apresentar inicialmente indicadores de:

- Total de assinantes cadastrados.
- Assinaturas ativas.
- Assinantes sem assinatura.
- Assinaturas próximas do vencimento.
- Assinaturas expiradas.
- Assinaturas canceladas.
- Novos assinantes.
- Renovações realizadas.
- Reativações.
- Assinantes com acesso recente.
- Solicitações de suporte abertas.
- Solicitações de suporte resolvidas.

Preparar espaços para os indicadores editoriais e financeiros que serão desenvolvidos nos prompts posteriores.

Não criar indicadores fictícios independentes da base de dados.

Cada número deverá ser calculado a partir dos registros correspondentes.

## 7. DEFINIÇÃO DOS INDICADORES

Documentar a regra de cálculo de cada indicador.

Diferenciar:

- Conta cadastrada.
- Pessoa que já contratou uma assinatura.
- Assinante ativo.
- Assinante expirado.
- Assinatura cancelada.
- Assinatura próxima do vencimento.
- Novo assinante.
- Renovação.
- Reativação.

Não contar o mesmo assinante diversas vezes em indicadores que representem pessoas únicas.

Assinaturas próximas do vencimento poderão constituir um subconjunto das assinaturas ativas.

Não somar categorias sobrepostas como se fossem mutuamente exclusivas.

Documentar o significado de cada métrica.

Exemplo demonstrativo de uma base consistente:

- 500 assinantes cadastrados.
- 462 assinaturas ativas.
- 28 assinaturas próximas do vencimento, já incluídas nas 462 ativas.
- 38 assinaturas expiradas.

Os números são ilustrativos.

Utilizar os registros existentes no projeto para calcular os indicadores efetivamente apresentados.

## 8. INDICADORES CLICÁVEIS

Todo indicador que represente um conjunto de registros deverá permitir acesso ao detalhamento correspondente.

Exemplos:

Total de assinantes:

Abrir a listagem completa de assinantes.

Assinaturas ativas:

Abrir a listagem filtrada por assinaturas ativas.

Próximos vencimentos:

Abrir a listagem de assinaturas que atendem ao período de vencimento selecionado.

Novos assinantes:

Abrir os registros de ingresso no período correspondente.

Renovações:

Abrir os eventos de renovação que compõem o indicador.

Cancelamentos:

Abrir os registros de cancelamento correspondentes.

Solicitações de suporte:

Abrir os chamados com o status indicado.

O administrador deverá conseguir navegar do indicador para a listagem e da listagem para a ficha individual.

Preservar os filtros e o período selecionado durante a navegação.

Permitir retorno ao dashboard sem perda desnecessária do contexto.

Não criar cards que aparentem ser clicáveis, mas não possuam comportamento correspondente.

## 9. FILTROS DO DASHBOARD

Implementar filtros globais e contextuais.

Prever:

- Hoje.
- Últimos 7 dias.
- Últimos 30 dias.
- Este mês.
- Mês anterior.
- Este trimestre.
- Este ano.
- Período personalizado.
- Plano.
- Situação da assinatura.
- Segmento autorizado.

Diferenciar indicadores de posição atual de indicadores de eventos ocorridos em determinado período.

Exemplo:

O total de assinaturas ativas representa uma situação em determinada data.

O total de renovações representa eventos ocorridos durante um período.

Não aplicar filtros temporais de maneira incoerente.

Exibir claramente o período ou a data de referência.

Permitir limpar filtros.

## 10. GRÁFICOS INTERATIVOS

Implementar gráficos adequados à análise administrativa.

Prever:

- Evolução da base de assinantes.
- Novas assinaturas por período.
- Renovações por período.
- Cancelamentos por período.
- Distribuição de assinantes por plano.
- Distribuição por situação da assinatura.
- Vencimentos previstos.
- Engajamento permitido.
- Solicitações de suporte por categoria.
- Solicitações de suporte por status.

Cada gráfico deverá possuir:

- Título.
- Período.
- Legenda.
- Unidades.
- Valores.
- Identificação dos dados apresentados.
- Estado vazio.
- Tratamento de carregamento.
- Alternativa tabular quando apropriado.

Ao selecionar um ponto, segmento ou barra, permitir consultar os registros que compõem o valor.

Exemplo:

Ao selecionar o mês de dezembro no gráfico de novos assinantes, abrir a relação dos assinantes cadastrados naquele período.

Não utilizar gráficos apenas decorativos.

Não utilizar gráficos tridimensionais.

Não utilizar degradês decorativos.

Avaliar bibliotecas gráficas existentes antes de instalar novas dependências.

## 11. CRM DE ASSINANTES

Implementar uma central completa de relacionamento e gestão da base de assinantes.

Apresentar uma tabela contendo, conforme permissões:

- Fotografia ou avatar.
- Nome.
- Número exclusivo de assinante.
- E-mail.
- Telefone.
- Plano.
- Situação da assinatura.
- Data de ingresso.
- Data de vencimento.
- Último acesso conhecido.
- Situação de relacionamento.
- Ações autorizadas.

Permitir:

- Buscar.
- Filtrar.
- Ordenar.
- Paginar.
- Consultar ficha individual.
- Aplicar segmentos.
- Exportar registros autorizados.

Não criar uma segunda base de assinantes independente do aplicativo.

Utilizar os mesmos identificadores e serviços de dados.

## 12. BUSCA ADMINISTRATIVA

Implementar busca por:

- Nome completo.
- Primeiro nome.
- Número exclusivo do assinante.
- E-mail.
- Telefone.
- Identificador técnico, quando autorizado.
- Plano.
- Número de uma transação relacionada, quando disponível.

Permitir encontrar registros mesmo quando o usuário digitar apenas parte das informações.

Considerar:

- Acentuação.
- Maiúsculas e minúsculas.
- Formatação de telefone.
- Espaços desnecessários.
- Formatação do número de assinante.

A pesquisa deverá respeitar as permissões do administrador.

Não disponibilizar registros privados do diário, planner ou calendário emocional nos resultados.

## 13. FILTROS DO CRM

Disponibilizar filtros combináveis por:

- Plano.
- Status da assinatura.
- Data de cadastro.
- Data de contratação.
- Data de vencimento.
- Próximos vencimentos.
- Último acesso conhecido.
- Renovação realizada.
- Renovação pendente.
- Cancelamento.
- Reativação.
- Segmento.
- Situação de atendimento.
- Preferências autorizadas de comunicação.

Permitir:

- Aplicar filtros.
- Remover filtros individualmente.
- Limpar todos.
- Consultar a quantidade de resultados.
- Salvar segmentos autorizados, quando aplicável.

Não permitir segmentação baseada em registros íntimos, sentimentos, crenças inferidas ou condições psicológicas.

## 14. FICHA INDIVIDUAL DO ASSINANTE

Implementar uma página de detalhamento individual.

Organizar as informações em abas ou seções claras.

### Identificação

- Fotografia.
- Nome completo.
- Número exclusivo.
- E-mail.
- Telefone.
- Data de cadastro.
- Data de ingresso como assinante.
- Situação da conta.

### Assinatura

- Plano atual.
- Versão contratada.
- Benefícios.
- Data de início.
- Data de vencimento.
- Situação.
- Modalidade de cobrança.
- Renovação.
- Histórico de planos.

### Financeiro

- Contratações.
- Pagamentos.
- Transações.
- Renovações.
- Reativações.
- Cancelamentos.
- Reembolsos, quando existentes.

### Engajamento autorizado

- Último acesso conhecido.
- Conteúdos disponibilizados.
- Conteúdos iniciados.
- Conteúdos concluídos.
- Progresso permitido.
- Jornadas iniciadas.
- Jornadas concluídas.

### Relacionamento

- Histórico de comunicações.
- Segmentos.
- Etiquetas administrativas.
- Observações operacionais autorizadas.
- Solicitações de atendimento.

### Suporte

- Chamados relacionados.
- Situação dos atendimentos.
- Informações técnicas autorizadas.
- Ocorrências registradas.

Cada seção deverá respeitar as permissões do administrador conectado.

Não exibir informações íntimas do assinante.

## 15. HISTÓRICO DE RELACIONAMENTO

Implementar uma linha do tempo operacional do assinante.

Prever eventos como:

- Cadastro.
- Contratação.
- Confirmação demonstrativa de pagamento.
- Liberação de acesso.
- Alteração de plano.
- Renovação.
- Expiração.
- Reativação.
- Cancelamento.
- Comunicação institucional.
- Atendimento de suporte.

Apresentar:

- Data.
- Horário.
- Tipo de evento.
- Descrição.
- Origem.
- Responsável, quando aplicável.
- Resultado.

Diferenciar histórico de relacionamento de logs técnicos.

A linha do tempo operacional autorizada não deverá substituir a Central de Logs e Auditoria.

Os logs completos permanecerão exclusivos do ADM Master FloxHub.

## 16. ETIQUETAS E SEGMENTAÇÃO

Permitir organização da base de assinantes mediante etiquetas operacionais.

Exemplos:

- Novo assinante.
- Renovação próxima.
- Renovação pendente.
- Atendimento em andamento.
- Assinatura reativada.
- Cadastro incompleto.

Diferenciar:

- Etiquetas manuais.
- Etiquetas calculadas automaticamente.
- Segmentos dinâmicos.
- Segmentos estáticos.

Permitir criação, edição e remoção conforme permissões.

Não utilizar etiquetas que classifiquem o assinante com base em:

- Estado emocional.
- Saúde mental.
- Conteúdo do diário.
- Reflexões privadas.
- Condições médicas.
- Vulnerabilidades pessoais.

Não utilizar informações sensíveis como mecanismo de persuasão comercial.

## 17. OBSERVAÇÕES ADMINISTRATIVAS

Permitir registros operacionais relacionados ao atendimento e relacionamento.

Cada observação deverá possuir:

- Identificador.
- Assinante relacionado.
- Texto.
- Autor administrativo.
- Data de criação.
- Data de alteração.
- Categoria.
- Visibilidade autorizada.

Não utilizar observações administrativas como diário psicológico do assinante.

Evitar inserção de informações íntimas desnecessárias.

Registrar alterações relevantes para futura auditoria.

Não permitir que observações sejam utilizadas para contornar as restrições de privacidade do sistema.

## 18. GESTÃO DE PLANOS

Implementar a área administrativa de configuração dos planos comerciais.

Permitir, conforme permissões:

- Criar plano.
- Editar plano.
- Duplicar plano como nova configuração.
- Configurar nome.
- Configurar descrição.
- Configurar duração.
- Configurar preço.
- Configurar periodicidade.
- Configurar modalidades de pagamento.
- Configurar parcelamento.
- Configurar renovação.
- Vincular benefícios.
- Vincular conteúdos.
- Vincular treinamentos.
- Vincular jornadas.
- Vincular retiros.
- Ativar.
- Desativar.
- Arquivar.

Utilizar os contratos de dados implementados no PROMPT 08.

As alterações deverão refletir na área Planos disponíveis do assinante, utilizando a mesma fonte de dados demonstrativa.

Não estabelecer preços oficiais sem autorização.

Não fixar planos diretamente no código.

Não presumir que todos os administradores poderão editar preços.

## 19. BENEFÍCIOS DOS PLANOS

Implementar uma estrutura configurável para associação de benefícios.

Permitir selecionar:

- Módulos.
- Categorias.
- Conteúdos individuais.
- Séries.
- Aulas.
- Jornadas.
- Retiros.
- E-books.
- Funcionalidades específicas.

Preparar uma matriz comparativa dos benefícios dos planos.

Diferenciar:

- Benefícios incluídos.
- Benefícios exclusivos.
- Conteúdos liberados por programação.
- Conteúdos adquiridos ou vinculados por outras regras autorizadas.

Não utilizar regras de elegibilidade contraditórias.

Preparar mecanismos de validação demonstrativa.

Não antecipar a definição comercial dos benefícios do Fortemente e do Retiro Quaresmal.

## 20. VERSIONAMENTO COMERCIAL

Preservar o versionamento estabelecido no PROMPT 08.

Ao modificar condições comerciais relevantes, preparar a criação de uma nova versão do plano.

Preservar:

- Preço originalmente contratado.
- Vigência.
- Benefícios contratados.
- Condições de pagamento.
- Referências históricas.
- Regra financeira associada.

Não alterar transações históricas pela simples edição do catálogo comercial.

Diferenciar:

- Plano atualmente comercializado.
- Versão contratada pelo assinante.
- Versão futura.
- Plano arquivado.

A desativação comercial de um plano não deverá cancelar automaticamente as assinaturas existentes.

## 21. GESTÃO DE ASSINATURAS

Implementar uma central administrativa de assinaturas.

Permitir consultar:

- Assinante.
- Plano.
- Versão.
- Data de contratação.
- Data de início.
- Data de vencimento.
- Status.
- Modalidade de pagamento.
- Renovação.
- Histórico.
- Direito de acesso.

Disponibilizar filtros por status e período.

Preparar ações administrativas conforme permissões e regras aprovadas.

Não permitir alterações arbitrárias de informações financeiras.

Não tratar alteração de status como confirmação de pagamento.

Diferenciar operações comerciais, financeiras e de autorização de acesso.

## 22. GESTÃO DE ACESSOS

Implementar a consulta administrativa da situação de acesso do assinante.

Apresentar:

- Situação da conta.
- Situação da assinatura.
- Benefícios disponíveis.
- Módulos autorizados.
- Conteúdos elegíveis.
- Data de validade.
- Restrições aplicáveis.
- Histórico operacional de alterações.

Preparar ações autorizadas de:

- Liberação excepcional de acesso.
- Suspensão de acesso.
- Restabelecimento.
- Ajuste de vigência.
- Correção de configuração.

Essas ações deverão depender de permissões específicas.

Caso não exista regra de negócio aprovada para determinada operação, representá-la como proposta demonstrativa e registrar a pendência.

Exigir justificativa para alterações administrativas excepcionais.

Não criar pagamento fictício para justificar uma liberação manual.

Não registrar receita financeira inexistente.

Preparar registro de auditoria das operações.

## 23. CENTRAL DE VENCIMENTOS

Implementar uma área dedicada ao acompanhamento das assinaturas próximas do vencimento.

Permitir consultar períodos configuráveis.

Exemplos demonstrativos:

- Vencem hoje.
- Próximos 7 dias.
- Próximos 15 dias.
- Próximos 30 dias.

Apresentar:

- Assinante.
- Plano.
- Data de vencimento.
- Dias restantes.
- Situação da renovação.
- Última comunicação registrada.
- Preferência de contato autorizada.
- Situação do relacionamento.

Permitir abrir a ficha individual.

Preparar segmentação para ações futuras de renovação.

Não enviar mensagens reais.

Os prazos definitivos de comunicação deverão ser configuráveis no PROMPT 11.

## 24. CENTRAL DE RENOVAÇÕES

Implementar acompanhamento das renovações.

Prever:

- Renovações previstas.
- Renovações realizadas.
- Renovações pendentes.
- Renovações com pagamento pendente.
- Renovações não concluídas.
- Reativações realizadas.

Diferenciar expectativa de renovação de receita efetivamente confirmada.

Não contabilizar oportunidades comerciais como pagamentos realizados.

Preparar indicadores de taxa de renovação com denominador e período claramente definidos.

Permitir detalhamento dos registros.

Não gerar cobranças reais.

## 25. CANCELAMENTOS E REATIVAÇÕES

Implementar uma visão administrativa dos cancelamentos e reativações.

Apresentar:

- Assinante.
- Plano.
- Data da solicitação.
- Data efetiva.
- Motivo informado, quando houver.
- Situação do acesso.
- Situação financeira.
- Histórico de relacionamento.
- Reativação posterior, quando existente.

Permitir análise dos motivos informados de cancelamento.

Não inferir motivos que não tenham sido fornecidos.

Não dificultar solicitações de cancelamento.

Não excluir a identidade ou o histórico do assinante.

Preparar segmentos autorizados para campanhas futuras de reativação.

Não utilizar registros íntimos ou informações emocionais para persuadir usuários cancelados.

## 26. INDICADORES DE ENGAJAMENTO

Implementar indicadores de utilização permitidos.

Prever:

- Usuários ativos por período.
- Conteúdos acessados.
- Áudios iniciados.
- Áudios concluídos.
- Aulas iniciadas.
- Aulas concluídas.
- Jornadas iniciadas.
- Jornadas concluídas.
- Últimos acessos conhecidos.
- Conteúdos mais consumidos.
- Categorias mais acessadas.

Diferenciar:

- Conteúdo disponibilizado.
- Conteúdo efetivamente acessado.
- Conteúdo iniciado.
- Conteúdo concluído.

Não interpretar ausência de acesso como desinteresse espiritual ou condição emocional.

Não criar indicadores de evolução psicológica ou espiritual.

Não exibir o conteúdo dos registros do diário.

Não exibir registros emocionais individuais.

O acesso aos dados de consumo deverá respeitar permissões, finalidade e requisitos de privacidade.

## 27. CENTRAL DE SUPORTE TÉCNICO

Implementar uma central demonstrativa de atendimento.

Diferenciar:

### Suporte de primeiro nível

Atendimento operacional autorizado da equipe 365.

Exemplos:

- Dúvidas de utilização.
- Orientações de acesso.
- Orientações sobre planos.
- Informações de assinatura.
- Encaminhamento de dificuldades.

### Suporte tecnológico FloxHub

Responsável pela investigação e resolução técnica.

Exemplos:

- Erros de reprodução.
- Falhas de autenticação.
- Problemas de permissão.
- Erros de navegação.
- Falhas de armazenamento.
- Problemas de sincronização.
- Erros de integração.
- Inconsistências de dados.

O suporte administrativo não deverá receber acesso irrestrito aos logs técnicos.

A investigação técnica avançada permanecerá sob governança da FloxHub.

## 28. SOLICITAÇÕES DE SUPORTE

Implementar uma estrutura de chamados.

Cada solicitação deverá possuir:

- Identificador único.
- Número do chamado.
- Assinante relacionado.
- Assunto.
- Descrição.
- Categoria.
- Data e horário de abertura.
- Canal de origem.
- Prioridade operacional.
- Responsável.
- Status.
- Histórico de atendimento.
- Data de resolução.
- Anexos autorizados, quando aplicável.

Prever categorias como:

- Cadastro.
- Login.
- Recuperação de acesso.
- Assinatura.
- Pagamento.
- Áudio.
- Vídeo.
- E-book.
- Diário.
- Planner.
- Downloads.
- Instalação.
- Acessibilidade.
- Navegação.
- Outros.

Não criar categorias de atendimento psicológico ou emergencial como parte do suporte tecnológico.

## 29. STATUS E FLUXO DE ATENDIMENTO

Prever os estados:

- Aberto.
- Em atendimento.
- Aguardando informações.
- Encaminhado à FloxHub.
- Em análise técnica.
- Resolvido.
- Encerrado.
- Reaberto.

Permitir, conforme permissões:

- Abrir chamado.
- Consultar.
- Atribuir responsável.
- Alterar status.
- Registrar interação.
- Encaminhar.
- Resolver.
- Encerrar.
- Reabrir.

Registrar a data e o responsável pelas alterações.

Não permitir que um administrador apague silenciosamente o histórico do atendimento.

Não estabelecer prazos contratuais de atendimento ou SLA sem autorização.

Preparar a configuração futura desses prazos.

## 30. PAINEL DE ATENDIMENTO

Implementar uma visão geral de suporte.

Apresentar indicadores de:

- Chamados abertos.
- Chamados em atendimento.
- Chamados aguardando informações.
- Chamados encaminhados à FloxHub.
- Chamados resolvidos.
- Chamados reabertos.
- Distribuição por categoria.
- Tempo médio de resolução, quando calculável.

Todos os indicadores deverão possuir detalhamento.

Permitir filtros por:

- Período.
- Categoria.
- Status.
- Prioridade.
- Responsável.
- Assinante.

Não inventar tempos de resolução.

Calcular as métricas a partir dos eventos registrados.

## 31. INTEGRAÇÃO COM AJUDA DO APLICATIVO

Reutilizar a funcionalidade Ajuda com o aplicativo, implementada nos prompts anteriores.

Preparar o fluxo demonstrativo:

1. Assinante identifica uma dificuldade.
2. Consulta as orientações disponíveis.
3. Solicita suporte, quando necessário.
4. A solicitação é registrada na base demonstrativa.
5. O administrador autorizado visualiza a solicitação.
6. O atendimento é registrado.
7. O status é atualizado.

Permitir ao assinante consultar o andamento de suas próprias solicitações quando a estrutura existente comportar essa funcionalidade.

Não enviar mensagens reais.

Não inventar canais oficiais de contato.

Não misturar suporte técnico com a funcionalidade Preciso de uma Pausa.

## 32. DIAGNÓSTICO TÉCNICO DEMONSTRATIVO

Preparar uma estrutura de diagnóstico para auxiliar a FloxHub na investigação de ocorrências.

Prever informações técnicas minimizadas, quando disponíveis:

- Identificação do usuário.
- Identificação do conteúdo.
- Plano.
- Elegibilidade.
- Status da publicação.
- Versão da aplicação.
- Data da ocorrência.
- Categoria do erro.
- Tipo de dispositivo.
- Navegador.
- Último estado de conexão informado.
- Estado de armazenamento reportado.
- Estado de download reportado.
- Estado de sincronização reportado.

Não inventar informações do dispositivo.

Não apresentar dados históricos como se representassem o estado atual em tempo real.

Não simular acesso remoto ao dispositivo do usuário.

Não implementar controle remoto.

Diferenciar informações reportadas pelo dispositivo de informações verificadas pelo servidor.

A integração real de diagnóstico ocorrerá na segunda fase.

## 33. VISUALIZAR COMO ASSINANTE

Preparar a entrada da funcionalidade exclusiva de suporte ADM Master.

A FloxHub deverá poder selecionar um assinante e futuramente consultar a experiência correspondente.

Prever:

- Identificação do assinante selecionado.
- Plano contratado.
- Módulos autorizados.
- Benefícios.
- Conteúdos disponibilizados.
- Situação da assinatura.
- Experiência visual correspondente.

Reutilizar as interfaces reais do aplicativo.

Não criar versões paralelas das telas.

Não exigir a senha do assinante.

Não executar autenticação real em nome do usuário.

A funcionalidade completa será consolidada no PROMPT 14.

O modo de suporte deverá ser inicialmente somente para leitura, claramente identificado e separado da sessão normal.

Não permitir que a visualização registre artificialmente consumo de conteúdos, progresso, downloads ou atividades pessoais em nome do assinante.

## 34. VISUALIZAR COMO ADMINISTRADOR

Preparar a estrutura para que o ADM Master possa futuramente consultar a experiência de um administrador subordinado.

Permitir representar:

- Menu disponível.
- Módulos autorizados.
- Permissões efetivas.
- Ações disponíveis.
- Restrições.
- Escopo dos dados.
- Mensagens de acesso negado.

Não solicitar as credenciais do administrador.

Não permitir elevação de permissões por meio desse recurso.

Não executar operações financeiras ou administrativas em nome do perfil visualizado.

A implementação completa ocorrerá no PROMPT 14.

## 35. PROTEÇÃO DOS REGISTROS PRIVADOS

A visão administrativa e o suporte tecnológico não deverão expor:

- Textos do diário.
- Respostas às perguntas de reflexão.
- Registros emocionais.
- Textos de gratidão.
- Metas pessoais privadas.
- Tarefas pessoais.
- Anotações de aulas e jornadas.
- Senhas.
- Tokens.
- Credenciais.
- Dados completos de cartões.

No diagnóstico de falhas relacionadas ao diário ou planner, utilizar metadados técnicos sem apresentar o conteúdo pessoal.

Exemplos permitidos:

- Falha ao salvar um registro.
- Falha de sincronização.
- Erro na abertura da tela.
- Armazenamento indisponível.
- Data de uma ocorrência.

Não incluir conteúdo privado em relatórios, exportações, observações administrativas ou registros de suporte.

## 36. CENTRAL DE RELATÓRIOS

Implementar relatórios operacionais relacionados ao escopo desta etapa.

Prever:

- Base de assinantes.
- Assinaturas ativas.
- Assinaturas expiradas.
- Vencimentos.
- Novos assinantes.
- Renovações.
- Cancelamentos.
- Reativações.
- Distribuição por plano.
- Engajamento autorizado.
- Atendimento.
- Solicitações de suporte.

Cada relatório deverá possuir:

- Título.
- Período.
- Filtros.
- Data de referência.
- Quantidade de registros.
- Indicadores correspondentes.
- Tabela detalhada.
- Ações de exportação autorizadas.

Não gerar relatórios que não correspondam à base simulada.

Os relatórios financeiros completos serão desenvolvidos nos PROMPTS 12 e 13.

## 37. EXPORTAÇÃO DE DADOS

Preparar exportação nos formatos:

- CSV.
- Excel, quando implementado com recursos adequados.
- PDF, quando aplicável.

A exportação deverá respeitar:

- Permissões.
- Filtros ativos.
- Escopo de dados autorizado.
- Colunas permitidas.
- Finalidade da operação.
- Privacidade.
- Formatação brasileira.

Permitir escolher os campos autorizados quando apropriado.

Não exportar automaticamente toda a base quando o usuário tiver selecionado apenas determinado conjunto de registros.

Não incluir dados privados ou credenciais.

Preparar registros de auditoria para operações de exportação.

Não criar dependências redundantes para gerar arquivos.

## 38. BUSCA GLOBAL ADMINISTRATIVA

Preparar um campo de pesquisa global no cabeçalho administrativo.

Permitir localizar registros e funcionalidades autorizadas.

Exemplos:

- Assinante.
- Número de assinatura.
- Plano.
- Chamado.
- Módulo administrativo.
- Transação relacionada, quando disponível.

Organizar os resultados por categoria.

Não retornar resultados de áreas sem permissão.

Não incluir informações privadas.

Não utilizar inteligência artificial externa para a busca.

## 39. PERMISSÕES ADMINISTRATIVAS

Reutilizar a infraestrutura de permissões criada no PROMPT 03.

Preparar permissões granulares para:

- Visualizar dashboard.
- Consultar assinantes.
- Consultar fichas individuais.
- Editar informações autorizadas.
- Gerenciar planos.
- Gerenciar benefícios.
- Consultar assinaturas.
- Gerenciar acessos.
- Consultar vencimentos.
- Consultar renovações.
- Consultar cancelamentos.
- Criar segmentos.
- Gerenciar etiquetas.
- Registrar observações.
- Consultar indicadores de engajamento.
- Abrir chamados.
- Gerenciar chamados.
- Encaminhar chamados à FloxHub.
- Consultar relatórios.
- Exportar registros.

Não utilizar apenas a ocultação de elementos como segurança efetiva.

Na primeira fase, aplicar verificações simuladas também nas rotas e ações correspondentes.

A autorização real será implementada na segunda fase.

A Central de Logs e Auditoria permanecerá exclusiva do ADM Master.

## 40. INTEGRAÇÃO COM OS MÓDULOS FUTUROS

Preparar as interfaces e contratos necessários para:

PROMPT 10:

- Gestão editorial.
- Cadastro de conteúdos.
- Gestão de categorias.
- Calendário editorial.
- Necessidades de alimentação do aplicativo.

PROMPT 11:

- Segmentação.
- Automações.
- Distribuição inteligente.
- Renovações.
- Reativações.
- Comunicações.

PROMPT 12:

- Vendas.
- Pagamentos.
- Conciliação.
- Reembolsos.
- Relatórios financeiros.

PROMPT 13:

- Beneficiários.
- Split.
- Carteiras.
- Saques.
- Tarifas.

PROMPT 14:

- ADM Master.
- Administradores.
- Permissões.
- Visualização como usuário.
- Visão global.
- Diagnóstico avançado.
- Logs e auditoria.

Não construir integralmente esses módulos nesta etapa.

Não duplicar contratos que já existam.

## 41. CORRESPONDÊNCIA ENTRE AMBIENTES

Garantir coerência entre o aplicativo do assinante e o administrativo.

Exemplos obrigatórios:

- Uma assinatura simulada contratada no aplicativo deverá aparecer na ficha administrativa.
- Uma alteração autorizada no catálogo de planos deverá refletir nos planos disponíveis ao assinante.
- Um chamado aberto deverá aparecer na central de suporte.
- Uma renovação confirmada na simulação deverá atualizar os registros correspondentes.
- A alteração de uma fotografia deverá refletir nos locais autorizados.
- O número exclusivo deverá permanecer idêntico nos diferentes ambientes.

Não utilizar bases de dados demonstrativas independentes que produzam informações divergentes.

As alterações deverão operar sobre serviços e persistência compartilhados.

Na ausência de sincronização entre dispositivos, documentar que a coerência demonstrativa está limitada à infraestrutura local utilizada.

## 42. DADOS DEMONSTRATIVOS

Expandir a base existente somente na medida necessária à validação.

Prever casos representativos de:

- Assinantes ativos.
- Assinantes expirados.
- Assinantes próximos do vencimento.
- Usuários sem assinatura.
- Cancelamentos.
- Renovações.
- Reativações.
- Diferentes planos.
- Diferentes permissões.
- Diferentes níveis de engajamento permitido.
- Chamados abertos.
- Chamados encaminhados.
- Chamados resolvidos.

Manter identificadores estáveis.

Garantir correspondência entre os totais apresentados e os registros.

Não utilizar dados pessoais reais.

Não criar milhares de registros sem necessidade.

Caso seja necessário testar desempenho com volumes maiores, utilizar dados sintéticos gerados especificamente para o teste.

## 43. RESPONSIVIDADE ADMINISTRATIVA

Priorizar desktop-first, mantendo responsividade.

Validar:

- Notebooks.
- Monitores desktop.
- Tablets.
- Celulares, para consultas e operações compatíveis.

Em telas menores:

- Adaptar menu lateral.
- Reorganizar indicadores.
- Preservar filtros.
- Garantir acesso às ações essenciais.
- Evitar cortes de informações.
- Utilizar visualizações alternativas para tabelas quando necessário.

Não obrigar o administrador a utilizar um computador para toda operação simples.

Não comprometer a legibilidade para acomodar informações excessivas na mesma tela.

## 44. ACESSIBILIDADE E UX WRITING

Aplicar as diretrizes permanentes.

Utilizar:

- Português brasileiro natural.
- Nomenclaturas consistentes.
- Títulos objetivos.
- Rótulos claros.
- Mensagens de confirmação.
- Mensagens de erro compreensíveis.
- Contraste adequado.
- Navegação por teclado.
- Estados de foco.
- Tabelas semanticamente estruturadas.

Não utilizar travessões nas interfaces.

Não utilizar textos genéricos associados à inteligência artificial.

Não utilizar emojis decorativos.

Não exibir mensagens técnicas de desenvolvimento aos administradores operacionais.

As informações técnicas destinadas à FloxHub deverão permanecer nas áreas apropriadas de suporte e diagnóstico.

## 45. DESEMPENHO E ARQUITETURA

Reutilizar:

- AdminLayout.
- Componentes de tabela.
- Componentes de filtros.
- Componentes de formulário.
- Indicadores.
- Componentes gráficos.
- Serviços de assinantes.
- Serviços de planos.
- Serviços de assinaturas.
- Serviços de pagamentos simulados.
- Serviços de progresso.
- Estrutura de permissões.
- Persistência local.

Evitar carregar todos os registros simultaneamente na interface quando a paginação ou consulta seletiva for suficiente.

Não recalcular todos os indicadores a cada interação sem necessidade.

Centralizar regras de cálculo.

Não criar um CRM independente da arquitetura principal.

Preparar substituição futura dos serviços simulados pelos serviços reais.

## 46. REVISÃO VISUAL PREVENTIVA

Revisar os componentes administrativos e compartilhados diretamente utilizados nesta etapa.

Corrigir:

- Ícones associados à inteligência artificial.
- Efeitos luminosos decorativos.
- Blur decorativo.
- Glow.
- Degradês artificiais.
- Travessões inadequados.
- Textos cortados.
- Quebras incorretas de palavras.
- Tabelas desorganizadas.
- Indicadores desalinhados.
- Botões sem identificação.
- Problemas de contraste.
- Problemas de responsividade.

Não reconstruir telas aprovadas sem necessidade.

Garantir que ferramentas de desenvolvimento permaneçam isoladas das interfaces de produção.

## 47. ECONOMIA DE TOKENS

Aplicar integralmente o TOKEN_EFFICIENCY.md.

Priorizar:

- Leitura direcionada.
- Reutilização de layouts.
- Reutilização de tabelas.
- Reutilização de serviços.
- Reutilização de componentes gráficos.
- Centralização de cálculos.
- Alterações incrementais.
- Testes proporcionais ao impacto.
- Documentação objetiva.

Não reproduzir integralmente requisitos já documentados.

Não criar bases duplicadas.

Não instalar bibliotecas redundantes.

Não antecipar implementações financeiras ou editoriais completas.

Não comprometer qualidade, segurança ou consistência para economizar tokens.

## 48. TESTES OBRIGATÓRIOS

### Dashboard

Validar:

- Cálculos dos indicadores.
- Filtros.
- Períodos.
- Correspondência entre totais e registros.
- Detalhamento dos indicadores.
- Interatividade dos gráficos.
- Navegação entre dashboard e listagens.
- Preservação dos filtros.

### CRM

Validar:

- Busca.
- Filtros combinados.
- Ordenação.
- Paginação.
- Ficha individual.
- Número exclusivo.
- Correspondência com o aplicativo.
- Histórico de relacionamento.
- Etiquetas.
- Segmentos.

### Planos e assinaturas

Validar:

- Cadastro demonstrativo.
- Edição autorizada.
- Benefícios.
- Versionamento.
- Ativação.
- Desativação.
- Vigência.
- Estados.
- Preservação das condições históricas.
- Correspondência com o aplicativo.

### Gestão de acessos

Validar:

- Verificação das permissões.
- Elegibilidade.
- Restrições.
- Ações autorizadas.
- Ausência de confirmação financeira indevida.
- Registro das alterações demonstrativas.

### Suporte

Validar:

- Abertura de chamado.
- Associação ao assinante.
- Alteração de status.
- Atribuição.
- Encaminhamento à FloxHub.
- Resolução.
- Reabertura.
- Histórico.
- Indicadores de atendimento.

### Privacidade e permissões

Validar:

- Acesso conforme perfil.
- Ausência de registros íntimos.
- Restrição de exportações.
- Ausência de dados completos de cartão.
- Ausência de credenciais.
- Exclusividade dos logs técnicos para ADM Master.
- Preparação do contexto de visualização de suporte sem alterações indevidas.

### Relatórios

Validar:

- Filtros.
- Correspondência dos dados.
- Geração dos arquivos suportados.
- Colunas autorizadas.
- Formatação.
- Consistência dos resultados.

### Qualidade técnica

Executar:

- Verificação de tipagem.
- Build.
- Análise estática.
- Testes direcionados.
- Testes de regressão das funcionalidades compartilhadas afetadas.
- Validações de responsividade.
- Validações de acessibilidade.

Corrigir falhas impeditivas.

Não declarar testes não realizados como aprovados.

## 49. CRITÉRIOS DE ACEITAÇÃO

O PROMPT 09 será considerado concluído quando:

- O dashboard administrativo estiver funcional.
- Os indicadores corresponderem à base de dados.
- Os indicadores permitirem detalhamento.
- Os gráficos forem interativos quando aplicável.
- O CRM estiver disponível.
- A busca e os filtros estiverem funcionais.
- As fichas individuais estiverem disponíveis.
- A gestão de planos estiver funcional.
- A gestão de assinaturas estiver disponível.
- Os benefícios estiverem configuráveis.
- O versionamento comercial estiver preservado.
- Os vencimentos estiverem organizados.
- As renovações estiverem acompanháveis.
- Os cancelamentos estiverem representados.
- A central de suporte estiver funcional.
- Os chamados estiverem relacionados aos assinantes.
- Os relatórios estiverem disponíveis.
- As exportações autorizadas estiverem demonstráveis.
- As permissões simuladas estiverem aplicadas.
- A privacidade dos registros pessoais estiver preservada.
- A correspondência entre os ambientes estiver consistente.
- A preparação para visão global ADM Master estiver documentada.
- As diretrizes visuais estiverem respeitadas.
- Os testes aplicáveis tiverem sido executados.
- Nenhuma integração real tiver sido realizada.

## 50. DOCUMENTAÇÃO

Atualizar somente os documentos diretamente afetados.

Registrar:

- Telas.
- Rotas.
- Dashboard.
- Definições dos indicadores.
- Regras de cálculo.
- CRM.
- Ficha individual.
- Planos.
- Benefícios.
- Assinaturas.
- Segmentação.
- Relacionamento.
- Suporte.
- Diagnóstico demonstrativo.
- Relatórios.
- Exportações.
- Permissões.
- Privacidade.
- Dependências dos próximos prompts.
- Testes.
- Pendências.
- Limitações.

Atualizar:

- STATUS_DO_PROJETO.md.
- CHANGELOG.md.
- PERMISSOES.md.
- MAPA_DE_TELAS.md.
- MATRIZ_DE_CONTEUDOS.md, quando necessário.
- Índice de componentes reutilizáveis.
- Demais documentos diretamente afetados.

Criar um dicionário de indicadores somente se não existir documento adequado para centralizar suas definições.

Preservar o CLAUDE.md conciso.

Não duplicar documentação.

## 51. RESTRIÇÕES ABSOLUTAS

Não implementar backend.

Não conectar Supabase.

Não conectar Asaas.

Não conectar Mercado Pago.

Não realizar pagamentos.

Não realizar saques.

Não executar split real.

Não enviar mensagens reais.

Não integrar WhatsApp.

Não integrar e-mail.

Não utilizar inteligência artificial externa.

Não acessar dispositivos remotamente.

Não solicitar senhas dos assinantes.

Não expor registros privados.

Não permitir acesso administrativo subordinado aos logs completos.

Não permitir elevação de permissões.

Não utilizar dados pessoais reais.

Não utilizar estética associada à inteligência artificial.

Não implementar integralmente os módulos dos próximos prompts.

Não realizar deploy ou git push sem autorização.

## 52. RELATÓRIO FINAL

Apresentar relatório objetivo contendo:

1. Status da execução.
2. Telas e rotas implementadas.
3. Indicadores disponíveis.
4. Regras de cálculo adotadas.
5. Funcionamento do detalhamento dos indicadores.
6. Gráficos interativos.
7. CRM de assinantes.
8. Fichas individuais.
9. Gestão de planos.
10. Gestão de assinaturas.
11. Gestão de acessos.
12. Vencimentos e renovações.
13. Segmentação e relacionamento.
14. Central de suporte.
15. Diagnóstico demonstrativo.
16. Relatórios e exportações.
17. Correspondência entre aplicativo e administrativo.
18. Preparação para visão global ADM Master.
19. Permissões e privacidade.
20. Revisão visual.
21. Testes realizados e resultados.
22. Arquivos relevantes modificados.
23. Pendências e limitações.
24. Decisões que exigem aprovação.
25. Orientações para validação local.
26. Confirmação de preparação para o PROMPT 10.

Não reproduzir integralmente o código desenvolvido.

Não repetir requisitos já documentados.

Não inventar resultados.

Encerrar após apresentar o relatório.

Não avançar automaticamente para a próxima etapa.

FIM DO PROMPT 09/16.
