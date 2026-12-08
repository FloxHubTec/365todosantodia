# Relatório do PROMPT 13 · Split, beneficiários, carteiras e saques

Data: 08/12/2026. Escopo em [PROMPT_13.md](PROMPT_13.md). Este relatório aponta para a documentação oficial em vez de repeti-la.

1. **Status:** concluído na Fase 1 (frontend demonstrativo, dados fictícios). Nada é dividido, transferido ou sacado de verdade; Asaas e Mercado Pago não foram conectados e nenhuma credencial foi pedida ou guardada.
2. **Telas e rotas:** B40 a B45 com as variações B40V, B40S, B40C e B44D; no ADM Master, C12, C14 a C17 e C20, além do painel FloxHub em C18; 10 relatórios do split em B46 (MAPA_DE_TELAS, 217 telas). Catálogo vivo em `src/config/rotas.ts`.
3. **Regra contratual (seção 2):** remuneração da FloxHub = valor por mês da versão × meses contratados, nunca percentual; o 365 fica com o restante (RN-18.1). Testado para 1, 3, 6 e 12 meses.
4. **Versionamento (seção 3):** versões com vigência encadeada, tarifas e motivo; só o ADM Master cria; nunca retroativa; a venda guarda a versão do dia e não é recalculada (RN-18.2, DT-096). Testado com uma venda nova depois da mudança.
5. **Viabilidade (seção 4):** venda que não cobre a remuneração fica incompatível e bloqueada; tarifas que consomem a margem geram alerta; a remuneração nunca é reduzida (RN-18.3).
6. **Beneficiários e contas (seções 5 e 6):** FloxHub e 365 com dados fictícios; edição cadastral só pelo ADM Master com motivo; estruturas de conta descritas como "a definir" (PD-162).
7. **Distribuição (seções 7 a 10):** por venda e por parcela, proporcional, com a diferença de arredondamento na última; tentativas e renovações sem duplicidade (RN-18.5, RN-18.8).
8. **Tarifas (seção 11):** cinco modalidades; a semente usa "a definir" e reserva a tarifa nas duas carteiras até a decisão (RN-18.6, DT-099, PD-160).
9. **Simulador (seção 12):** valor, duração, forma, parcelas, desconto, tarifa e responsabilidade; não grava nada (RN-18.14, testado).
10. **Painéis (seções 13 e 14):** FloxHub em C18 e 365 em B40, cada indicador igual à lista ou ao extrato que abre (testado); indicadores de carteira só para quem abre a carteira.
11. **Carteiras, extratos e recebimentos (seções 15 a 17):** saldo calculado só dos lançamentos, com saldo acumulado; exportação com colunas escolhidas e registrada; antecipação só calculada (RN-18.9, RN-18.12, RN-18.16).
12. **Saques e segurança (seções 18 e 19):** só da carteira própria, conta validada, saldo e limites; revisão com ciência; mesma chave devolve o mesmo pedido; ninguém saca da outra empresa, nem o ADM Master (RN-18.10, RN-18.11, testado).
13. **Reembolsos, estornos e ajustes (seção 21):** reservam a venda inteira até a divisão ser decidida; estorno antes da liquidação cancela a distribuição; ajuste é informativo (RN-18.7, PD-161).
14. **Conciliação (seção 22):** venda a venda e por carteira; versão de regra ausente vira divergência (RN-18.13).
15. **Gateway (seção 23):** C12 registra só a verificação das 11 capacidades e lista o que a Fase 2 configura; nenhum campo de credencial (DT-100, PD-164).
16. **Permissões (seção 24):** módulos `distribuicao_financeira` e `carteira`; regras em PERMISSOES (regras do PROMPT 13); Coordenação só consulta a distribuição (testado).
17. **Relatórios (seção 25):** 10 relatórios gerenciais com escopo por carteira visível (testado).
18. **Revisão visual:** 17 telas novas em 5 larguras e texto extra grande em 320 px em 8 telas.
19. **Testes:** ver TESTES seção 4 (PROMPT 13): 814 automatizados e 1.082 verificações visuais, todos aprovados. Encontrados e corrigidos: reserva de venda retida contada a mais (R$ 1,00 por venda na semente) e versão de regra não encontrada mostrada com o nome errado.
20. **Arquivos relevantes:** `src/utils/split.ts`, `src/services/split.ts`, `src/pages/admin/financeiro/{Split,Carteira}.tsx`, `src/pages/master/FinanceiroMaster.tsx`, `src/features/financeiro/split.tsx`, `src/adapters/mock/split.ts`, `src/mocks/split.ts`, `src/config/split.ts`, `src/types/split.ts`.
21. **Pendências e decisões que exigem aprovação:** PD-160 (quem arca com tarifas), PD-161 (divisão de reembolsos e estornos), PD-162 (empresa emissora e contas), PD-163 (limites e segurança dos saques reais), PD-164 (capacidades do provedor), PD-165 (antecipação), PD-166 (distribuição por parcela definitiva). Pacote principal maior (PD-151, otimização na autorização complementar).
22. **Validação local:** `npm run dev`; entrar como ADM Master. Endereços na seção 2 do STATUS. Para ver os bloqueios, entrar como Coordenação 365 (Carla).
23. **Preparação para o PROMPT 14:** o módulo `split` e a Central de Logs seguem exclusivos do ADM Master; saques, regras, beneficiários e verificações do provedor já geram registro de operação para a futura auditoria.
