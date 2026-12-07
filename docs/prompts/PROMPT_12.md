# PROMPT 12/16 | CENTRAL FINANCEIRA, VENDAS E TRANSAÇÕES

Texto integral recebido da responsável em 07/12/2026. Registro de execução em [INDICE_EXECUCAO.md](INDICE_EXECUCAO.md).

## 1. OBJETIVO

Implementar a central financeira demonstrativa do 365 Todo Santo Dia, incluindo vendas, transações, assinaturas, pagamentos, relatórios, reembolsos, estornos e conciliação.

Consultar seletivamente as documentações pertinentes.

Reutilizar os serviços de checkout, planos, assinaturas, CRM, permissões e dados financeiros existentes.

Aplicar todas as diretrizes permanentes.

Não conectar gateway financeiro ou executar movimentações reais.

## 2. DASHBOARD FINANCEIRO

Implementar indicadores de:

- Total de vendas.
- Valor contratado.
- Receita bruta confirmada.
- Pagamentos pendentes.
- Pagamentos confirmados.
- Pagamentos recusados.
- Pagamentos expirados.
- Renovações.
- Reativações.
- Cancelamentos.
- Reembolsos.
- Estornos.
- Valores a receber.
- Valores liquidados.
- Tarifas registradas.
- Receita líquida, quando calculável.
- Projeções de recebimento.

Todos os indicadores deverão possuir definição, período, regra de cálculo e detalhamento.

Não confundir receita prevista com receita recebida.

Não utilizar valores fictícios desconectados dos registros.

## 3. FILTROS E PERÍODOS

Permitir consultas por:

- Data da contratação.
- Data do pagamento.
- Data de vencimento.
- Data de liquidação.
- Período personalizado.
- Plano.
- Assinante.
- Forma de pagamento.
- Status.
- Tipo de operação.

Diferenciar data de venda, confirmação e liquidação.

Exibir claramente o critério temporal aplicado.

## 4. GRÁFICOS FINANCEIROS

Implementar gráficos de:

- Evolução das vendas.
- Receita por período.
- Distribuição por plano.
- Distribuição por forma de pagamento.
- Renovações.
- Cancelamentos.
- Pagamentos pendentes.
- Recebimentos futuros.
- Reembolsos e estornos.

Todos os gráficos deverão permitir consultar os registros correspondentes.

Utilizar gráficos profissionais, sem efeitos tridimensionais, brilhos ou degradês decorativos.

## 5. TODAS AS VENDAS

Implementar uma listagem centralizada de vendas.

Apresentar:

- Identificador da venda.
- Assinante.
- Número exclusivo do assinante.
- Plano.
- Versão contratada.
- Duração.
- Data da contratação.
- Valor bruto.
- Desconto, quando aplicável.
- Valor final.
- Forma de pagamento.
- Parcelamento.
- Status.
- Vigência.
- Origem da contratação.

Permitir busca, filtros, ordenação, paginação, detalhamento e exportação autorizada.

Utilizar os mesmos registros do checkout.

## 6. FICHA FINANCEIRA DA VENDA

Implementar detalhamento contendo:

- Informações da contratação.
- Assinante.
- Plano.
- Benefícios contratados.
- Versão comercial.
- Valor contratado.
- Histórico de cobranças.
- Pagamentos.
- Parcelas.
- Confirmações.
- Liquidações.
- Tarifas.
- Reembolsos.
- Estornos.
- Distribuição financeira, conforme dados disponíveis.
- Eventos administrativos relacionados.

Preparar integração com o detalhamento de split do PROMPT 13.

Não recalcular condições históricas utilizando preços comerciais atuais.

## 7. CENTRAL DE TRANSAÇÕES

Implementar uma listagem única de transações financeiras.

Diferenciar:

- Contratação.
- Cobrança.
- Pagamento.
- Parcela.
- Liquidação.
- Tarifa.
- Reembolso.
- Estorno.
- Chargeback.
- Ajuste financeiro.
- Transferência.

Não representar todos esses eventos como o mesmo tipo de registro.

Preparar identificadores internos e identificadores externos futuros.

## 8. ESTADOS FINANCEIROS

Prever estados como:

- Criado.
- Pendente.
- Em processamento.
- Confirmado.
- Liquidado.
- Recusado.
- Expirado.
- Cancelado.
- Reembolsado parcialmente.
- Reembolsado integralmente.
- Estornado.
- Em contestação.
- Contestado.

Diferenciar status do pagamento, status da assinatura e status da liquidação.

Não permitir transições incompatíveis sem registro e justificativa.

## 9. PAGAMENTOS PIX

Implementar acompanhamento demonstrativo de:

- Cobranças criadas.
- Cobranças pendentes.
- Cobranças confirmadas.
- Cobranças expiradas.
- Cobranças canceladas.
- Reembolsos relacionados.

Permitir consulta do histórico.

Não gerar QR Codes pagáveis ou chaves PIX reais.

Não permitir confirmação manual de uma receita real inexistente.

## 10. PAGAMENTOS COM CARTÃO

Preparar acompanhamento de:

- Pagamento à vista.
- Pagamento parcelado.
- Cobrança recorrente.
- Aprovação.
- Recusa.
- Liquidação.
- Recebimentos futuros.
- Estornos.
- Contestações.

Não armazenar números completos de cartões, códigos de segurança ou credenciais.

Diferenciar parcelamento de uma venda e recorrência mensal.

Preparar registros individuais de parcelas quando aplicável.

## 11. RECORRÊNCIA

Implementar visão administrativa das assinaturas recorrentes.

Apresentar:

- Assinante.
- Plano.
- Periodicidade.
- Valor.
- Próxima cobrança prevista.
- Última cobrança.
- Status da recorrência.
- Situação da assinatura.
- Histórico.

Não considerar todas as cobranças futuras como receita garantida.

Preparar tratamento de falhas e cancelamento de recorrência.

## 12. CONTAS A RECEBER

Implementar previsão demonstrativa de recebimentos.

Diferenciar:

- Valor contratado.
- Valor cobrado.
- Valor confirmado.
- Valor ainda não liquidado.
- Valor disponível.
- Valor previsto.
- Valor sujeito a contestação.

Permitir organização por data estimada de liquidação.

Não inventar prazos oficiais de gateways.

Utilizar parâmetros demonstrativos documentados.

## 13. CONCILIAÇÃO FINANCEIRA

Preparar uma central de conciliação.

Permitir comparar demonstrativamente:

- Registro interno da venda.
- Cobrança.
- Confirmação do pagamento.
- Liquidação.
- Tarifa.
- Valor líquido.
- Distribuição financeira.
- Registro externo simulado.

Prever estados:

- Conciliado.
- Pendente de conciliação.
- Divergência identificada.
- Registro ausente.
- Em análise.

Apresentar diferenças e motivos.

Não alterar valores automaticamente para ocultar divergências.

## 14. REEMBOLSOS

Implementar fluxo administrativo demonstrativo.

Prever:

- Solicitação.
- Transação original.
- Assinante.
- Valor original.
- Valor solicitado.
- Valor elegível.
- Motivo.
- Status.
- Responsável.
- Histórico.

Preparar reembolso integral e parcial quando permitido pelas regras futuras.

Não estabelecer automaticamente quem suportará financeiramente o reembolso.

Não realizar devoluções reais.

Ajustes sobre o split serão tratados no PROMPT 13 e validados na segunda fase.

## 15. ESTORNOS E CHARGEBACKS

Implementar acompanhamento demonstrativo de:

- Transação contestada.
- Data da ocorrência.
- Valor.
- Motivo reportado.
- Situação.
- Documentos autorizados.
- Resultado.
- Ajuste financeiro.

Não inventar decisões do provedor financeiro.

Não confundir estorno, reembolso e chargeback.

Preservar a transação original e registrar os ajustes separadamente.

## 16. TARIFAS FINANCEIRAS

Preparar estrutura de registro de:

- Tarifa de processamento.
- Tarifa PIX.
- Tarifa de cartão.
- Tarifa de parcelamento.
- Tarifa de antecipação.
- Tarifa de transferência.
- Outros encargos autorizados.

Diferenciar tarifa estimada de tarifa efetivamente registrada.

Não estabelecer tarifas oficiais do Asaas ou Mercado Pago sem validação atualizada.

Utilizar valores demonstrativos claramente identificados.

A responsabilidade pelas tarifas continuará configurável e pendente de aprovação.

## 17. DESCONTOS E CUPONS

Preparar estrutura opcional de descontos e cupons.

Prever:

- Código.
- Tipo.
- Valor ou percentual.
- Vigência.
- Planos elegíveis.
- Limites.
- Status.
- Histórico de utilização.

Não permitir que descontos resultem automaticamente em uma divisão financeira inválida.

Quando a receita da contratação for insuficiente para cobrir a regra financeira aprovada, sinalizar incompatibilidade e impedir a confirmação demonstrativa até tratamento autorizado.

Não criar descontos comerciais definitivos.

## 18. RELATÓRIOS FINANCEIROS

Implementar relatórios de:

- Vendas por período.
- Vendas por plano.
- Receita bruta.
- Pagamentos.
- Contas a receber.
- Liquidações.
- Renovações.
- Cancelamentos.
- Reembolsos.
- Estornos.
- Tarifas.
- Conciliação.

Permitir filtros e detalhamento.

Preparar exportação CSV, Excel e PDF conforme recursos apropriados e permissões.

Os arquivos deverão corresponder aos dados filtrados.

Não apresentar relatório gerencial como documento contábil ou fiscal oficial.

## 19. PRECISÃO DOS CÁLCULOS

Utilizar centavos inteiros ou representação decimal apropriada.

Centralizar cálculos financeiros.

Não utilizar arredondamentos inconsistentes.

Preservar valores históricos.

Validar:

- Valor bruto.
- Desconto.
- Valor contratado.
- Valor pago.
- Tarifa.
- Valor líquido.
- Valor reembolsado.
- Saldo a receber.

Não permitir valores negativos em campos que não admitam essa condição.

Representar ajustes e débitos mediante eventos financeiros apropriados.

## 20. INTEGRAÇÃO COM O CRM E ASSINATURAS

Garantir correspondência entre:

- Checkout.
- Venda.
- Cobrança.
- Pagamento.
- Assinatura.
- Benefícios.
- Ficha do assinante.
- Histórico financeiro.

Um pagamento confirmado na simulação deverá atualizar os registros correspondentes de acordo com as regras documentadas.

Não criar uma segunda base financeira independente.

Não registrar pagamento duplicado por atualização de página ou múltiplos toques.

## 21. PERMISSÕES FINANCEIRAS

Preparar permissões granulares para:

- Consultar dashboard.
- Consultar vendas.
- Consultar transações.
- Consultar recebimentos.
- Consultar tarifas autorizadas.
- Consultar reembolsos.
- Solicitar reembolso demonstrativo.
- Consultar conciliação.
- Exportar relatórios.

A FloxHub continuará responsável pela concessão de permissões.

A equipe 365 deverá possuir transparência sobre todas as vendas conforme as regras aprovadas.

Não disponibilizar credenciais, dados bancários particulares ou informações financeiras protegidas de outra empresa.

## 22. GATEWAY FINANCEIRO

Preservar a arquitetura de adaptadores.

Referência oficial Asaas:

https://docs.asaas.com/docs/visao-geral

Preparar contratos para:

- Cobranças.
- Pagamentos.
- Recorrência.
- Parcelamento.
- Liquidação.
- Webhooks.
- Tarifas.
- Reembolsos.
- Conciliação.

Não conectar Asaas ou Mercado Pago.

Não solicitar credenciais.

Não executar chamadas externas.

A escolha definitiva do provedor e a validação de suas capacidades ocorrerão na segunda fase.

## 23. DIAGNÓSTICO E AUDITORIA

Preparar registros demonstrativos de:

- Alterações financeiras.
- Divergências.
- Eventos de pagamento.
- Falhas.
- Solicitações.
- Exportações.
- Ações administrativas.

Não permitir edição silenciosa do histórico.

Não armazenar dados completos de cartão ou credenciais.

A auditoria completa será desenvolvida no PROMPT 14.

## 24. TESTES E ACEITAÇÃO

Validar:

- Correspondência dos indicadores.
- Detalhamento.
- Filtros.
- Vendas.
- Transações.
- PIX demonstrativo.
- Cartão demonstrativo.
- Recorrência.
- Parcelamento.
- Liquidação.
- Previsão.
- Conciliação.
- Reembolsos.
- Estornos.
- Tarifas.
- Precisão monetária.
- Prevenção de duplicidade.
- Versionamento.
- Permissões.
- Exportações.
- Correspondência com o aplicativo.
- Responsividade.
- Acessibilidade.
- Tipagem.
- Build.
- Análise estática.
- Regressão.

Corrigir falhas impeditivas.

Não declarar operações reais realizadas.

## 25. DOCUMENTAÇÃO E CONTINUIDADE

Atualizar STATUS_DO_PROJETO.md, CHANGELOG.md, documentação financeira, regras de negócio e permissões diretamente afetadas.

Registrar parâmetros demonstrativos, decisões pendentes e limitações.

Aplicar todas as diretrizes permanentes de design e economia de tokens.

Apresentar relatório conciso e registrar checkpoint.

Após cumprimento dos critérios técnicos, avançar automaticamente para o PROMPT 13.

FIM DO PROMPT 12/16.
