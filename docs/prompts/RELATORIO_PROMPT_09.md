# Relatório do PROMPT 09 · Dashboard administrativo, CRM e suporte técnico

Data: 07/12/2026. Escopo e requisitos em [PROMPT_09.md](PROMPT_09.md). Este relatório aponta para a documentação oficial em vez de repeti-la.

1. **Status:** concluído na Fase 1 (frontend demonstrativo, dados fictícios, sem integração real). B03 e B07 ficam pendentes (PD-131, PD-130); B01 e B02 foram substituídas pelo login e pela recuperação de senha únicos.
2. **Telas e rotas:** MAPA_DE_TELAS, ambiente 02 (B04 a B12, B36S, B46 a B51 e variações), A82 a A84 e C31. Catálogo vivo em `src/config/rotas.ts`.
3. **Indicadores:** 9 de posição (contas, ativas, vencendo, em atraso, expiradas, canceladas, sem assinatura, acesso recente, pedidos de ajuda abertos) e 6 de movimento (novos cadastros, novos assinantes, renovações, reativações, cancelamentos, pedidos resolvidos), mais tempo médio de resolução e encaminhados à FloxHub.
4. **Regras de cálculo:** RN-06.7 a RN-06.12 e texto "Como cada número é calculado" no próprio Dashboard (`utils/indicadores.ts`).
5. **Detalhamento:** cada indicador e cada barra levam à lista com os mesmos critérios na URL e o período; mesmo cálculo (`filtrarRegistros`, DT-069). Sem permissão para o destino, o número aparece sem link. Testado: total do cartão igual ao total da lista.
6. **Gráficos:** 9 no Dashboard e 1 na Central de suporte, barras em HTML com valor escrito, link por valor e "Ver em tabela" (DT-068).
7. **CRM:** etiquetas manuais e calculadas com contagens, busca tolerante, filtros combináveis, ordenação, seleção, salvar como segmento, exportação registrada.
8. **Fichas:** seções identificação, assinatura, financeiro, engajamento, relacionamento e suporte, cada uma conforme permissão; sem diário e sem dado emocional (testado na base).
9. **Planos:** versões agora ou futuras, histórico, duplicar, ativar, desativar, arquivar, matriz de conteúdos por plano; preço em centavos; permissões separadas para preço (`aprovar`) e benefícios (`gerenciar`). Preços seguem ilustrativos (PD-135).
10. **Assinaturas:** lista com versão contratada e situação; desativar ou arquivar plano não cancela assinaturas.
11. **Acessos:** direito calculado pelas regras do app; liberação, extensão, suspensão e restauração com justificativa, sem pagamento ou receita (RN-14.6, PD-137).
12. **Vencimentos e renovações:** janelas de vencimento com última comunicação; renovações previstas, pendentes, não concluídas, realizadas e reativações; taxa com numerador e denominador (RN-06.10).
13. **Segmentação e relacionamento:** segmentos dinâmicos e estáticos, observações versionadas com visibilidade "só FloxHub". Envio de mensagens fica para o PROMPT 11.
14. **Suporte:** central com contagens clicáveis, solicitações, histórico, pedido com 8 situações, nota interna, encaminhamento e responsável; no app, pedir ajuda e acompanhar.
15. **Diagnóstico demonstrativo:** informações técnicas informadas pelo aparelho (com consentimento) e verificadas pela base; ocorrências técnicas por código, só para o ADM Master.
16. **Relatórios e exportações:** 11 relatórios operacionais; CSV com escolha de colunas, aviso de dados de contato e registro sem conteúdo (DT-071, RN-14.10). Excel e PDF em PD-132.
17. **Correspondência app e administração:** pedidos de ajuda do app chegam às solicitações (testado); matriz de planos altera o que o conteúdo libera (testado); ações de acesso mudam o acesso calculado.
18. **Visão global do ADM Master:** prévia somente leitura do que uma pessoa vê e das permissões efetivas de um administrador, registradas. Sessão de suporte com as telas reais no PROMPT 14 (PERMISSOES 6).
19. **Permissões e privacidade:** PERMISSOES seção 3 (novos módulos e regras do PROMPT 09); verificação nos serviços (DT-070); Coordenação 365 de demonstração mostra os bloqueios.
20. **Revisão visual:** capturas em 320, 390, 768, 1024 e 1440 px; problemas de rolagem horizontal encontrados e corrigidos (TESTES, PROMPT 09).
21. **Testes:** 457 automatizados e 675 verificações visuais no Chrome, todos aprovados; `npm audit` sem vulnerabilidades. Detalhes em TESTES seção 4.
22. **Arquivos relevantes:** `src/pages/admin/*` (Painel, Assinantes, FichaAssinante, Relacionamento, Planos, Assinaturas, Acessos, Engajamento, Suporte, Relatorios, BuscaPainel), `src/pages/master/SuporteMaster.tsx`, `src/pages/assinante/PedidosAjuda.tsx`, `src/features/administracao/*`, `src/services/{gestao,gestaoPlanos,suporte,relatorios,buscaAdmin,visualizarComo}.ts`, `src/utils/{crm,indicadores,periodos,csv,suporte,planos,acesso,engajamento}.ts`, `src/adapters/mock/{administracao,catalogo}.ts`, `src/mocks/administracao.ts`, `src/types/administracao.ts`.
23. **Pendências e limitações:** PD-129 a PD-139. Dados administrativos ficam no navegador (PD-133).
24. **Decisões que exigem aprovação:** SLA (PD-134), preços (PD-135), Fortemente e Retiro Quaresmal (PD-136), regras das ações de acesso (PD-137), exportação de contatos (PD-138), cadastro manual (PD-130).
25. **Validação local:** `npm run dev` e os endereços da seção 2 do STATUS. Entrar como Coordenação 365 para ver os bloqueios e como ADM Master para preços, exportação, relatórios e a central de suporte técnico.
26. **Preparação para o PROMPT 10:** catálogo de planos e matriz de conteúdos prontos para a gestão editorial; menu já reserva o grupo "Gestão de conteúdos".
