# PROMPT 11/16 | DISTRIBUIÇÃO INTELIGENTE, AUTOMAÇÕES E RELACIONAMENTO

Texto integral recebido da responsável em 07/12/2026. Registro de execução em [INDICE_EXECUCAO.md](INDICE_EXECUCAO.md).

## 1. OBJETIVO

Implementar o motor demonstrativo de distribuição individualizada de conteúdos, a central de planejamento de produção, as automações e a gestão de relacionamento com os assinantes.

Consultar seletivamente as documentações pertinentes, especialmente CLAUDE.md, TOKEN_EFFICIENCY.md, STATUS_DO_PROJETO.md, MATRIZ_DE_CONTEUDOS.md e regras de negócio.

Reutilizar os serviços editoriais, CRM, conteúdos, assinaturas e notificações existentes.

Aplicar todas as diretrizes permanentes de identidade visual, acessibilidade, privacidade, UX Writing, suporte ADM Master e economia de tokens.

## 2. MOTOR DE DISTRIBUIÇÃO INDIVIDUALIZADA

Implementar uma lógica demonstrativa determinística de distribuição de conteúdos por assinante.

Considerar:

- Identificador único do assinante.
- Identificador único do conteúdo.
- Histórico de disponibilização.
- Plano contratado.
- Elegibilidade.
- Categorias.
- Calendário editorial.
- Sazonalidade.
- Data específica.
- Permissão de reutilização.
- Status editorial.
- Validade.
- Regras de sequência.

Não utilizar serviços externos de inteligência artificial.

A inteligência da distribuição deverá resultar inicialmente de regras de negócio, classificação e histórico individual.

## 3. REGRA OBRIGATÓRIA DE NÃO REPETIÇÃO

Um áudio anteriormente disponibilizado como pausa diária não deverá ser apresentado novamente como novo áudio diário ao mesmo assinante.

A regra deverá considerar a disponibilização, independentemente de o assinante ter reproduzido ou concluído o áudio.

Preservar o histórico em situações de:

- Renovação.
- Alteração de plano.
- Expiração.
- Cancelamento.
- Reativação.
- Alteração de dispositivo.

Diferenciar disponibilização automática de reprodução voluntária.

O assinante poderá procurar e ouvir novamente conteúdos antigos quando autorizado.

Não utilizar a reprodução voluntária como justificativa para duplicar o conteúdo na distribuição diária.

## 4. IDENTIDADE E VERSIONAMENTO DOS CONTEÚDOS

Diferenciar:

- Conteúdo editorial.
- Arquivo de mídia.
- Versão.
- Publicação.
- Distribuição.
- Reprodução.

Não considerar automaticamente um conteúdo como inédito apenas porque sua capa, descrição, título ou arquivo foi atualizado.

Preparar mecanismos para identificar substituições, republicações e duplicações.

Preservar os históricos existentes.

Caso um novo material seja efetivamente distinto, permitir sua classificação como novo conteúdo mediante ação editorial autorizada.

## 5. CLASSIFICAÇÃO DOS CONTEÚDOS

Permitir organização por:

- Atemporal.
- Sazonal.
- Vinculado a uma data específica.
- Sequencial.
- Exclusivo.
- Vinculado a uma jornada.
- Vinculado a uma edição específica.
- Reutilizável.
- Não reutilizável.

Não distribuir conteúdos religiosos sazonais fora de seu contexto.

O Evangelho do dia deverá respeitar a data correspondente.

Conteúdos vinculados a jornadas deverão respeitar as regras de liberação.

Não exibir desnecessariamente a data original de produção dos conteúdos atemporais.

## 6. DISTRIBUIÇÃO DIÁRIA

Implementar o fluxo demonstrativo:

1. Identificar assinantes elegíveis.
2. Identificar conteúdos publicados.
3. Aplicar regras comerciais.
4. Aplicar restrições editoriais.
5. Consultar históricos individuais.
6. Eliminar conteúdos já disponibilizados para a mesma finalidade.
7. Aplicar critérios de prioridade.
8. Selecionar conteúdo elegível.
9. Registrar a distribuição.
10. Disponibilizar o conteúdo na interface correspondente.

A seleção deverá permanecer estável para o assinante durante o período definido.

Não selecionar outro áudio ao atualizar a página.

Não gerar distribuições duplicadas durante múltiplas execuções.

Preparar identificadores de idempotência.

Utilizar a estratégia híbrida de calendário editorial e histórico individual como configuração demonstrativa, mantendo a possibilidade de ajustes.

## 7. AUSÊNCIA DE CONTEÚDO ELEGÍVEL

Quando não houver conteúdo elegível:

- Registrar a ocorrência.
- Identificar o motivo.
- Sinalizar a necessidade editorial.
- Apresentar estado apropriado ao assinante.
- Permitir consultar outros conteúdos autorizados da biblioteca.

Não repetir automaticamente um áudio antigo como se fosse novo.

Não apresentar uma seleção indisponível como distribuição concluída.

Não criar conteúdos fictícios automaticamente para preencher lacunas.

## 8. CENTRAL DE DISTRIBUIÇÃO

Implementar painel administrativo com:

- Distribuições previstas.
- Distribuições realizadas.
- Distribuições pendentes.
- Distribuições interrompidas.
- Assinantes atendidos.
- Assinantes sem conteúdo elegível.
- Conteúdos disponíveis.
- Conteúdos reutilizáveis.
- Conteúdos inéditos por assinante.
- Ocorrências de duplicidade impedidas.
- Histórico de distribuição.

Todos os indicadores deverão ser calculados a partir dos registros e permitir detalhamento.

Prever filtros por:

- Data.
- Conteúdo.
- Categoria.
- Plano.
- Assinante.
- Situação.
- Tipo de distribuição.

## 9. COBERTURA EDITORIAL E NECESSIDADE DE PRODUÇÃO

Implementar uma visão que auxilie o Padre Alex e a equipe a planejar a produção de novos conteúdos.

Apresentar, quando calculável:

- Quantidade de áudios elegíveis por categoria.
- Cobertura de programação.
- Assinantes com acervo disponível.
- Assinantes próximos de esgotar o acervo elegível.
- Categorias com baixa disponibilidade.
- Conteúdos ainda não utilizados.
- Datas com programação incompleta.
- Necessidade estimada de novos materiais.

Diferenciar programação confirmada de projeções.

Não afirmar que determinada quantidade de áudios atende todos os assinantes pelo mesmo número de dias sem considerar os históricos individuais e demais regras.

Documentar os critérios de cálculo.

## 10. SIMULADOR DE DISTRIBUIÇÃO

Implementar ferramenta administrativa para simular a distribuição sem alterar registros reais da demonstração.

Permitir selecionar:

- Data de referência.
- Assinante.
- Plano.
- Categoria.
- Conteúdo.
- Segmento autorizado.

Apresentar:

- Conteúdos elegíveis.
- Conteúdos excluídos.
- Motivos de exclusão.
- Conteúdo que seria selecionado.
- Possíveis insuficiências.
- Cobertura estimada.

A simulação não deverá registrar consumo, disponibilização definitiva ou notificações.

Preparar a utilização dessa ferramenta pelo ADM Master para diagnóstico.

## 11. PERSONALIZAÇÃO DO CONTEÚDO

Preparar recomendações com base em informações autorizadas, como:

- Conteúdos disponíveis no plano.
- Histórico permitido de consumo.
- Conteúdos iniciados.
- Séries em andamento.
- Jornadas em andamento.
- Preferências explicitamente selecionadas.

Não utilizar diário, planner, registros emocionais, crenças inferidas ou condições psicológicas para segmentação comercial.

Não criar perfis psicológicos.

Não utilizar recomendações para explorar vulnerabilidades pessoais.

## 12. CENTRAL DE AUTOMAÇÕES

Implementar uma central administrativa configurável.

Cada automação deverá possuir:

- Nome.
- Descrição.
- Objetivo.
- Gatilho.
- Condições.
- Público.
- Canal.
- Modelo de mensagem.
- Agendamento.
- Frequência.
- Horário permitido.
- Status.
- Histórico.
- Responsável.
- Versão.

Prever os estados:

- Rascunho.
- Ativa.
- Pausada.
- Desativada.
- Arquivada.

Permitir criar, editar, duplicar, pausar, reativar e arquivar conforme permissões.

## 13. AUTOMAÇÕES DE BOAS-VINDAS

Preparar fluxos relacionados a:

- Criação da conta.
- Confirmação da assinatura.
- Liberação do acesso.
- Orientação para instalação.
- Apresentação das funcionalidades.
- Primeiro acesso.
- Ajuda com o aplicativo.

Evitar mensagens redundantes.

Uma mesma contratação não deverá disparar múltiplas comunicações idênticas.

## 14. AUTOMAÇÕES DE CONTEÚDO

Preparar fluxos relacionados a:

- Novo áudio diário.
- Novas aulas.
- Novos e-books.
- Jornadas.
- Retiros.
- Conteúdos programados.
- Lembretes autorizados.

Respeitar preferências de comunicação.

Não apresentar uma notificação de novo áudio quando o conteúdo não estiver efetivamente disponível para o assinante.

Não utilizar registros emocionais como gatilho comercial.

## 15. AUTOMAÇÕES DE RENOVAÇÃO

Implementar fluxos demonstrativos para:

- Assinatura próxima do vencimento.
- Renovação disponível.
- Pagamento pendente.
- Assinatura expirada.
- Reativação.
- Confirmação da renovação.

Preparar prazos configuráveis.

Exemplos iniciais sujeitos a aprovação:

- 7 dias antes do vencimento.
- 3 dias antes.
- No dia do vencimento.
- 1 dia após.
- 7 dias após.
- 30 dias após.

Não fixar esses intervalos no código.

Cancelar automaticamente as comunicações de cobrança ou renovação incompatíveis após a regularização correspondente.

Não enviar cobranças repetidas para assinaturas já renovadas.

## 16. AUTOMAÇÕES FINANCEIRAS

Preparar gatilhos demonstrativos para:

- Cobrança criada.
- Pagamento confirmado.
- Pagamento recusado.
- PIX expirado.
- Renovação confirmada.
- Cancelamento.
- Reembolso.
- Atualização de assinatura.

Diferenciar comunicação financeira de comunicação comercial.

A confirmação real de pagamento dependerá do backend e do gateway financeiro.

Não simular eventos externos como se fossem transações efetivamente realizadas.

## 17. CANAIS DE COMUNICAÇÃO

Preparar configurações independentes para:

- Notificações no aplicativo.
- E-mail.
- WhatsApp.

Cada canal deverá possuir:

- Identificação.
- Status.
- Configurações permitidas.
- Modelos de comunicação.
- Preferências do assinante.
- Histórico de operações.
- Tratamento de falhas.

Não conectar provedores reais.

Não enviar e-mails.

Não enviar mensagens pelo WhatsApp.

Não solicitar credenciais.

## 18. MODELOS DE MENSAGEM

Implementar gerenciamento de mensagens reutilizáveis.

Permitir:

- Criar.
- Editar.
- Categorizar.
- Versionar.
- Pré-visualizar.
- Ativar.
- Desativar.
- Arquivar.

Preparar variáveis autorizadas:

- Primeiro nome.
- Nome do plano.
- Data de vencimento.
- Nome do conteúdo.
- Número do assinante.
- Link autorizado.
- Identificação institucional.

Validar variáveis obrigatórias antes da execução simulada.

Não utilizar informações íntimas.

Utilizar linguagem humana, natural, objetiva e acolhedora.

Não utilizar travessões, clichês ou linguagem artificial.

## 19. SEGMENTAÇÃO

Reutilizar o CRM existente.

Preparar segmentos por:

- Plano.
- Status da assinatura.
- Data de ingresso.
- Próximos vencimentos.
- Renovações.
- Reativações.
- Preferências de comunicação.
- Interações comerciais autorizadas.
- Engajamento não sensível autorizado.

Permitir consultar a composição do segmento antes da execução.

Não utilizar registros emocionais, conteúdo do diário, tarefas pessoais ou inferências sensíveis.

## 20. FILA DE EXECUÇÃO E HISTÓRICO

Implementar uma fila demonstrativa com:

- Identificador da execução.
- Automação.
- Destinatário.
- Canal.
- Agendamento.
- Status.
- Tentativas.
- Resultado.
- Motivo de falha.
- Data da última atualização.

Prever estados:

- Programado.
- Pendente.
- Em processamento.
- Executado em simulação.
- Falhou.
- Cancelado.
- Ignorado.
- Duplicidade impedida.

Não apresentar mensagens simuladas como entregues externamente.

Preparar mecanismos de idempotência, controle de frequência e tentativas limitadas.

## 21. PRIVACIDADE E PREFERÊNCIAS

Respeitar as preferências do assinante.

Diferenciar:

- Comunicações operacionais.
- Notificações solicitadas.
- Lembretes pessoais.
- Comunicações comerciais opcionais.

Preparar registros de consentimento e alterações de preferências.

Não permitir que automações comerciais ignorem recusas de comunicação.

As regras jurídicas definitivas deverão ser validadas na segunda fase.

## 22. PERMISSÕES E SUPORTE ADM MASTER

Aplicar permissões granulares.

Permitir ao ADM Master futuramente diagnosticar:

- Áudio não disponibilizado.
- Distribuição duplicada.
- Conteúdo inelegível.
- Automação não executada.
- Comunicação cancelada.
- Falha de processamento.
- Configuração incorreta.

Preparar histórico técnico minimizado.

Não expor registros privados.

Os logs técnicos completos permanecerão exclusivos da FloxHub.

## 23. CORRESPONDÊNCIA ENTRE AMBIENTES

Validar que:

- O conteúdo selecionado aparece na tela Hoje.
- O histórico individual impede repetição indevida.
- A alteração de elegibilidade produz o comportamento esperado.
- A renovação cancela comunicações incompatíveis.
- As notificações simuladas aparecem na central correspondente.
- A desativação de uma automação impede novas execuções.
- O CRM reflete os eventos demonstrativos autorizados.

Utilizar os mesmos serviços e dados.

## 24. TESTES OBRIGATÓRIOS

Validar:

- Distribuição individual.
- Distribuição repetida impedida.
- Atualização da página.
- Renovação e reativação.
- Sazonalidade.
- Datas específicas.
- Elegibilidade.
- Esgotamento do acervo.
- Simulação sem efeitos colaterais.
- Automações.
- Segmentos.
- Modelos.
- Cancelamento de comunicações.
- Controle de duplicidade.
- Preferências.
- Permissões.
- Privacidade.
- Indicadores e detalhamentos.
- Responsividade.
- Acessibilidade.
- Tipagem.
- Build.
- Análise estática.
- Regressão dos módulos afetados.

## 25. DOCUMENTAÇÃO E CONTINUIDADE

Atualizar os documentos diretamente afetados, incluindo STATUS_DO_PROJETO.md, CHANGELOG.md, MATRIZ_DE_CONTEUDOS.md e regras de distribuição.

Registrar as configurações demonstrativas ainda não aprovadas.

Não conectar serviços reais.

Aplicar as diretrizes permanentes de design e economia de tokens.

Apresentar relatório conciso e registrar checkpoint.

Após cumprimento dos critérios técnicos, avançar automaticamente para o PROMPT 12.

FIM DO PROMPT 11/16.
