# PROMPT 13/16 | SPLIT FINANCEIRO, BENEFICIÁRIOS, CARTEIRAS E SAQUES

Texto integral recebido da responsável em 07/12/2026. Registro de execução em [INDICE_EXECUCAO.md](INDICE_EXECUCAO.md).

## 1. OBJETIVO

Implementar a estrutura financeira demonstrativa de distribuição de receitas entre FloxHub e 365 Todo Santo Dia, incluindo beneficiários, regras de split, carteiras, extratos, recebimentos, tarifas e saques.

Consultar seletivamente a documentação financeira, regras de negócio, permissões, STATUS_DO_PROJETO.md e TOKEN_EFFICIENCY.md.

Reutilizar a central financeira desenvolvida no PROMPT 12.

Não executar movimentações financeiras reais.

## 2. REGRA CONTRATUAL OBRIGATÓRIA

A FloxHub possui remuneração estabelecida de R$ 45,00 por mês contratado de cada assinatura.

Fórmula demonstrativa:

Repasse bruto FloxHub = R$ 45,00 multiplicados pela quantidade de meses contratados.

Repasse bruto 365 = valor bruto da contratação menos repasse bruto FloxHub.

Exemplos exclusivamente ilustrativos:

Plano mensal de R$ 120,00:

- FloxHub: R$ 45,00.
- 365: R$ 75,00.

Plano trimestral de R$ 300,00:

- FloxHub: R$ 135,00.
- 365: R$ 165,00.

Plano anual de R$ 1.440,00:

- FloxHub: R$ 540,00.
- 365: R$ 900,00.

Os valores comerciais são demonstrativos.

Os valores distribuídos são brutos, antes de tarifas e demais ajustes.

Não converter a remuneração da FloxHub em percentual fixo.

## 3. VERSIONAMENTO DA REGRA FINANCEIRA

Permitir que somente o ADM Master configure:

- Valor por mês contratado.
- Data de início da vigência.
- Versão.
- Situação.
- Observações autorizadas.

Preservar a regra utilizada em cada contratação.

Não aplicar automaticamente novas regras a vendas anteriores.

Não alterar silenciosamente a remuneração de transações já registradas.

Registrar alterações para auditoria.

## 4. VALIDAÇÃO DA VIABILIDADE DA VENDA

Implementar verificações demonstrativas de:

- Valor contratado.
- Duração.
- Descontos.
- Remuneração fixa.
- Tarifas estimadas.
- Valor disponível para distribuição.

Não confirmar divisão incompatível com os recursos efetivamente disponíveis.

Quando o valor da contratação for insuficiente para cobrir a remuneração estabelecida ou quando as tarifas tornarem a operação incompatível com o gateway, sinalizar a necessidade de tratamento comercial.

Não reduzir automaticamente a remuneração da FloxHub sem autorização.

Não assumir que o gateway aceitará qualquer combinação de split.

## 5. BENEFICIÁRIOS

Implementar cadastro demonstrativo dos beneficiários iniciais:

1. FloxHub.
2. 365 Todo Santo Dia.

Preparar:

- Identificador.
- Razão social.
- Nome fantasia.
- CNPJ.
- Responsável legal.
- Informações de contato.
- Conta no gateway.
- Identificador de carteira.
- Status cadastral.
- Conta bancária de destino.
- Chave PIX, quando aplicável.
- Administradores financeiros autorizados.
- Histórico.
- Regra financeira associada.

Utilizar exclusivamente dados fictícios.

Não solicitar dados bancários reais.

A configuração de beneficiários será exclusiva do ADM Master.

## 6. CONTAS NO GATEWAY E CONTAS BANCÁRIAS

Diferenciar:

- Conta principal do gateway.
- Subconta ou conta vinculada, quando suportada.
- Carteira financeira.
- Conta beneficiária.
- Conta bancária de destino.

Não tratar todas essas estruturas como equivalentes.

Não definir definitivamente qual empresa será a emissora principal das cobranças antes da validação contratual e técnica.

Preparar a arquitetura para o modelo autorizado pelo gateway escolhido.

## 7. DISTRIBUIÇÃO POR VENDA

Implementar um demonstrativo de distribuição contendo:

- Venda.
- Assinante.
- Plano.
- Duração.
- Valor bruto.
- Regra financeira.
- Repasse bruto FloxHub.
- Repasse bruto 365.
- Tarifas.
- Ajustes.
- Valores líquidos.
- Situação da distribuição.
- Data de referência.

Garantir que os valores distribuídos correspondam aos eventos financeiros registrados.

Não somar valores já distribuídos novamente.

Diferenciar previsão de distribuição e distribuição simulada concluída.

## 8. PAGAMENTO À VISTA

Preparar a distribuição demonstrativa para:

- PIX.
- Cartão à vista.
- Outras modalidades autorizadas futuramente.

Calcular os valores brutos conforme a regra contratual.

Preparar a aplicação de tarifas e ajustes mediante configuração autorizada.

Não registrar dinheiro disponível antes do evento de liquidação correspondente.

## 9. PAGAMENTO PARCELADO

Preparar o tratamento de contratações parceladas.

Diferenciar:

- Valor total contratado.
- Quantidade de parcelas.
- Valor de cada parcela.
- Remuneração total da FloxHub.
- Distribuição por parcela.
- Liquidações.
- Recebimentos futuros.

Preservar a remuneração total contratual, observadas as regras aprovadas de liquidação.

A distribuição proporcional por parcela poderá ser utilizada como cenário demonstrativo.

Não estabelecer como definitiva a forma de distribuição antes da validação das capacidades do gateway.

Tratar diferenças de arredondamento de maneira consistente.

## 10. ASSINATURAS RECORRENTES

Preparar a distribuição para cobranças recorrentes.

Não contabilizar antecipadamente todas as cobranças futuras como receitas recebidas.

Relacionar cada distribuição ao evento financeiro correspondente.

Diferenciar uma assinatura anual parcelada de uma assinatura mensal recorrente.

Preservar as condições comerciais efetivamente contratadas.

## 11. RESPONSABILIDADE PELAS TARIFAS

Preparar modalidades configuráveis de responsabilidade por tarifas, sem estabelecer uma regra definitiva:

- FloxHub.
- 365 Todo Santo Dia.
- Rateio autorizado.
- Regra específica por modalidade.
- Regra específica por tipo de tarifa.

Registrar separadamente:

- Repasse bruto.
- Tarifa atribuída.
- Ajustes.
- Repasse líquido.

Não descontar automaticamente todas as tarifas da FloxHub ou do 365 sem aprovação.

## 12. SIMULADOR DE SPLIT

Implementar uma ferramenta exclusiva para administradores autorizados.

Permitir informar:

- Valor da contratação.
- Duração.
- Forma de pagamento.
- Parcelamento.
- Desconto.
- Tarifa demonstrativa.
- Regra de responsabilidade pela tarifa.

Apresentar:

- Valor bruto.
- Remuneração contratual FloxHub.
- Valor bruto 365.
- Tarifas atribuídas.
- Valores líquidos.
- Distribuição por parcela, quando aplicável.
- Incompatibilidades.
- Projeção de recebimento.

A simulação não deverá gerar vendas, cobranças ou movimentações financeiras.

## 13. DASHBOARD FINANCEIRO FLOXHUB

Preparar visão consolidada contendo:

- Total de vendas da plataforma.
- Valor bruto comercializado.
- Remuneração contratada FloxHub.
- Valores confirmados.
- Recebimentos futuros.
- Saldo disponível demonstrativo.
- Tarifas próprias.
- Ajustes.
- Valores transferidos.
- Saques.
- Divergências de distribuição.

Todos os indicadores deverão possuir detalhamento.

A visão consolidada deverá respeitar as regras de acesso e privacidade documentadas.

## 14. DASHBOARD FINANCEIRO 365

Preparar visão para os administradores financeiros autorizados do 365 Todo Santo Dia.

Apresentar:

- Todas as vendas.
- Valores brutos.
- Distribuição financeira por venda.
- Remuneração FloxHub correspondente.
- Receita bruta atribuída ao 365.
- Tarifas pertinentes.
- Receita líquida própria.
- Recebimentos futuros próprios.
- Saldo próprio disponível.
- Extrato próprio.
- Saques próprios.

Garantir transparência da divisão financeira sem expor dados bancários particulares ou movimentações privadas da FloxHub.

## 15. CARTEIRAS INDEPENDENTES

Implementar visualizações demonstrativas independentes:

- Carteira FloxHub.
- Carteira 365 Todo Santo Dia.

Diferenciar:

- Saldo disponível.
- Valores pendentes.
- Valores a receber.
- Valores bloqueados.
- Valores em processamento.
- Valores transferidos.
- Ajustes.
- Tarifas.

Calcular os saldos a partir dos registros correspondentes.

Não permitir alteração arbitrária de saldo.

Não implementar custódia própria de recursos.

Na segunda fase, os valores efetivos deverão ser obtidos e conciliados com o provedor financeiro autorizado.

## 16. EXTRATOS

Implementar extrato por beneficiário.

Apresentar:

- Data.
- Tipo de movimentação.
- Identificador.
- Venda relacionada.
- Valor de entrada.
- Valor de saída.
- Tarifa.
- Ajuste.
- Status.
- Saldo correspondente, quando calculável.

Permitir busca, filtros, detalhamento e exportação autorizada.

Preservar a separação entre os beneficiários.

## 17. RECEBIMENTOS FUTUROS

Implementar previsão de recebimentos por beneficiário.

Diferenciar:

- Valor previsto.
- Valor confirmado.
- Parcela a liquidar.
- Valor disponível.
- Data estimada de liquidação.
- Tarifa estimada.
- Ajustes.

Não apresentar estimativas como garantias de recebimento.

Não inventar prazos oficiais do gateway.

## 18. SAQUES E TRANSFERÊNCIAS

Implementar fluxo exclusivamente demonstrativo para:

- Selecionar carteira própria.
- Consultar saldo disponível.
- Informar valor.
- Consultar conta de destino autorizada.
- Revisar informações.
- Confirmar solicitação simulada.
- Consultar status.
- Consultar histórico.

Validar disponibilidade de saldo.

Impedir operações superiores ao saldo autorizado.

Impedir solicitações sobre recursos de outro beneficiário.

Não executar transferências reais.

## 19. SEGURANÇA DOS SAQUES

Preparar requisitos futuros para:

- Confirmação reforçada de identidade.
- Permissão específica.
- Validação da conta de destino.
- Prevenção de duplicidade.
- Registro de auditoria.
- Limites configuráveis.
- Aprovação adicional, quando necessária.

Não presumir que a implementação simulada constitui segurança financeira efetiva.

A autorização real deverá ser validada no backend e no gateway.

Não armazenar credenciais privadas no frontend.

## 20. ANTECIPAÇÃO

Preparar visão demonstrativa opcional de antecipação de recebíveis.

Prever:

- Valores elegíveis.
- Tarifa estimada.
- Valor líquido estimado.
- Beneficiário.
- Situação.
- Histórico.

Não assumir disponibilidade dessa funcionalidade no gateway.

Não habilitar antecipação automática.

Não atribuir seus custos a uma empresa sem aprovação.

Não realizar operações reais.

## 21. REEMBOLSOS, ESTORNOS E AJUSTES

Relacionar ajustes à transação original.

Preparar:

- Valor reembolsado.
- Beneficiários afetados.
- Distribuição original.
- Ajuste correspondente.
- Tarifa não recuperada, quando aplicável.
- Saldo impactado.
- Situação de conciliação.

Não estabelecer unilateralmente como prejuízos ou reembolsos serão divididos.

Não alterar silenciosamente a transação histórica.

Representar ajustes em registros próprios.

## 22. CONCILIAÇÃO DO SPLIT

Implementar comparação demonstrativa entre:

- Valor bruto da venda.
- Valor confirmado.
- Tarifas.
- Distribuição prevista.
- Distribuição registrada.
- Valores líquidos.
- Liquidações.
- Extratos.
- Saques.

Identificar divergências.

Permitir investigar a origem de cada valor.

Não ocultar diferenças por meio de ajustes artificiais.

## 23. CONFIGURAÇÃO DO GATEWAY

Preparar área exclusiva do ADM Master para configuração futura de:

- Provedor.
- Ambiente.
- Conta principal.
- Beneficiários.
- Identificadores de carteira.
- Status de integração.
- Modalidades de pagamento.
- Split.
- Tarifas.
- Webhooks.
- Liquidação.
- Transferências.
- Conciliação.

Provedores planejados:

- Asaas.
- Mercado Pago.

Referência oficial Asaas:

https://docs.asaas.com/docs/visao-geral

Não conectar serviços.

Não solicitar credenciais.

Não executar chamadas de teste ou produção.

Documentar capacidades que deverão ser verificadas antes da integração efetiva, principalmente split de valor fixo, recorrência, parcelamento, subcontas, liquidação, reembolsos e responsabilidade pelas tarifas.

## 24. PERMISSÕES E TRANSPARÊNCIA

Somente o ADM Master poderá:

- Configurar beneficiários.
- Configurar regras de split.
- Configurar o gateway.
- Definir permissões financeiras.
- Consultar auditoria completa.

Administradores financeiros autorizados poderão consultar as vendas e movimentações pertinentes, conforme o escopo concedido.

Nenhum administrador poderá movimentar recursos de outra empresa.

Não permitir acesso a credenciais privadas.

Não disponibilizar o split financeiro ao assinante.

## 25. RELATÓRIOS

Implementar relatórios de:

- Distribuição por venda.
- Remuneração FloxHub.
- Receita atribuída ao 365.
- Tarifas.
- Recebimentos futuros.
- Extratos.
- Saques.
- Ajustes.
- Divergências.
- Conciliação.

Permitir detalhamento e exportações autorizadas.

Preservar os escopos financeiros individuais.

## 26. TESTES OBRIGATÓRIOS

Validar:

- Cálculo mensal.
- Cálculo trimestral.
- Cálculo anual.
- Outras durações configuradas.
- Pagamentos parcelados.
- Recorrência.
- Descontos.
- Insuficiência de valor.
- Arredondamento.
- Versionamento.
- Distribuição sem duplicidade.
- Tarifas.
- Carteiras.
- Extratos.
- Recebimentos.
- Saques demonstrativos.
- Bloqueio de saque entre beneficiários.
- Reembolsos.
- Estornos.
- Conciliação.
- Permissões.
- Exportações.
- Indicadores clicáveis.
- Tipagem.
- Build.
- Análise estática.
- Regressão financeira.

## 27. DOCUMENTAÇÃO E CONTINUIDADE

Atualizar documentação financeira, regras de negócio, permissões, STATUS_DO_PROJETO.md e CHANGELOG.md.

Registrar todas as decisões comerciais e financeiras ainda pendentes.

Aplicar as diretrizes permanentes de identidade visual, UX Writing, acessibilidade e economia de tokens.

Não executar movimentações reais.

Apresentar relatório conciso e registrar checkpoint.

Após cumprimento dos critérios técnicos, avançar automaticamente para o PROMPT 14.

FIM DO PROMPT 13/16.
