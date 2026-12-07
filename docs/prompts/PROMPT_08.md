# PROMPT 08/16 | PERFIL DO ASSINANTE, MINHA JORNADA 365, ASSINATURAS E CHECKOUT

Texto integral recebido da responsável em 07/12/2026. Registro de execução em [INDICE_EXECUCAO.md](INDICE_EXECUCAO.md).

## 1. OBJETIVO

Implementar a experiência completa do perfil do assinante, identificação individual, acompanhamento da jornada, gerenciamento de conteúdos pessoais, planos, assinaturas e pagamentos demonstrativos do aplicativo 365 Todo Santo Dia.

Atue como engenheiro frontend sênior, arquiteto de software, Product Designer e especialista em experiência do usuário, acessibilidade, plataformas de assinatura, segurança e aplicações PWA.

Antes de iniciar, consulte de maneira direcionada:

- CLAUDE.md.
- STATUS_DO_PROJETO.md.
- TOKEN_EFFICIENCY.md.
- DESIGN_SYSTEM.md.
- MATRIZ_DE_CONTEUDOS.md.
- Seções pertinentes das regras de negócio, requisitos, arquitetura, permissões e modelo de dados.
- Diretriz permanente de gestão integral, visão global e suporte ADM Master.
- Diretrizes complementares de UX Writing e proibição de estética associada à inteligência artificial.
- Referências visuais originais relacionadas ao perfil do assinante.
- Implementações dos prompts anteriores.

Não repetir integralmente a leitura da documentação.

Verificar a conclusão das etapas anteriores e identificar eventuais pendências impeditivas.

Reutilizar os componentes, layouts, serviços, contratos de dados e estruturas existentes.

## 2. ESCOPO AUTORIZADO

Implementar:

- Meu Perfil.
- Edição dos dados pessoais.
- Fotografia do assinante.
- Identificação exclusiva.
- Minha Jornada 365.
- Meu progresso.
- Histórico individual de atividades.
- Meus Favoritos.
- Meus Downloads.
- Minha assinatura.
- Planos disponíveis.
- Comparação de planos.
- Checkout demonstrativo.
- Pagamento PIX demonstrativo.
- Pagamento com cartão demonstrativo.
- Renovação.
- Alteração de plano.
- Reativação.
- Cancelamento.
- Histórico de pagamentos.
- Comprovantes demonstrativos.
- Preferências de notificações.
- Ajustes de visualização.
- Privacidade.
- Ajuda com o aplicativo.
- Gerenciamento da sessão.
- Preparação para suporte ADM Master.
- Correspondência administrativa.

Não implementar backend ou integrações reais.

## 3. DIRETRIZ VISUAL OBRIGATÓRIA

Aplicar integralmente o Design System aprovado e todas as diretrizes complementares.

É proibida a utilização de elementos visuais associados à inteligência artificial.

Não utilizar:

- Sparkles.
- WandSparkles.
- Wand2.
- Varinhas mágicas.
- Símbolos de assistentes inteligentes.
- Robôs decorativos.
- Circuitos tecnológicos decorativos.
- Efeitos decorativos de blur.
- Glow.
- Pontos luminosos artificiais.
- Círculos luminosos desfocados.
- Degradês decorativos.
- Glassmorphism decorativo.
- Sombras luminosas.
- Fundos abstratos artificiais.
- Ilustrações genéricas com aparência de inteligência artificial.
- Textos artificiais.
- Travessões como recurso de pontuação ou separação de títulos.

Priorizar:

- Verde profundo.
- Dourado fosco.
- Superfícies sólidas.
- Tipografia elegante.
- Fotografias naturais e autorizadas.
- Iconografia funcional.
- Bordas discretas.
- Hierarquia visual.
- Contraste.
- Legibilidade.
- Acabamento editorial.

Revisar especialmente os componentes compartilhados de capas, avatares, cards, indicadores, planos e identificação do assinante.

Não criar uma estética visual diferente para o checkout.

Toda a experiência deverá preservar a identidade do 365 Todo Santo Dia.

## 4. TELA MEU PERFIL

Implementar a área Meu Perfil como central de identificação, acompanhamento e gerenciamento da conta.

Organizar as informações em grupos claros, evitando uma tela excessivamente extensa e desorganizada.

Apresentar inicialmente:

- Fotografia do assinante.
- Nome completo.
- Número exclusivo de identificação.
- Data de ingresso.
- Plano contratado.
- Situação da assinatura.
- Data de vencimento, quando aplicável.
- Ação para editar os dados pessoais.

Disponibilizar acesso às seguintes áreas:

### Minha caminhada

- Minha Jornada 365.
- Meu progresso.
- Meu histórico.

### Meus conteúdos

- Meus Favoritos.
- Meus Downloads.
- Continuar de onde parei.

### Minha assinatura

- Plano atual.
- Planos disponíveis.
- Renovar assinatura.
- Meus pagamentos.
- Meus comprovantes.
- Gerenciar assinatura.

### Minha conta

- Editar meus dados.
- Preferências de notificações.
- Ajustar visualização.
- Segurança e privacidade.
- Ajuda com o aplicativo.
- Instalar no meu celular, quando aplicável.
- Sair da conta.

Utilizar descrições simples quando necessárias.

Não exibir ações incompatíveis com a situação atual do assinante.

## 5. IDENTIFICAÇÃO VISUAL DO ASSINANTE

Criar um componente de identificação pessoal premium.

Apresentar:

- Fotografia circular ou conforme padrão aprovado.
- Nome completo.
- Número exclusivo.
- Data de ingresso.
- Identificação do plano.
- Status da assinatura.

Utilizar o dourado de maneira discreta.

Não criar efeitos luminosos, metálicos artificiais ou gradientes decorativos.

Não utilizar a fotografia do Padre Alex como avatar do assinante.

Na ausência de fotografia, utilizar:

- Iniciais do nome.
- Avatar neutro.

O componente deverá transmitir pertencimento e identificação individual, sem estabelecer hierarquias entre os assinantes.

Não criar categorias de prestígio ou classificações de usuários não previstas nas regras comerciais.

## 6. NÚMERO EXCLUSIVO DO ASSINANTE

Reutilizar a estrutura de identificação implementada no PROMPT 04.

Formato planejado:

365-XXXXXXXX

Exemplos demonstrativos:

- 365-83729416
- 365-49268173
- 365-71635082

O número deverá ser:

- Aleatório.
- Único.
- Permanente.
- Não sequencial.
- Independente do plano.
- Independente da posição de cadastro.
- Independente da quantidade de assinantes existentes.

Não gerar novos números após atualização da página, login, renovação ou alteração do plano.

Preservar o número em casos de:

- Expiração.
- Cancelamento.
- Renovação.
- Reativação.
- Alteração de fotografia.
- Alteração de nome.
- Alteração de e-mail.
- Alteração de telefone.

Diferenciar o identificador técnico interno do número público de assinante.

A geração definitiva e a garantia global de unicidade serão realizadas no backend.

Caso o momento de atribuição do número ainda não esteja aprovado, preservar a configuração demonstrativa existente e registrar a pendência.

Não utilizar o número como senha, token ou prova de identidade.

Preparar sua utilização futura na busca administrativa e na central de suporte.

## 7. EDIÇÃO DOS DADOS PESSOAIS

Implementar a área Editar meus dados.

Permitir consultar e alterar, conforme as regras estabelecidas:

- Nome completo.
- Fotografia.
- Telefone.
- E-mail.
- Preferências pessoais autorizadas.

Permitir:

- Adicionar fotografia.
- Alterar fotografia.
- Remover fotografia.
- Visualizar a imagem selecionada.
- Salvar alterações.
- Cancelar alterações.

Utilizar as estruturas de perfil existentes.

Não criar uma segunda base independente de usuários.

O número exclusivo do assinante não deverá ser editável.

Alterações de e-mail e telefone que futuramente exigirem confirmação de identidade deverão possuir fluxos demonstrativos apropriados.

Não declarar uma informação como verificada sem confirmação real.

Não solicitar informações pessoais desnecessárias.

## 8. MINHA JORNADA 365

Implementar a área Minha Jornada 365 como espaço de acompanhamento da caminhada individual do assinante.

Apresentar indicadores calculados a partir das atividades registradas.

Prever:

- Membro desde.
- Tempo de participação na plataforma.
- Dias com atividades registradas.
- Áudios ouvidos.
- Reflexões acessadas.
- Práticas espirituais registradas.
- Aulas concluídas.
- Séries concluídas.
- Travessias iniciadas.
- Travessias concluídas.
- Retiros realizados.
- E-books consultados.
- Hábitos acompanhados, quando aplicável.

Não confundir tempo de assinatura com quantidade de dias efetivamente utilizados.

Não utilizar percentuais arbitrários de evolução pessoal.

Não criar pontuações que representem suposta evolução espiritual, emocional ou psicológica.

A Minha Jornada 365 deverá apresentar informações descritivas, não avaliações sobre o valor, a fé ou a condição emocional da pessoa.

Não utilizar rankings, competições ou comparações entre assinantes.

## 9. ACOMPANHAMENTO DA CONSTÂNCIA

Preparar indicadores de participação individual.

Exemplos:

- Dias em que acessou conteúdos.
- Dias com atividades registradas.
- Sequências de utilização, quando aplicável.
- Conteúdos concluídos durante determinado período.

Permitir consulta por períodos, como:

- Este mês.
- Últimos 30 dias.
- Este ano.
- Desde meu ingresso.

Os indicadores deverão corresponder aos registros existentes.

Não apresentar mensagens que gerem culpa pela interrupção de uma sequência.

Não penalizar períodos sem acesso.

Não utilizar mecanismos manipulativos de retenção.

## 10. MEU PROGRESSO

Implementar uma central de acompanhamento de conteúdos e atividades.

Reutilizar os serviços de progresso implementados nos PROMPTS 05, 06 e 07.

Organizar:

- Áudios.
- Vídeos.
- Séries.
- Aulas.
- Travessias.
- Retiros.
- E-books.
- Ferramentas práticas.
- Atividades pessoais autorizadas.

Diferenciar:

- Não iniciado.
- Em andamento.
- Concluído.

Permitir:

- Consultar progresso.
- Continuar conteúdo.
- Retomar aula.
- Continuar jornada.
- Consultar conteúdos concluídos.

Utilizar percentuais somente quando existir uma base objetiva de cálculo.

Exemplo:

Uma série com quatro aulas concluídas de um total de oito deverá apresentar progresso de 50%.

Não duplicar os históricos existentes.

## 11. MEU HISTÓRICO

Implementar uma área de histórico de utilização individual.

Permitir consultar:

- Conteúdos acessados.
- Áudios reproduzidos.
- Aulas assistidas.
- Jornadas iniciadas.
- Jornadas concluídas.
- Materiais consultados.
- Práticas registradas.

Prever organização cronológica e filtros simples.

Não apresentar logs técnicos ao assinante.

Não misturar o histórico de consumo com registros privados do diário.

A auditoria técnica completa continuará exclusiva do ADM Master.

## 12. MEUS FAVORITOS

Consolidar os serviços de favoritos implementados nos prompts anteriores.

Permitir consultar todos os conteúdos favoritados em um único local.

Organizar por:

- Áudios.
- Vídeos.
- Reflexões.
- Orações.
- E-books.
- Séries.
- Aulas.
- Travessias.
- Retiros.
- Ferramentas práticas.

Permitir:

- Buscar conteúdo.
- Filtrar.
- Abrir.
- Reproduzir.
- Ler.
- Remover dos favoritos.
- Baixar quando autorizado.

Preservar os favoritos associados ao respectivo usuário.

Não duplicar conteúdos presentes em diferentes módulos.

Caso determinado conteúdo deixe de estar disponível, apresentar uma situação compreensível.

Não remover silenciosamente registros de favoritos em função de alteração de plano ou expiração da assinatura.

Respeitar as regras de acesso vigentes.

## 13. MEUS DOWNLOADS

Implementar a central de gerenciamento de conteúdos armazenados no dispositivo.

Apresentar:

- Conteúdo.
- Tipo de mídia.
- Tamanho do arquivo, quando disponível.
- Data do download.
- Situação do armazenamento.
- Disponibilidade offline.
- Espaço utilizado, quando tecnicamente mensurável.

Permitir:

- Abrir conteúdo baixado.
- Ouvir áudio sem internet.
- Assistir vídeo previamente armazenado, quando suportado.
- Ler materiais disponíveis localmente.
- Remover download.
- Repetir download interrompido.
- Consultar a situação dos downloads.

Diferenciar:

- Disponível sem internet.
- Download em andamento.
- Download interrompido.
- Download indisponível.
- Arquivo removido.

Não apresentar conteúdos como disponíveis offline quando os respectivos arquivos não estiverem efetivamente armazenados.

Não confundir metadados de download com arquivos reais.

A consolidação da infraestrutura PWA ocorrerá no PROMPT 15.

## 14. PREFERÊNCIAS DE DOWNLOAD

Preparar configurações para:

- Download manual.
- Download automático dos áudios diários.
- Download somente por Wi-Fi.
- Gerenciamento de espaço.
- Remoção de arquivos antigos.
- Qualidade de mídia, quando disponível.

Não ativar configurações de consumo elevado de dados sem informação e autorização do usuário.

Não garantir funcionamento automático em segundo plano sem validação técnica.

Caso o navegador não permita identificar o tipo de conexão, não apresentar a configuração como efetivamente aplicada.

Registrar as limitações relacionadas ao iOS, Android e navegadores.

Não excluir automaticamente registros pessoais do diário ou planner durante a limpeza de mídias.

## 15. MINHA ASSINATURA

Implementar a área de gerenciamento da assinatura.

Apresentar:

- Nome do plano.
- Status.
- Data da contratação.
- Data de início.
- Data de vencimento.
- Duração contratada.
- Valor contratado.
- Modalidade de pagamento.
- Situação da renovação.
- Benefícios incluídos.
- Histórico de alterações.

Utilizar ações compatíveis com a situação atual:

- Renovar minha assinatura.
- Conhecer outros planos.
- Alterar meu plano.
- Reativar minha assinatura.
- Gerenciar renovação.
- Solicitar cancelamento.

Não apresentar todas as ações simultaneamente quando não forem pertinentes.

A situação da assinatura deverá ser apresentada de forma clara e objetiva.

## 16. ESTADOS DA ASSINATURA

Reutilizar o modelo de dados existente.

Prever estados como:

- Sem assinatura.
- Aguardando pagamento.
- Ativa.
- Próxima do vencimento.
- Expirada.
- Cancelamento programado.
- Cancelada.
- Suspensa, quando aplicável.

Diferenciar obrigatoriamente:

- Status da conta.
- Status da assinatura.
- Status do pagamento.
- Status da renovação.
- Direito de acesso aos conteúdos.

Não tratar essas informações como um único campo.

Não considerar uma assinatura ativa exclusivamente porque o usuário iniciou um pagamento.

Na primeira fase, utilizar transições demonstrativas coerentes.

## 17. PLANOS DISPONÍVEIS

Implementar uma estrutura dinâmica de apresentação dos planos.

Cada plano deverá poder possuir:

- Identificador.
- Nome.
- Descrição.
- Preço.
- Duração.
- Periodicidade de cobrança.
- Modalidade de pagamento.
- Possibilidade de parcelamento.
- Benefícios.
- Conteúdos incluídos.
- Conteúdos exclusivos.
- Jornadas incluídas.
- Retiros incluídos.
- Treinamentos incluídos.
- Condições de renovação.
- Status comercial.

Preparar suporte a diferentes durações, como:

- Mensal.
- Trimestral.
- Anual.
- Outras durações autorizadas.

Não fixar os planos no código-fonte.

Não estabelecer preços comerciais definitivos sem autorização.

Não presumir que o Fortemente ou o Retiro Quaresmal estarão disponíveis em todos os planos.

Os benefícios deverão ser vinculados dinamicamente aos planos.

A administração autorizada deverá conseguir configurar os planos posteriormente.

## 18. COMPARAÇÃO DE PLANOS

Implementar uma experiência simples de comparação de planos.

Permitir visualizar:

- Nome.
- Valor total.
- Duração.
- Periodicidade.
- Benefícios.
- Conteúdos incluídos.
- Condições de pagamento.

Utilizar linguagem clara, especialmente para o público idoso.

Diferenciar:

- Valor mensal.
- Valor total contratado.
- Valor de cada parcela.
- Quantidade de parcelas.
- Cobrança recorrente.
- Pagamento único parcelado.

Não apresentar um plano anual parcelado como assinatura mensal independente.

Não esconder o valor total da contratação.

Evitar excesso de tabelas comparativas em telas pequenas.

Não utilizar:

- Contadores artificiais de urgência.
- Descontos fictícios.
- Escassez não comprovada.
- Planos destacados como mais populares sem dados que sustentem essa informação.
- Práticas comerciais manipulativas.

## 19. CHECKOUT INTEGRADO

Implementar a experiência demonstrativa de contratação e pagamento dentro do aplicativo.

O checkout deverá preservar a identidade visual do 365 Todo Santo Dia.

Fluxo previsto:

1. Selecionar plano.
2. Consultar benefícios.
3. Conferir dados pessoais necessários.
4. Selecionar forma de pagamento.
5. Revisar a contratação.
6. Confirmar a intenção de pagamento.
7. Acompanhar o status.
8. Visualizar a confirmação demonstrativa.

Reduzir a quantidade de etapas sempre que possível, sem omitir informações essenciais.

O usuário deverá saber:

- O que está contratando.
- Quanto pagará.
- Por quanto tempo terá acesso.
- Como será cobrado.
- Se haverá renovação automática.
- Quais benefícios estão incluídos.

Não solicitar informações desnecessárias.

Não implementar processamento financeiro real.

## 20. RESUMO DA CONTRATAÇÃO

Antes da confirmação, apresentar:

- Plano escolhido.
- Duração.
- Benefícios principais.
- Valor total.
- Desconto, quando efetivamente aplicado.
- Valor final.
- Forma de pagamento.
- Parcelamento, quando disponível.
- Informações de renovação.
- Data prevista de início do acesso.
- Condições aplicáveis.

Não utilizar descontos ou cupons demonstrativos como ofertas comerciais reais.

Caso existam tarifas repassadas ao assinante, deverão ser previamente autorizadas, transparentes e apresentadas antes da confirmação.

Não estabelecer cobrança adicional sem regra aprovada.

Utilizar valores monetários provenientes da base centralizada de planos.

Não calcular preços diretamente em múltiplas interfaces independentes.

## 21. PAGAMENTO PIX

Implementar o fluxo demonstrativo de pagamento PIX.

Prever:

- Resumo do pagamento.
- Valor.
- Identificação da cobrança.
- Área para QR Code.
- Área para código PIX Copia e Cola.
- Botão de copiar código.
- Prazo de validade, quando aplicável.
- Situação do pagamento.
- Orientações de utilização.
- Opção de retornar.
- Tratamento de cobrança expirada.

Utilizar linguagem acessível.

Exemplo de orientação:

“Abra o aplicativo do seu banco e escolha pagar com PIX.”

Na primeira fase:

- Utilizar identificadores fictícios.
- Utilizar QR Code não pagável, claramente identificado como demonstrativo.
- Não gerar cobranças reais.
- Não apresentar códigos PIX que permitam transferências efetivas.
- Não utilizar chaves PIX reais.
- Não declarar pagamento confirmado sem execução da transição simulada correspondente.

O pagamento real deverá ser confirmado pelo backend por meio do gateway integrado.

Não liberar acesso apenas porque o usuário informou que realizou o pagamento.

## 22. PAGAMENTO COM CARTÃO DE CRÉDITO

Implementar a experiência demonstrativa de pagamento com cartão.

Prever:

- Seleção da modalidade de pagamento.
- Parcelamento, quando autorizado.
- Resumo financeiro.
- Informações de recorrência, quando aplicável.
- Interface preparada para utilização segura dos componentes do gateway.
- Estado de processamento.
- Estado de aprovação.
- Estado de recusa.
- Estado de falha.

Não solicitar cartões reais durante a primeira fase.

Não armazenar:

- Número completo de cartão.
- Código de segurança.
- Dados de cartão em armazenamento local.
- Dados de cartão em logs.
- Informações financeiras sensíveis.

Utilizar cartões fictícios predefinidos ou componentes demonstrativos seguros.

A estratégia definitiva de captura dos dados deverá ser definida conforme os recursos oficiais do gateway na segunda fase.

Não assumir que o processamento poderá ocorrer integralmente em componentes próprios sem requisitos adicionais de segurança.

## 23. ESTADOS DO PAGAMENTO

Preparar uma estrutura consistente de estados financeiros.

Prever:

- Pagamento iniciado.
- Aguardando pagamento.
- Em processamento.
- Confirmado.
- Recusado.
- Expirado.
- Cancelado.
- Estornado.
- Reembolsado.
- Em contestação, quando aplicável.

Diferenciar confirmação do pagamento e liquidação financeira.

Na primeira fase, utilizar serviços simulados centralizados.

Não gerar transações independentes a cada atualização de página.

Não registrar pagamentos duplicados em função de múltiplos toques no botão de confirmação.

Preparar mecanismos de prevenção de duplicidade e identificadores de transação.

A implementação definitiva de idempotência e confirmação será realizada no backend.

## 24. CONFIRMAÇÃO DA ASSINATURA

Implementar uma tela demonstrativa de confirmação de contratação.

Apresentar:

- Confirmação do pagamento simulado.
- Plano contratado.
- Data de início.
- Data de vencimento.
- Número do assinante, quando atribuído.
- Benefícios disponíveis.
- Acesso ao aplicativo.

Utilizar uma ação principal clara:

“Começar minha jornada.”

Não utilizar confetes, brilhos artificiais ou efeitos decorativos associados à inteligência artificial.

Não apresentar promessa de acesso antes da confirmação válida do pagamento.

Manter coerência entre a transação, assinatura e permissões demonstrativas.

## 25. RENOVAÇÃO DA ASSINATURA

Implementar o fluxo demonstrativo de renovação.

Permitir:

- Consultar assinatura atual.
- Consultar data de vencimento.
- Consultar condições de renovação.
- Selecionar plano disponível.
- Selecionar forma de pagamento.
- Revisar valores.
- Confirmar renovação demonstrativa.
- Consultar nova vigência.

Preservar:

- Número do assinante.
- Perfil.
- Favoritos.
- Histórico.
- Progresso.
- Registros pessoais.
- Histórico de distribuição de conteúdos.

Não tratar renovação como criação de uma nova conta.

Preparar regras configuráveis para definição da nova vigência.

Não assumir que toda renovação deverá iniciar na data do pagamento.

Registrar a política definitiva de renovação antecipada, vigência remanescente e extensão do acesso como pendência quando ainda não aprovada.

## 26. ALTERAÇÃO DE PLANO

Implementar um fluxo demonstrativo de alteração de plano.

Permitir:

- Consultar plano atual.
- Comparar outros planos.
- Consultar diferenças de benefícios.
- Selecionar novo plano.
- Consultar valores.
- Consultar data prevista de alteração.
- Confirmar intenção de mudança.

Preparar suporte a:

- Upgrade.
- Downgrade.
- Alteração de duração.
- Alteração de periodicidade.

Não aplicar cobranças proporcionais, créditos ou restituições automaticamente sem regras aprovadas.

Não presumir que toda alteração deverá ocorrer imediatamente.

Registrar como pendência as regras comerciais referentes a:

- Vigência remanescente.
- Créditos.
- Diferença de valores.
- Migração de benefícios.
- Alteração imediata ou no próximo ciclo.

Não excluir o histórico pessoal durante a mudança.

## 27. REATIVAÇÃO DE ASSINATURA

Implementar o fluxo destinado a assinantes com acesso expirado ou cancelado.

Permitir:

- Consultar situação atual.
- Consultar planos disponíveis.
- Selecionar plano.
- Realizar checkout demonstrativo.
- Acompanhar pagamento.
- Reativar acesso após confirmação simulada.

O assinante deverá manter o mesmo número exclusivo.

Preservar seus registros pessoais, favoritos, progresso e histórico de distribuição.

Não exigir novo cadastro.

Não apresentar como novo um áudio anteriormente disponibilizado apenas porque a assinatura foi reativada.

## 28. GERENCIAMENTO DA RENOVAÇÃO AUTOMÁTICA

Preparar a experiência de gerenciamento da recorrência.

Apresentar:

- Renovação automática ativa ou inativa.
- Próxima cobrança prevista.
- Valor previsto.
- Plano correspondente.
- Modalidade de pagamento.
- Condições aplicáveis.

Permitir consultar e alterar a preferência de renovação, conforme as regras comerciais e técnicas autorizadas.

Não ativar recorrência de maneira oculta.

Não confundir parcelamento de um plano com renovação automática.

A operação efetiva dependerá das capacidades do gateway escolhido.

Não realizar cobranças reais.

## 29. CANCELAMENTO DA ASSINATURA

Implementar um fluxo demonstrativo de cancelamento.

Apresentar:

- Plano atual.
- Situação da assinatura.
- Consequências do cancelamento.
- Data prevista de encerramento do acesso, quando definida.
- Informações sobre cobranças futuras.
- Condições aplicáveis.
- Confirmação da solicitação.

Permitir registrar motivo opcional do cancelamento.

Não exigir justificativa para permitir a solicitação.

Não criar obstáculos artificiais.

Não confundir:

- Cancelamento da renovação automática.
- Encerramento da assinatura.
- Solicitação de reembolso.
- Exclusão da conta.

Não assumir que o cancelamento sempre provocará encerramento imediato do acesso.

As regras comerciais e jurídicas definitivas deverão ser validadas posteriormente.

Preservar os registros pessoais do assinante.

## 30. SOLICITAÇÕES DE REEMBOLSO

Preparar a interface demonstrativa para consulta ou solicitação de reembolso quando aplicável.

Prever:

- Seleção da transação.
- Valor.
- Data.
- Motivo opcional.
- Status da solicitação.
- Histórico.
- Informações sobre a análise.

Não prometer aprovação automática.

Não realizar devoluções reais.

Não estabelecer prazos jurídicos ou políticas definitivas sem validação.

A gestão administrativa de reembolsos, estornos e conciliação será desenvolvida no PROMPT 12.

## 31. MEUS PAGAMENTOS

Implementar a área de histórico financeiro individual.

Apresentar:

- Data.
- Plano.
- Valor.
- Forma de pagamento.
- Identificador da transação.
- Status.
- Informações de parcelamento, quando aplicável.
- Acesso aos comprovantes disponíveis.

Permitir:

- Consultar pagamento.
- Buscar.
- Filtrar por período.
- Filtrar por status.
- Consultar detalhes.
- Consultar comprovante.

Não apresentar ao assinante informações internas sobre:

- Split financeiro.
- Remuneração da FloxHub.
- Carteiras dos beneficiários.
- Tarifas internas da operação.
- Saques.
- Contas bancárias dos beneficiários.

Essas informações pertencem aos ambientes administrativos autorizados.

## 32. COMPROVANTES

Preparar consulta e geração de comprovantes demonstrativos.

Cada comprovante deverá apresentar:

- Identificação do 365 Todo Santo Dia.
- Identificação do assinante.
- Número da transação.
- Plano.
- Valor.
- Data.
- Forma de pagamento.
- Status.

Permitir visualização e download de documento demonstrativo quando tecnicamente disponível.

Identificar claramente os comprovantes da primeira fase como documentos sem validade financeira.

Não confundir comprovante de pagamento com nota fiscal.

Não emitir documentos fiscais simulando validade jurídica.

Preparar integração futura com comprovantes oficiais disponibilizados pelo provedor financeiro.

## 33. PREPARAÇÃO PARA O SPLIT FINANCEIRO

Preservar integralmente as regras financeiras documentadas anteriormente.

A remuneração contratual da FloxHub corresponde a R$ 45,00 por mês contratado de cada assinatura, conforme a regra estabelecida.

Preparar os contratos de dados necessários para identificar:

- Plano contratado.
- Quantidade de meses.
- Valor bruto.
- Modalidade de cobrança.
- Parcelamento.
- Identificador da transação.
- Vigência da regra financeira.

Não transformar o split em percentual fixo.

Não exibir a divisão financeira ao assinante.

Não executar distribuição real de recursos.

Não definir unilateralmente a responsabilidade pelas tarifas, descontos, estornos, antecipações ou reembolsos.

A arquitetura financeira completa será desenvolvida nos PROMPTS 12 e 13.

## 34. PREPARAÇÃO PARA O GATEWAY

Respeitar a arquitetura de serviços e adaptadores existente.

Documentação oficial de referência do Asaas:

https://docs.asaas.com/docs/visao-geral

Preparar a estrutura para integração futura com o gateway financeiro aprovado.

Não acoplar diretamente os componentes do checkout à API do provedor.

Separar:

- Seleção de plano.
- Criação da contratação.
- Criação da cobrança.
- Consulta de pagamento.
- Confirmação de pagamento.
- Atualização de assinatura.
- Gerenciamento de recorrência.
- Emissão de comprovantes.

Utilizar um serviço de pagamentos simulado nesta fase.

Não instalar SDKs externos sem necessidade.

Não solicitar credenciais.

Não conectar ambientes sandbox ou produção.

Não realizar chamadas reais ao Asaas ou Mercado Pago.

Na segunda fase, validar as capacidades do gateway, incluindo split de valor fixo, recorrência, parcelamento, tarifas e confirmação por webhook.

## 35. PREFERÊNCIAS DE NOTIFICAÇÕES

Implementar uma área de configuração das comunicações.

Prever preferências relacionadas a:

- Áudio diário.
- Novos conteúdos.
- Novas aulas.
- Jornadas.
- Retiros.
- Lembretes pessoais.
- Avisos de assinatura.
- Renovação.
- Comunicados institucionais.
- Comunicações comerciais opcionais.

Diferenciar os canais:

- Aplicativo.
- E-mail.
- WhatsApp.

Não ativar automaticamente comunicações comerciais opcionais sem autorização.

Diferenciar comunicações operacionais necessárias de preferências de marketing.

Utilizar linguagem clara sobre a finalidade de cada categoria.

A integração real será realizada posteriormente.

A central administrativa de automações será desenvolvida no PROMPT 11.

## 36. AJUSTAR VISUALIZAÇÃO

Reutilizar a infraestrutura de acessibilidade existente.

Disponibilizar:

- Tamanho normal.
- Tamanho grande.
- Tamanho extra grande.
- Contraste ampliado.
- Redução de movimento.
- Restaurar configuração padrão.

Apresentar uma prévia das alterações.

Garantir que as preferências sejam aplicadas também em:

- Perfil.
- Planos.
- Checkout.
- Pagamentos.
- Comprovantes.
- Cancelamento.
- Renovação.

Não permitir cortes, sobreposição de textos ou botões inacessíveis.

A acessibilidade do checkout é requisito obrigatório.

## 37. SEGURANÇA E PRIVACIDADE

Implementar a interface de gerenciamento das informações pessoais.

Prever:

- Alterar senha.
- Consultar informações da conta.
- Preferências de privacidade.
- Consultar termos de uso.
- Consultar política de privacidade.
- Gerenciar sessões, conforme escopo.
- Solicitar exportação dos próprios dados.
- Solicitar exclusão da conta.

Não confundir exclusão da conta com cancelamento da assinatura.

A exclusão definitiva deverá depender de confirmação apropriada.

Preparar tratamento de registros que possam possuir obrigações legais de retenção.

Não definir políticas jurídicas definitivas sem aprovação.

Não declarar que uma solicitação foi enviada ou processada externamente quando estiver apenas simulada.

Preservar a privacidade do diário, planner, registros emocionais e demais conteúdos pessoais.

## 38. AJUDA COM O APLICATIVO

Expandir a central de ajuda implementada no PROMPT 04.

Incluir orientações sobre:

- Alterar fotografia.
- Atualizar dados.
- Encontrar o número de assinante.
- Consultar a assinatura.
- Contratar plano.
- Pagar com PIX.
- Pagar com cartão.
- Renovar.
- Alterar plano.
- Cancelar assinatura.
- Consultar comprovantes.
- Gerenciar favoritos.
- Baixar conteúdos.
- Acessar conteúdos sem internet.
- Aumentar o tamanho dos textos.

Utilizar linguagem acessível.

Preparar a possibilidade de solicitar suporte técnico.

Não inventar canais de atendimento, e-mails, telefones ou horários.

Manter a diferenciação entre:

- Ajuda com o aplicativo.
- Preciso de uma pausa.

Não apresentar suporte técnico como atendimento emocional ou espiritual individual.

## 39. FUNCIONAMENTO ONLINE E OFFLINE

Preservar a arquitetura offline.

Preparar a consulta local de informações previamente armazenadas, quando autorizada.

Prever:

- Identificação do assinante.
- Preferências de visualização.
- Favoritos armazenados.
- Conteúdos baixados.
- Progresso registrado.
- Informações básicas da assinatura previamente consultadas.

Quando sem conexão, informar que os dados da assinatura poderão corresponder à última atualização disponível.

Não apresentar informações financeiras armazenadas como necessariamente atuais.

Operações que exigirão conexão real:

- Contratação.
- Pagamento.
- Renovação.
- Alteração de plano.
- Reativação.
- Consulta atualizada de pagamentos.
- Alteração de informações que exijam confirmação.
- Sincronização com o servidor.

Não simular confirmação de pagamentos offline.

A política definitiva de validade do acesso offline deverá permanecer documentada até validação.

## 40. PRIVACIDADE APÓS VENCIMENTO DA ASSINATURA

Diferenciar acesso aos conteúdos contratados de acesso aos registros pessoais.

Não excluir automaticamente:

- Diário.
- Planner.
- Metas.
- Hábitos.
- Registros emocionais.
- Favoritos.
- Histórico.
- Progresso.

Preservar o número e a identidade do assinante.

Preparar uma experiência clara para renovação ou reativação.

A política definitiva sobre consulta, edição e exportação dos dados pessoais após o vencimento deverá ser aprovada antes da implementação efetiva.

Não bloquear indevidamente o gerenciamento da conta, o suporte ou os mecanismos de exercício de direitos sobre dados pessoais.

Não criar regras comerciais definitivas sem autorização.

## 41. CORRESPONDÊNCIA ADMINISTRATIVA

Aplicar integralmente a diretriz de gestão integral.

Preparar os módulos administrativos responsáveis por:

### Gestão de assinantes

- Identificação.
- Nome.
- Contato.
- Fotografia, quando autorizada.
- Número de assinante.
- Plano.
- Vigência.
- Status.
- Histórico de contratação.
- Histórico de renovação.

### Gestão de planos

- Nome.
- Descrição.
- Preço.
- Duração.
- Periodicidade.
- Benefícios.
- Elegibilidade.
- Modalidades de pagamento.
- Parcelamento.
- Status comercial.
- Versionamento.

### Gestão financeira

- Transações.
- Pagamentos.
- Renovações.
- Alterações de plano.
- Cancelamentos.
- Reembolsos.
- Comprovantes.
- Conciliação.

### Gestão institucional

- Termos.
- Política de privacidade.
- Conteúdos de ajuda.
- Orientações de pagamento.
- Canais oficiais de suporte.
- Comunicações operacionais.

Nenhuma configuração comercial que precise ser alterada regularmente deverá depender de modificação do código-fonte.

A implementação administrativa completa ocorrerá nos respectivos prompts.

## 42. VERSIONAMENTO DE PLANOS E CONTRATAÇÕES

Preparar a arquitetura para preservar as condições comerciais contratadas.

Cada contratação deverá possuir referência à versão do plano vigente naquele momento.

Não alterar automaticamente o histórico de uma assinatura existente quando:

- O preço do plano for atualizado.
- A descrição comercial for alterada.
- Novos benefícios forem adicionados.
- Benefícios forem modificados.
- A regra financeira for alterada.

Preparar registros históricos de:

- Valor contratado.
- Duração.
- Benefícios.
- Versão do plano.
- Regra financeira.
- Data de contratação.
- Condições de renovação.

As regras sobre aplicação de novos benefícios a assinaturas existentes deverão ser configuráveis e posteriormente validadas.

Não utilizar a versão atual do catálogo para recalcular transações históricas.

## 43. VISÃO GLOBAL DO ADM MASTER

Preparar as interfaces para a funcionalidade futura de visualização como assinante.

A FloxHub deverá conseguir diagnosticar situações como:

- Número de assinante incorreto.
- Fotografia não carregada.
- Plano não reconhecido.
- Benefício contratado indisponível.
- Pagamento não atualizado.
- Assinatura expirada incorretamente.
- Erro no checkout.
- Falha de renovação.
- Conteúdo favorito indisponível.
- Download interrompido.
- Progresso inconsistente.
- Problemas de acessibilidade.
- Falhas de sessão.

Reutilizar as interfaces reais do assinante durante a futura visualização de suporte.

Não criar uma versão paralela do aplicativo.

Preparar informações técnicas minimizadas.

Não disponibilizar ao ADM Master dados completos de cartão, senhas ou registros íntimos.

O modo de visualização de suporte deverá respeitar o princípio de somente leitura.

As correções deverão ser realizadas por ferramentas administrativas autorizadas e auditadas.

A implementação completa ocorrerá nos PROMPTS 09 e 14.

## 44. DADOS DEMONSTRATIVOS

Expandir a base centralizada com exemplos suficientes para validar os fluxos.

Prever:

- Assinantes ativos.
- Assinantes sem assinatura.
- Assinantes próximos do vencimento.
- Assinantes expirados.
- Assinantes cancelados.
- Diferentes planos.
- Diferentes benefícios.
- Pagamentos pendentes.
- Pagamentos confirmados.
- Pagamentos recusados.
- Renovações.
- Reativações.
- Cancelamentos.
- Comprovantes.
- Favoritos.
- Downloads.
- Indicadores de progresso.

Utilizar dados fictícios coerentes.

Os valores financeiros ilustrativos não deverão ser tratados como preços oficiais.

Não utilizar dados bancários, cartões ou chaves PIX reais.

Manter identificadores estáveis e consistentes entre os três ambientes.

Não criar massas de dados excessivas.

## 45. ARQUITETURA E REUTILIZAÇÃO

Reutilizar:

- Serviço de sessão.
- Serviço de perfil.
- Serviço de assinantes.
- Serviço de progresso.
- Serviço de favoritos.
- Serviço de downloads.
- Serviço de notificações.
- Preferências de acessibilidade.
- Componentes de formulário.
- Componentes financeiros.
- Serviços simulados.
- Camada de armazenamento.
- Contratos de dados.
- Verificação demonstrativa de permissões.

Não criar bases independentes de assinatura ou pagamento em cada tela.

Centralizar cálculos monetários.

Utilizar centavos inteiros ou representação decimal apropriada.

Manter separação entre interface, regras de negócio e serviços financeiros.

Preparar substituição futura dos adaptadores simulados por integrações reais.

## 46. ACESSIBILIDADE E SIMPLICIDADE DO CHECKOUT

Validar especialmente a experiência de pessoas idosas.

O usuário deverá conseguir:

- Identificar o plano.
- Compreender o preço.
- Compreender a duração.
- Identificar a forma de pagamento.
- Confirmar os dados.
- Copiar o código PIX demonstrativo.
- Consultar a situação do pagamento.
- Voltar.
- Pedir ajuda.

Utilizar:

- Botões grandes.
- Textos legíveis.
- Rótulos permanentes.
- Instruções curtas.
- Contraste adequado.
- Áreas de toque confortáveis.
- Confirmações claras.
- Mensagens de erro compreensíveis.

Não utilizar termos técnicos financeiros sem explicação quando destinados ao assinante.

Não utilizar ícones isolados para ações essenciais.

Não esconder informações importantes em tooltips.

## 47. REVISÃO VISUAL PREVENTIVA

Revisar os componentes implementados e os componentes compartilhados diretamente afetados.

Identificar e corrigir:

- Ícones associados à inteligência artificial.
- Efeitos decorativos de blur.
- Glow.
- Pontos luminosos.
- Degradês artificiais.
- Fundos abstratos.
- Travessões inadequados.
- Linguagem artificial.
- Palavras quebradas incorretamente.
- Textos cortados.
- Sobreposição de elementos.
- Cards excessivamente estreitos.
- Botões pequenos.
- Problemas de contraste.
- Desalinhamentos.
- Problemas de responsividade.

Revisar especificamente os componentes de capa utilizados anteriormente em “Perdoar no seu tempo” e “Ouvir de verdade”, caso ainda existam ocorrências dos efeitos proibidos.

Priorizar correções centralizadas.

Não reconstruir telas que já estejam aprovadas.

Garantir que o controle denominado “Desenvolvimento”, ou qualquer ferramenta equivalente de teste, permaneça isolado da experiência destinada aos assinantes em produção.

## 48. ECONOMIA DE TOKENS

Aplicar rigorosamente TOKEN_EFFICIENCY.md.

Priorizar:

- Consultas direcionadas.
- Reutilização de componentes.
- Reutilização de serviços.
- Alterações incrementais.
- Dados centralizados.
- Testes proporcionais ao impacto.
- Correções localizadas.
- Relatórios objetivos.

Não reconstruir os módulos desenvolvidos anteriormente.

Não criar múltiplos checkouts independentes quando uma estrutura compartilhada for suficiente.

Não duplicar regras financeiras.

Não instalar dependências desnecessárias.

Não comprometer segurança, privacidade, acessibilidade ou qualidade visual para reduzir consumo de tokens.

## 49. TESTES OBRIGATÓRIOS

### Perfil e identificação

Validar:

- Nome correto.
- Fotografia correta.
- Avatar padrão.
- Edição dos dados.
- Persistência da identificação.
- Unicidade demonstrativa do número.
- Preservação do número após alteração de plano e reativação.

### Minha Jornada 365

Validar:

- Indicadores.
- Histórico.
- Progresso.
- Cálculos.
- Continuidade dos conteúdos.
- Ausência de percentuais arbitrários.

### Favoritos e downloads

Validar:

- Consulta.
- Filtros.
- Remoção.
- Persistência.
- Abertura de conteúdos.
- Disponibilidade offline efetiva.
- Tratamento de arquivos inexistentes.

### Planos e assinaturas

Validar:

- Consulta de planos.
- Benefícios.
- Comparação.
- Elegibilidade.
- Vigência.
- Estados de assinatura.
- Versionamento das condições comerciais.

### Checkout

Validar:

- Seleção de plano.
- Resumo da contratação.
- Valores.
- PIX demonstrativo.
- Cartão demonstrativo.
- Pagamento pendente.
- Pagamento confirmado.
- Pagamento recusado.
- Pagamento expirado.
- Prevenção de duplicidade.
- Tratamento de falhas.

### Gerenciamento de assinatura

Validar:

- Renovação.
- Reativação.
- Alteração de plano.
- Cancelamento.
- Recorrência demonstrativa.
- Preservação dos registros pessoais.

### Pagamentos e comprovantes

Validar:

- Histórico.
- Filtros.
- Detalhamento.
- Consistência dos valores.
- Comprovantes demonstrativos.
- Ausência de informações financeiras internas na área do assinante.

### Segurança e privacidade

Validar:

- Isolamento entre usuários.
- Ausência de senhas nos logs.
- Ausência de dados reais de cartão.
- Ausência de credenciais.
- Proteção dos registros pessoais.
- Preparação para suporte com dados minimizados.
- Separação entre cancelamento e exclusão de conta.

### Offline

Validar:

- Consulta de informações locais autorizadas.
- Identificação de dados desatualizados.
- Abertura dos conteúdos armazenados.
- Tratamento de operações que exigem conexão.
- Ausência de confirmações financeiras indevidas.

### Qualidade visual e acessibilidade

Validar:

- Ausência de estética associada à inteligência artificial.
- Ausência de efeitos decorativos proibidos.
- Ausência de travessões inadequados.
- Ausência de palavras quebradas incorretamente.
- Legibilidade.
- Contraste.
- Ampliação de textos.
- Responsividade.
- Navegação por teclado.
- Estados de foco.
- Áreas de toque.
- Clareza dos fluxos financeiros.

### Qualidade técnica

Executar:

- Verificação de tipagem.
- Build.
- Análise estática.
- Testes direcionados.
- Testes de regressão das funcionalidades compartilhadas afetadas.

Corrigir falhas impeditivas.

Não declarar testes não realizados como aprovados.

## 50. CRITÉRIOS DE ACEITAÇÃO

O PROMPT 08 será considerado concluído quando:

- Meu Perfil estiver funcional.
- A identificação individual estiver consistente.
- A fotografia do assinante puder ser gerenciada.
- Minha Jornada 365 estiver disponível.
- Meu progresso estiver integrado.
- Meus Favoritos estiver consolidado.
- Meus Downloads estiver disponível conforme a infraestrutura atual.
- Minha assinatura estiver funcional.
- Os planos estiverem configuráveis.
- O checkout demonstrativo estiver funcional.
- PIX e cartão estiverem representados com segurança.
- Os estados de pagamento estiverem consistentes.
- A renovação estiver demonstrável.
- A alteração de plano estiver demonstrável.
- A reativação estiver demonstrável.
- O cancelamento estiver demonstrável.
- O histórico financeiro estiver disponível.
- Os comprovantes demonstrativos estiverem disponíveis.
- As preferências de comunicação estiverem implementadas.
- Os ajustes de visualização estiverem operacionais.
- A privacidade estiver preservada.
- A correspondência administrativa estiver documentada.
- A preparação para suporte ADM Master estiver registrada.
- As diretrizes visuais estiverem respeitadas.
- Os testes aplicáveis tiverem sido executados.
- Nenhuma integração real tiver sido realizada.

## 51. DOCUMENTAÇÃO

Atualizar somente os documentos diretamente afetados.

Registrar:

- Telas e rotas.
- Perfil.
- Identificação.
- Minha Jornada 365.
- Progresso.
- Favoritos.
- Downloads.
- Planos.
- Benefícios.
- Assinaturas.
- Checkout.
- Pagamentos demonstrativos.
- Estados financeiros.
- Versionamento.
- Renovação.
- Reativação.
- Cancelamento.
- Privacidade.
- Correspondência administrativa.
- Preparação para integração financeira.
- Preparação para suporte ADM Master.
- Testes.
- Pendências.
- Limitações.

Atualizar:

- STATUS_DO_PROJETO.md.
- CHANGELOG.md.
- MATRIZ_DE_CONTEUDOS.md.
- Índice de componentes reutilizáveis.
- Documentação financeira e de integrações futuras, quando pertinente.

Preservar CLAUDE.md conciso.

Não duplicar documentação.

## 52. RESTRIÇÕES ABSOLUTAS

Não implementar backend.

Não conectar Supabase.

Não conectar Asaas.

Não conectar Mercado Pago.

Não realizar pagamentos reais.

Não gerar PIX pagável.

Não utilizar cartões reais.

Não realizar saques.

Não realizar split real.

Não executar reembolsos reais.

Não enviar e-mails.

Não enviar mensagens pelo WhatsApp.

Não utilizar serviços externos de inteligência artificial.

Não expor registros privados.

Não utilizar estética associada à inteligência artificial.

Não antecipar a implementação completa dos painéis administrativos.

Não estabelecer preços comerciais definitivos.

Não solicitar credenciais reais.

Não realizar deploy ou git push sem autorização.

## 53. RELATÓRIO FINAL

Apresentar relatório objetivo contendo:

1. Status da execução.
2. Telas e rotas implementadas.
3. Funcionalidades concluídas.
4. Perfil e identificação.
5. Minha Jornada 365.
6. Progresso e histórico.
7. Favoritos e downloads.
8. Planos e assinaturas.
9. Checkout demonstrativo.
10. Pagamentos demonstrativos.
11. Renovação e reativação.
12. Cancelamento.
13. Histórico financeiro e comprovantes.
14. Privacidade e acessibilidade.
15. Correspondência administrativa.
16. Preparação para integração financeira.
17. Preparação para suporte ADM Master.
18. Revisão visual.
19. Testes realizados e resultados.
20. Arquivos relevantes modificados.
21. Pendências e limitações.
22. Decisões que exigem aprovação.
23. Orientações para validação local.
24. Confirmação de preparação para o PROMPT 09.

Não reproduzir integralmente o código desenvolvido.

Não repetir requisitos já documentados.

Não inventar resultados.

Encerrar após a apresentação do relatório.

Não avançar automaticamente para a próxima etapa.

FIM DO PROMPT 08/16.
