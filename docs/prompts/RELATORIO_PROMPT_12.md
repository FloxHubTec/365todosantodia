# Relatório do PROMPT 12 · Central financeira, vendas e transações

Data: 08/12/2026. Escopo em [PROMPT_12.md](PROMPT_12.md). Este relatório aponta para a documentação oficial em vez de repeti-la.

1. **Status:** concluído na Fase 1 (frontend demonstrativo, dados fictícios). Nenhum gateway, cobrança, devolução ou transferência real; Asaas e Mercado Pago não foram conectados e nenhuma credencial foi pedida.
2. **Telas e rotas:** B37 a B39 com as variações B39T, B39P, B39C, B39R, B39A, B39E, B39O, B39K, B39F e B39U; C18, C19 e C21 no ADM Master; 12 relatórios financeiros em B46 (MAPA_DE_TELAS, 213 telas). No app, a decisão do reembolso em Meus pagamentos. Catálogo vivo em `src/config/rotas.ts`.
3. **Dashboard e filtros (seções 2 e 3):** 18 indicadores com definição, critério de data e período; cada um abre a lista filtrada pela mesma função que o calcula (RN-17.12, testado). Período padrão "Este ano"; critérios de contratação, pagamento, vencimento e liquidação.
4. **Gráficos (seção 4):** 9 gráficos em reais ou quantidades, com alternativa em tabela e valores que abrem os registros.
5. **Vendas e ficha (seções 5 e 6):** venda única por contratação, mesmo com tentativas recusadas ou expiradas (RN-17.1, DT-089); pessoa sempre da base do CRM (DT-088); situação da venda, do pagamento e da assinatura separadas; ações com justificativa; impressão.
6. **Transações e estados (seções 7 e 8):** identificador único por transação e tipo próprio; transições permitidas e recusadas (RN-17.2, RN-17.3).
7. **PIX, cartão, recorrência e contas a receber (seções 9 a 12):** cobranças por forma com cancelamento da aberta; parcelas, liquidação e tarifa estimada pelos parâmetros guardados (DT-090); previsão de recorrência separada da receita; contratado, cobrado, confirmado, a liquidar, liquidado e em disputa.
8. **Conciliação (seção 13):** provedor simulado com três diferenças de semente (DT-091); em análise e ajuste registrado sem editar o original (DT-092).
9. **Reembolsos, estornos e contestações (seções 14 e 15):** pedido no app ou pela equipe, decisão integral, parcial ou recusa com justificativa; o app mostra a situação sem a justificativa interna; contestação aberta retém a liquidação e bloqueia reembolso do mesmo valor.
10. **Tarifas e cupons (seções 16 e 17):** sete tipos de tarifa, estimada e registrada; cupons com versão, vigência, limites e compatibilidade com a regra financeira; nenhum cupom vale no checkout da Fase 1 (PD-157).
11. **Relatórios (seção 18):** 12 relatórios gerenciais com aviso de que não são documento contábil; CSV e impressão ou PDF registrados (DT-093).
12. **Precisão (seção 19):** centavos inteiros, percentuais em pontos-base, parcelas que somam o total (RN-17.14, testado).
13. **CRM e assinaturas (seção 20):** decisão de reembolso na administração aparece no app (testado); vendas ligadas à mesma pessoa do CRM.
14. **Permissões (seção 21):** conferidas no serviço (PERMISSOES, regras do PROMPT 12); Coordenação sem exportar, sem conciliação e sem consolidado (testado).
15. **Gateway e auditoria (seções 22 e 23):** contrato `FinanceiroRepository` para a Fase 2; histórico financeiro somente inserção; exportações e ações registradas; nenhum dado de cartão guardado.
16. **Revisão visual:** 15 telas novas em 5 larguras e texto extra grande em 320 px. Encontrado e corrigido: gráficos em reais alargavam a Central financeira em 320 px; no celular a barra agora fica abaixo do rótulo e do valor (`GraficoBarras`). A suíte completa foi repetida.
17. **Testes:** ver TESTES seção 4 (PROMPT 12): 704 automatizados e 979 verificações visuais, todos aprovados. O teste do PROMPT 08 que esperava "não é enviado para análise" foi atualizado porque a seção 14 mudou o comportamento (a equipe analisa cada pedido).
18. **Arquivos relevantes:** `src/utils/financeiro.ts`, `src/services/financeiro.ts`, `src/pages/admin/financeiro/*`, `src/features/financeiro/*`, `src/adapters/mock/{financeiro,historicoFinanceiro}.ts`, `src/mocks/financeiro.ts`, `src/config/financeiro.ts`, `src/types/financeiro.ts`.
19. **Pendências e limitações:** PD-153 a PD-159. Pacote principal maior (PD-151, otimização na autorização complementar).
20. **Decisões que exigem aprovação:** tarifas e prazos reais (PD-153), quem arca com tarifas e perdas (PD-154), aprovação de reembolsos e efeito no acesso (PD-155), política de cupons (PD-157).
21. **Validação local:** `npm run dev`; entrar como ADM Master para todas as ações e como Coordenação 365 (Carla) para ver os bloqueios. Endereços na seção 2 do STATUS.
22. **Preparação para o PROMPT 13:** a distribuição prevista já usa a versão da regra guardada em cada venda; parcelas, liquidação e tarifas por parcela estão prontas para o split por beneficiária.
