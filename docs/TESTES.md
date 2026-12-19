# Testes e homologação

Nenhum teste foi executado até o momento (não há código).

## 1. Estratégia

| Nível | Ferramenta (instalada no PROMPT 03) | Alvo |
|---|---|---|
| Tipagem e lint | `tsc --noEmit`, ESLint | Todo o código, a cada prompt |
| Unitário | Vitest | `services/` (split, distribuição, número do assinante, datas, centavos, permissões simuladas) |
| Componente | Testing Library | Fluxos críticos e estados (carregando, vazio, erro) |
| Ponta a ponta | Playwright | Jornadas principais dos três ambientes |
| Acessibilidade | axe-core automatizado + verificação manual com leitor de tela | Todas as telas |
| PWA | Lighthouse e testes manuais em Android e iOS | PROMPT 15 |

Política incremental: em cada prompt, testar o módulo alterado e sua regressão direta. Suíte completa nos marcos (PROMPT 08, 14 e 16). Detalhes em [TOKEN_EFFICIENCY.md](TOKEN_EFFICIENCY.md).

## 2. Casos obrigatórios de regra de negócio

| Regra | Casos |
|---|---|
| Split (RN-11) | Mensal 12000 → 4500/7500; trimestral 30000 → 13500/16500; anual 144000 → 54000/90000; regra nova não altera transação antiga; plano abaixo de 45 × meses bloqueado |
| Número do assinante (RN-01) | Formato `365-` + 8 dígitos; unicidade; inalterado após renovação, troca, cancelamento, reativação |
| Distribuição (RN-04) | Não repete conteúdo recebido; data específica tem prioridade; idempotência no mesmo dia; acervo esgotado não repete e gera ocorrência; reativado mantém histórico; plano restringe exclusivos |
| Indicadores (RN-06) | Total do card igual ao total da lista com o mesmo filtro |
| Permissões | Administrador 365 nunca acessa auditoria, governança, split, integrações, mesmo com função personalizada |
| Privacidade (RN-05) | Nenhuma tela administrativa exibe dados de diário ou humor |
| Acesso unificado (PERMISSOES seção 7, RN-02.10) | Os três perfis entram e chegam a Hoje; assinante sem Área administrativa e sem `/admin` e `/master`; administrador abre o painel, volta ao app e não abre `/master`; Master alterna entre os três ambientes; mesma sessão em todas as transições e depois de recarregar; registros pessoais por conta; contas administrativas fora da lista e da contagem de assinantes; acesso institucional libera todos os planos sem gerar assinatura |
| Sessão de suporte (PERMISSOES seção 6), PROMPTS 14 e 16 | Somente leitura; não pede senha do usuário; diário, registros emocionais, senhas, credenciais e dados financeiros protegidos ocultos; início, fim e ações registrados na auditoria; telas reais reutilizadas |
| Correspondência editorial (MAPA_DE_TELAS), PROMPTS 10 e 16 | Cada tela com conteúdo dinâmico tem módulo que cadastra, edita, organiza, programa, publica, despublica e arquiva; a Central de Gestão Editorial aponta ausentes e incompletos |

## 3. Critérios de homologação

- Toda tela do [MAPA_DE_TELAS.md](MAPA_DE_TELAS.md) existe e tem estados de carregamento, vazio, erro e retorno.
- Nenhum botão sem comportamento.
- WCAG 2.2 AA sem violações críticas no axe; navegação por teclado; leitor de tela nos fluxos principais.
- Toque mínimo 48 px no app do assinante.
- Textos revisados conforme UX writing: sem travessões, sem emojis decorativos, sem texto técnico.
- App instalável e com abertura offline após preparação.
- Nenhuma chamada a serviço real, nenhuma credencial, nenhum dado pessoal real.
- Documentação e STATUS atualizados.

## 4. Registro de execuções

| Data | Prompt | Testes executados | Resultado |
|---|---|---|---|
| 05/12/2026 | Servidor local | `tsc -b`, `vite build`, servidor HTTP 200, atualização automática | Aprovado |
| 08/12/2026 | 16 | `tsc` (aplicação e Node); `eslint src tests-visuais tests-pwa`; `vitest run` (46 arquivos, 915 testes, 62,40 s); `vite build` (633,31 kB no pacote principal, 191,43 kB comprimido); Playwright no build de produção (8 testes); Playwright no desenvolvimento (1.211 verificações no Chrome); `npm audit` (0 vulnerabilidades); varreduras de texto, segredos e dados pessoais | Aprovado. Detalhes abaixo e em RELATORIO_FINAL_FASE_1 |
| 08/12/2026 | 15 | `tsc` (aplicação e Node, com `tests-pwa` e `playwright.pwa.config.ts`); `eslint src tests-visuais tests-pwa`; `vitest run` (45 arquivos, 907 testes); `vite build` (736,04 kB no pacote principal, 215,48 kB comprimido, PD-151); Playwright no build de produção (6 testes do aplicativo instalável); Playwright no desenvolvimento (1.210 verificações no Chrome); `npm audit` (0 vulnerabilidades) | Aprovado. Emulação no computador; celulares físicos pendentes (PD-172). Detalhes abaixo |
| 08/12/2026 | 14 | `tsc --noEmit`; `eslint src tests-visuais`; `vitest run` (43 arquivos, 886 testes); `vite build` (732,52 kB no pacote principal, 214,38 kB comprimido, PD-151); Playwright (1.203 verificações no Chrome); `npm audit` (0 vulnerabilidades) | Aprovado. A rodada completa teve 1.200 de 1.203: Usuários rolava na horizontal em 320 e 390 px e a ficha do administrador, com texto extra grande em 320 px. Depois da correção, as 24 verificações dessas telas foram repetidas e passaram. Detalhes abaixo |
| 08/12/2026 | 13 | `tsc --noEmit`; `eslint src tests-visuais`; `vitest run` (40 arquivos, 814 testes); `vite build` (694,05 kB no pacote principal, 204,52 kB comprimido, PD-151); Playwright (1.082 verificações no Chrome); `npm audit` (0 vulnerabilidades) | Aprovado. A rodada visual foi interrompida em 813 de 1.082, sem falhas, quando a sessão anterior terminou; a repetição completa passou inteira. Detalhes abaixo |
| 08/12/2026 | 12 | `tsc --noEmit`; `eslint src tests-visuais`; `vitest run` (37 arquivos, 704 testes); `vite build` (659,88 kB no pacote principal, 196,10 kB comprimido, PD-151); Playwright (979 verificações no Chrome); `npm audit` (0 vulnerabilidades) | Aprovado. A primeira rodada visual teve 1 falha real (gráficos em reais alargando a Central financeira em 320 px com texto extra grande), corrigida em `GraficoBarras`; a suíte completa foi repetida e passou. O teste do PROMPT 08 sobre o aviso de reembolso foi atualizado porque o comportamento mudou (seção 14). Detalhes abaixo |
| 08/12/2026 | 11 | `tsc --noEmit` (app e Node); `eslint src tests-visuais`; `vitest run` (34 arquivos, 634 testes); `vite build` (627,34 kB no pacote principal, 187,65 kB comprimido, PD-151); Playwright (888 verificações no Chrome); `npm audit` (0 vulnerabilidades) | Aprovado. Numa execução anterior da suíte completa, 7 testes de tela excederam o tempo de abertura com a máquina carregada; passaram isolados e na repetição completa (PD-152). Detalhes abaixo |
| 07/12/2026 | 10 | `tsc --noEmit` (app e Node); `eslint src tests-visuais`; `vitest run` (30 arquivos, 548 testes); `vite build` (597,29 kB no pacote principal, 180,02 kB comprimido, PD-129); Playwright (821 verificações no Chrome; 6 telas a 320 px repetidas e aprovadas depois de o servidor de desenvolvimento reiniciar no meio da execução; 56 repetidas depois dos últimos ajustes); `npm audit` (0 vulnerabilidades) | Aprovado. Detalhes abaixo |
| 07/12/2026 | 09 | `tsc --noEmit`; `eslint src tests-visuais`; `vitest run` (28 arquivos, 457 testes); `vite build` (575,51 kB no pacote principal, 174,32 kB comprimido, PD-129); Playwright (675 verificações no Chrome); `npm audit` (0 vulnerabilidades) | Aprovado. Detalhes abaixo |
| 07/12/2026 | 08 | `npm run typecheck`; `npm run lint`; `npm run test` (25 arquivos, 391 testes); `vite build` (523,69 kB no pacote principal, 159,93 kB comprimido, com aviso de pacote acima de 500 kB, PD-129); Playwright (536 verificações no Chrome); `npm audit` (0 vulnerabilidades) | Aprovado. Detalhes abaixo |
| 07/12/2026 | Diretriz de acesso unificado | `tsc`; `eslint src`; `npm run test` (21 arquivos, 318 testes antes dos casos de acessibilidade novos); `src/routes` (31 testes, 16 novos em `acessoUnificado.test.tsx`); axe em 4 telas novas (80 casos no arquivo); `npm run build` (504 kB no pacote principal, 155 kB comprimido, com aviso de pacote acima de 500 kB); Playwright em 6 telas a 320, 390 e 1024 px (18 verificações) | Aprovado |
| 06/12/2026 | 07 | `npm run typecheck`; `npm run lint`; `npm run test` (20 arquivos, 302 testes); `vite build` (502 kB no pacote principal, 154 kB comprimido); Playwright (419 verificações no Chrome, com 4 processos); `npm audit` (0 vulnerabilidades) | Aprovado. Detalhes abaixo |
| 06/12/2026 | Diretriz 12.2 | `npm run typecheck`; `npm run lint`; `npm run test` (17 arquivos, 233 testes); Playwright (321 verificações no Chrome, com contraste recalculado nas capas e no cartão da pausa diária) | Aprovado |
| 06/12/2026 | 06 | `npm run typecheck`; `npm run lint`; `npm run test` (17 arquivos, 233 testes); `vite build` (482 kB no pacote principal, 150 kB comprimido); Playwright (321 verificações no Chrome, com 4 processos); `npm audit` (0 vulnerabilidades) | Aprovado. Detalhes abaixo |
| 06/12/2026 | 05 | `npm run typecheck` (app e Node); `npm run lint`; `npm run test` (15 arquivos, 176 testes); `npm run build` (444 kB no pacote principal, 139 kB comprimido); `npm run test:visual` (215 verificações no Chrome); `npm audit` (0 vulnerabilidades) | Aprovado. Detalhes abaixo |
| 06/12/2026 | 04 | `npm run typecheck`; `npm run lint`; `npm run test` (12 arquivos, 123 testes); `npm run build`; `npm run test:visual` (111 verificações no Chrome); `npm audit` (0 vulnerabilidades); varredura do build de produção sem ferramentas de desenvolvimento | Aprovado. Detalhes abaixo |
| 05/12/2026 | 03 | `npm install`; `npm audit` (0 vulnerabilidades); `npm run typecheck` (app e Node); `npm run lint`; `npm run test` (8 arquivos, 57 testes); `npm run build`; `npm run test:visual` (51 verificações no Chrome); servidor local HTTP 200 | Aprovado. Detalhes abaixo |

### PROMPT 16 · auditoria final

| Área | Como | Arquivo |
|---|---|---|
| Seis rotas que não eram abertas por endereço (A08, A20C, A50T, B10N, B47H, C32); cenário 6 da correspondência administrativa (assinatura contratada no app aparece na ficha); entrada de demonstração só no desenvolvimento | Vitest + Testing Library | `src/routes/prompt16.auditoria.test.tsx` |
| Alvos de toque de pelo menos 48 px em 14 telas do assinante a 390 px | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |
| Ferramentas de desenvolvimento ausentes no build de produção; painéis administrativos abrindo sob demanda no build de produção | Playwright, build de produção | `tests-pwa/pwa.spec.ts` |
| Varreduras: travessão em texto visível, emojis fora do humor, ícones com estética de IA, termos técnicos nas telas do assinante, segredos e dados pessoais nos arquivos e no histórico do Git | Busca no código (TESTES seção 4, linha do PROMPT 16) | RELATORIO_FINAL_FASE_1 |

Correspondência administrativa (seção 13): os cenários 1 a 5 e 7 a 9 já tinham teste de ponta a ponta (`services/prompt10.editorial.test.ts`: áudio, aula na série, e-book, pergunta programada, despublicar; `services/prompt09.gestao.test.ts`: plano e preço; `routes/prompt09.telas.test.tsx`: pedido de ajuda na central; `services/prompt14.governanca.test.ts`: permissão alterada na experiência do administrador). O cenário 6 foi acrescentado. Problemas encontrados e corrigidos: link "Ver todos" do Planner com 26 px de altura; entrada sem senha disponível no código de produção (agora recusada); seis rotas sem teste direto.

### PROMPT 15 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Conflitos de sincronização (edição e exclusão concorrentes, duplicidade, versão desatualizada, registro novo de um lado, espera crescente nas novas tentativas); decisão do download automático (desligado, sem conteúdo, não permitido, já baixado, sem internet, Wi-Fi exigido sem informação, rede móvel, pouco espaço, prévia ou suporte); downloads antigos e ordem por tamanho | Vitest | `src/utils/prompt15.regras.test.ts` |
| Aviso de conexão leva à tela Sem internet; tela A79 com o que funciona, o que precisa de internet e o que está guardado; Meus downloads (ordenar, remover todos com confirmação preservando o diário, remover antigos pela preferência); download automático esperando Wi-Fi, baixando ao abrir Hoje e sem tentar sem internet; diagnóstico do aparelho no pedido de ajuda sem nomes de arquivos | Vitest + Testing Library | `src/routes/prompt15.telas.test.tsx` |
| Tela Sem internet sem violações | axe-core | `src/tests/acessibilidade.test.tsx` |
| Manifesto e ícones; service worker guardando a versão; recarga e reabertura em aba nova sem internet, abrindo telas ainda não visitadas; diário salvo sem internet e reaberto; áudio baixado tocando sem internet; remover todos os downloads preservando o diário; troca de conta isolando o diário; nova versão esperando a escolha e preservando os registros | Playwright + Chrome, build de produção (`vite preview`) | `tests-pwa/pwa.spec.ts` (`npx playwright test -c playwright.pwa.config.ts`) |
| Tela nova em 5 larguras e texto extra grande em 320 px em Sem internet, Meus downloads, Instalar e Hoje | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Emulação no computador, não celular físico: instalação real no Android e no iPhone, áreas seguras, teclado e reprodução com tela bloqueada ficam para a validação em aparelhos (PD-172). Problemas encontrados e corrigidos no PROMPT 15: a reabertura sem internet falhava porque o servidor responde com `Vary: Origin` aos scripts de módulo e a busca no cache exigia o mesmo cabeçalho (DT-108); falha de download por falta de espaço não avisava a pessoa; as preferências de download automático e de remover antigos eram guardadas sem efeito.

### PROMPT 14 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Resolução de permissões igual ao `pode` em toda combinação de módulo e ação; ordem não delegável, negação, concessão e função; função arquivada; matriz com cada módulo uma vez; validação de funções (nome, descrição, permissões, módulo exclusivo, ação e escopo); normalização; permissões individuais (própria conta, ADM Master, elevação, motivo); conflitos; simulador (menu, rotas, escopo financeiro, restrições); classificação, filtros e linha do tempo da auditoria; detalhe sem senha, token ou cartão | Vitest | `src/utils/prompt14.regras.test.ts` |
| Serviço: só o ADM Master administra; convite com validação e histórico; suspender, reativar e arquivar valendo na sessão; conceder, negar e revogar valendo na hora; elevação, própria conta e conta ADM Master bloqueadas; funções criadas, editadas com diferença, duplicadas e arquivadas; matriz e simulador sem gravar; auditoria só para o ADM Master, exportação registrada, linha do tempo; sessão de suporte com motivo, correlação de início e fim, quadro só para a conta que abriu e enquanto vigente, dados íntimos vazios, uso sem gravação, gravação local recusada e ações administrativas bloqueadas | Vitest | `src/services/prompt14.governanca.test.ts` |
| Todas as rotas do PROMPT 14 abrem; nenhuma tela do ADM Master ficou planejada; menu pelas áreas da seção 4; Administração 365 sem governança, auditoria, integrações, configurações e suporte global, com a negação registrada; suspender com motivo na confirmação; nova função sem módulos exclusivos e com motivo; simulador sem gravar; sessão de suporte aberta pela central, quadro somente leitura com a identidade da pessoa e sem saída, sessão inválida sem dados; Canais de comunicação com o botão de sincronizar os modelos do WhatsApp e o aviso da demonstração | Vitest + Testing Library | `src/routes/prompt14.telas.test.tsx` |
| Casamento dos modelos locais do WhatsApp com a WABA por nome e idioma, mudanças só nos campos da Meta, modelo já igual sem mudança, outro canal ou idioma ignorado, template só na Meta listado uma vez, comparação do corpo tratando variável posicional e nomeada como iguais e troca dos parâmetros mapeados mantendo a ordem | Vitest | `src/utils/sincronizacaoModelosMeta.test.ts` |
| Sincronização dos modelos do WhatsApp: na demonstração não consulta a Meta e devolve o aviso; administrador delegado é negado. Importação de um template: modelo em rascunho com texto mapeado e dados da Meta, mesma chave sem duplicar, parâmetro sem variável e variável repetida recusados, formato nomeado exigindo o mesmo nome. Envio de teste: destinatários só com número público, demonstração sem chamar a Meta e negação ao administrador delegado. Envio do modelo para a Meta: demonstração sem sair do aparelho e negação ao administrador delegado. Verificação da situação na Meta: demonstração sem consultar e negação ao administrador delegado | Vitest | `src/services/integracoes.test.ts` |
| Modelos do WhatsApp na Meta: tradução de situação, qualidade e categoria, extração de componentes e parâmetros, paginação com token do cofre sem devolvê-lo, recusa segura, preparação do envio de teste só com modelo ativo e aprovado com valores de exemplo, validação do modelo a criar (canal, arquivado, já enviado, categoria, variáveis autorizadas, ordem posicional, rodapé e botões), montagem do payload oficial (componentes, exemplos nomeados e posicionais, botões), criação com token do cofre sem devolvê-lo, leitura local para verificar a situação, consulta por nome e idioma e correção só de modelo recusado, sem trocar nome nem idioma | Vitest | `servidor/lib/whatsappModelos.test.ts` |
| 14 telas novas sem violações | axe-core | `src/tests/acessibilidade.test.tsx` |
| 20 telas novas em 5 larguras sem rolagem horizontal; contraste no Chrome; texto extra grande em 320 px em 9 telas | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Problemas encontrados e corrigidos no PROMPT 14: texto só para leitores de tela dentro de tabelas, que escapava da área rolável e alargava a página (Usuários e sessões de suporte, agora com `aria-label`); e-mail longo que não quebrava na ficha do administrador com texto extra grande (grades com `min-w-0` e quebra em qualquer ponto); nomes acessíveis que juntavam palavras ("Verem Dashboard", "Mostrarsenha") porque o espaço ficava dentro do texto só para leitores de tela, nas telas novas e em três pontos antigos (mostrar senha e dois botões do Planner), agora com `aria-label` completo; painel executivo que recalculava duas conciliações financeiras só para contar ocorrências; guarda de rota e sessão que carregavam serviços pesados no pacote principal (registro de eventos e aviso da equipe separados em módulos leves). O teste do acesso unificado e o do PROMPT 05 passaram a exceder o tempo só com a máquina carregada por outra execução simultânea; isolados passaram, e a suíte completa repetida sozinha passou inteira (PD-152).

### PROMPT 13 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Remuneração por mês contratado (mensal, trimestral, semestral e anual), nunca percentual; parcelas com arredondamento e soma exata; desconto, valor insuficiente, tarifas que consomem a margem e venda incompatível; versões da regra (validação, encadeamento, vigência, venda que mantém a versão, versão não encontrada); uma distribuição por venda; as cinco modalidades de tarifa; extrato com saldo acumulado e saques; reembolso, estorno e contestação que reservam a venda; saques (todos os motivos de recusa e conclusão no prazo); recebimentos futuros e antecipação; conciliação; simulador sem alterar a entrada | Vitest | `src/utils/prompt13.regras.test.ts` |
| Serviço: cada indicador dos painéis FloxHub e 365 igual à lista ou ao extrato que abre; carteiras nunca negativas e iguais ao último saldo do extrato; escopo de cada operador (ADM Master, Financeiro 365, Coordenação); ninguém saca da outra empresa; saque idempotente, registrado e concluído no prazo; recusa acima do saldo e abaixo do mínimo; exportação com colunas escolhidas e registro; nova versão só pelo ADM Master, não retroativa, com venda nova gravando a versão do dia; simulador sem gravar; beneficiário com motivo; provedor sem credencial; 10 relatórios do split com escopo; nenhuma distribuição de conta administrativa | Vitest | `src/services/prompt13.split.test.ts` |
| Todas as rotas do PROMPT 13 no catálogo abrem; venda sem distribuição e saque inexistente; Coordenação sem saldos, carteira, saque e regras; carteira do 365 só para leitura ao ADM Master; fluxos de saque (validação, revisão, ciência, registro único), simulador e nova versão de regra | Vitest + Testing Library | `src/routes/prompt13.telas.test.tsx` |
| 12 telas novas sem violações | axe-core | `src/tests/acessibilidade.test.tsx` |
| 17 telas novas em 5 larguras sem rolagem horizontal; contraste no Chrome; texto extra grande em 320 px em 8 telas do PROMPT 13 | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Problemas encontrados e corrigidos no PROMPT 13: o valor reservado de uma venda retida somava a reserva de tarifa, que já está dentro do repasse (contava R$ 1,00 a mais por venda); a mensagem de versão de regra não encontrada mostrava a versão de reserva em vez da guardada na venda (agora `versaoGuardada`, também na ficha da distribuição).

### PROMPT 12 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Precisão em centavos: percentual arredondado ao centavo, valor quebrado ou negativo recusado, parcelas que somam o total, divisão prevista que fecha no valor da venda com a regra guardada | Vitest | `src/utils/prompt12.regras.test.ts` |
| Parcelas, tarifas e liquidação de PIX e cartão parcelado; transições financeiras permitidas e recusadas; venda única para tentativas da mesma contratação; liquidada só com todas as parcelas; reembolso parcial e integral, estorno e contestação sem apagar a transação original; contas a receber; conciliação com diferença, motivo e ajuste; cupons; séries mensais na virada do ano | Vitest | `src/utils/prompt12.regras.test.ts` |
| Serviço: cada indicador igual à lista que abre; previsão separada da receita; gráficos mês a mês; nenhuma base paralela ao CRM; filtros; exportação com permissão e registro; permissões por ação (Coordenação e Financeiro); reembolso parcial, integral e pedido da equipe limitado ao elegível; contestação que bloqueia reembolso; cancelamento de cobrança; ajuste que concilia sem editar o original; cupons; 12 relatórios com aviso gerencial e negação individual | Vitest | `src/services/prompt12.financeiro.test.ts` |
| Todas as rotas do PROMPT 12 no catálogo abrem; venda inexistente; Coordenação sem exportar, sem conciliação e sem consolidado; ações da ficha só para quem pode; indicador que abre a lista com o mesmo total; decisão de reembolso na administração refletida no aplicativo sem a justificativa interna | Vitest + Testing Library | `src/routes/prompt12.telas.test.tsx` |
| Acessibilidade automática (axe-core) em 12 telas financeiras | axe-core em jsdom | `src/tests/acessibilidade.test.tsx` |
| 15 telas novas em 5 larguras sem rolagem horizontal; contraste no Chrome; texto extra grande em 320 px nas telas do PROMPT 12 e em Meus pagamentos | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Problemas encontrados e corrigidos no PROMPT 12: gráficos em reais que alargavam a Central financeira em 320 px com texto extra grande (a barra passa para a linha de baixo no celular); definição de "cobrado" diferente da lista de contas a receber; período padrão dos relatórios financeiros diferente do da tela; página que importava o adaptador direto (agora pelo serviço); valores ausentes do provedor na conciliação; texto antigo do aviso de reembolso no aplicativo. O teste do PROMPT 08 que esperava "não é enviado para análise" foi atualizado, porque o PROMPT 12 (seção 14) mudou esse comportamento: agora a equipe analisa cada pedido.

### PROMPT 11 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Regras puras do motor: histórico da pessoa através de renovação, troca de plano e reativação; esgotamento sem repetir; motivo de cada exclusão; modos calendário e histórico; data específica; ordem própria estável por pessoa; decisão reaproveitada; situação realizada, sem conteúdo e interrompida | Vitest | `src/utils/prompt11.regras.test.ts` |
| Sugestões pessoais só por favoritos e progresso, no plano, com motivo; entrada sem campo de diário, humor ou planner. Modelos (travessão, variável não autorizada, chave aberta, título e assunto), variáveis faltantes, preferências por natureza e janela de horário de Recife | Vitest | `src/utils/prompt11.regras.test.ts` |
| Serviço de distribuição: processamento diário idempotente com duplicidades contadas, configuração versionada sem recalcular o passado, simulador sem gravar, indicadores iguais às listas (inclusive entregues), cobertura confirmada e projetada, diagnóstico pelo número com ou sem prefixo, só a gestão processa o dia, conteúdo novo só por ação editorial | Vitest | `src/services/prompt11.distribuicao.test.ts` |
| Serviço de relacionamento: fila idempotente, mensagem idêntica impedida, ativação não retroativa, editar ativa exige gerenciar, desativar cancela abertos, renovação cancela avisos de vencimento, aceite comercial e recusa respeitada, composição do público, falha simulada com novas tentativas, prazo editável e validado, envio avulso em rascunho sem `agendar`, canais sem ativar e-mail e WhatsApp, consentimento registrado, painel com números iguais às listas, diagnóstico só com referências | Vitest | `src/services/prompt11.relacionamento.test.ts` |
| Todas as rotas do PROMPT 11 no catálogo abrem; Coordenação vê a central sem processar e não abre o motor; áudio do motor igual ao da tela Hoje; processar o dia e a fila pela tela; simulador sem registrar; aviso processado chega à central do assinante; sugestão com motivo no Explorar; preferência gera consentimento; cadastrar como conteúdo novo; modelo recusa travessão e nome da Meta fora do padrão; envio do modelo do WhatsApp para a Meta com o aviso da demonstração | Vitest + Testing Library | `src/routes/prompt11.telas.test.tsx` |
| Acessibilidade automática (axe-core) em 11 telas novas | axe-core em jsdom | `src/tests/acessibilidade.test.tsx` |
| 11 telas novas em 5 larguras sem rolagem horizontal; contraste no Chrome; texto extra grande em 320 px nas telas do PROMPT 11 | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Problemas encontrados e corrigidos no PROMPT 11: aviso de conteúdo programado cancelado antes da hora de publicação; aviso de áudio do dia saindo depois de o dia passar; indicador "atendidos" sem lista correspondente; revisão de duplicados inundada pelos arquivos de amostra compartilhados; diagnóstico que recusava o número no formato 365-12345678; editores que reiniciavam a cada renderização; paginação, grupos de campos e endereço longo na prévia que alargavam a página em 320 px com texto extra grande.

### PROMPT 10 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Cenários da diretriz: áudio publicado pelo Master chega ao app com o arquivo enviado; vídeo da Editorial só publica após aprovação; e-book na biblioteca; série com aulas; pergunta programada; publicação futura oculta; despublicar tira do app; essenciais bloqueiam publicar; limpeza de texto; formatos recusados; mídia vinculada não sai; troca de arquivo guarda versão; permissões nas ações; ordem de categorias muda o app; Evangelho recusa áudio atemporal; excluir e arquivar; indicadores e necessidades da base; indicador igual à lista; base sem diário nem dado de assinante; pré-visualização só para a equipe, com rascunho visível e sem gravar uso | Vitest | `src/services/prompt10.editorial.test.ts` (20) |
| Todas as rotas do PROMPT 10 no catálogo abrem; `/admin/retiros` leva à lista filtrada; área inexistente; os 16 indicadores e a ida à lista filtrada; alimentação com as 10 áreas; botões conforme permissão (Editorial sem arquivar, sem criar categoria, sem salvar canais); menu com os grupos novos; conteúdo novo salvo como incompleto e aberto no editor; canal cadastrado aparece na Ajuda pública; endereço de canal fora do formato recusado; quadro da pré-visualização com endereço marcado e recusa de endereço externo; calendário alternando vistas pela URL | Vitest + Testing Library | `src/routes/prompt10.telas.test.tsx` (43) |
| Exportação editorial: Coordenação com Editorial não exporta; o Master exporta só a lista filtrada, com as colunas escolhidas, sem dado de assinante, e a operação fica registrada; sem coluna ou sem resultado não gera arquivo; botão só para quem pode e arquivo gerado pela tela | Vitest + Testing Library | `src/services/prompt10.editorial.test.ts`, `src/routes/prompt10.telas.test.tsx` |
| Acessibilidade automática (axe-core) em 25 telas novas | axe-core em jsdom (sem percorrer quadros: o jsdom não carrega o conteúdo; as telas do app têm casos próprios) | `src/tests/acessibilidade.test.tsx` |
| 24 telas novas em 5 larguras sem rolagem horizontal; contraste no Chrome; pré-visualização real com aviso da equipe e texto ampliado dentro do quadro e sem efeito fora dele; texto extra grande em 320 px em 5 telas da gestão | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Problemas encontrados e corrigidos no PROMPT 10: datas das pendências e do histórico apareciam como 2027-01-01 (agora dd/mm/aaaa); colunas de título das tabelas editoriais quebravam letra a letra a 390 px (a quebra em qualquer ponto encolhia a coluna; agora só palavra longa demais quebra e a tabela rola); depois de salvar um item novo, o editor mostrava "não encontrado" (o React reaproveitava o componente e a base não era relida; agora a leitura acompanha o id e mostra "Carregando" enquanto relê); a tabela de Institucional alargava a página a 320 e 390 px (texto só para leitor de tela posicionado fora da região rolável); calendário mensal e campos com largura mínima fixa estouravam 320 px com texto extra grande (região rolável e base flexível); exceções de legenda em prévias de mídia concentradas num só componente justificado.

### PROMPT 09 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Períodos; indicadores iguais à contagem da lista com o mesmo filtro; situações somando o total de contas; contas da equipe fora; filtros conflitantes com zero e sem link; busca tolerante; filtros e ida e volta pela URL; ordenação; etiquetas calculadas; taxa de renovação sem base; motivos de cancelamento; transições e métricas do suporte; versões e validação de planos; contagens de engajamento; CSV; preço em centavos | Vitest | `src/utils/prompt09.regras.test.ts` (23) |
| Versões de plano refletidas no catálogo, versão futura, desativar mantendo assinantes, matriz refletida no conteúdo; bloqueios da Coordenação 365 (preço, situação, exportação, relatórios); fluxo completo do pedido de ajuda com nota interna invisível à pessoa e análise técnica só do Master; liberação excepcional sem pagamento; suspensão e restauração; exportação registrada; observações versionadas e visibilidade FloxHub; base administrativa sem texto do diário; identificador técnico só para o Master na busca | Vitest | `src/services/prompt09.gestao.test.ts` (16) |
| Pedido de ajuda no app (validação, envio, número, resposta, lista), pedido de outra pessoa não abre, pedido chega às solicitações da equipe; botões conforme permissão; indicador leva o período e a lista volta ao dashboard | Vitest + Testing Library | `src/routes/prompt09.telas.test.tsx` (6) |
| Acessibilidade automática (axe-core) em 21 telas novas | axe-core em jsdom | `src/tests/acessibilidade.test.tsx` |
| 23 telas novas em 5 larguras sem rolagem horizontal; texto extra grande em 320 px nas 4 telas de ajuda do app; contraste no Chrome | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Problemas encontrados e corrigidos no PROMPT 09: busca do cabeçalho do painel forçava rolagem a 320 px (vira botão no celular); abas da ficha e de Renovações passavam da largura (quebram linha); e-mail longo na ficha passava da coluna (quebra em qualquer ponto); `Seletor` e `AreaTexto` repassavam `obrigatorio` ao HTML; "não encontrado" sem título de página; testes antigos ajustados aos nomes definidos no PROMPT 09 ("Dashboard", "Todos os assinantes") e ao período levado pelo indicador, sem mudar o que verificam; "Carregando..." da pergunta do dia no Diário com contraste insuficiente sobre a superfície clara (aparecia só durante o carregamento; `Carregando` ganhou a opção `sobreClaro`); esperas de título de 1 s para 3 s em três arquivos que oscilavam com a suíte em paralelo.

### PROMPT 08 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Parcelas em centavos sem perda, texto de parcelas, PIX à vista, equivalente por mês; condições congeladas e recusa de plano inativo, método ou parcelas fora do limite; operação (contratação, renovação, troca, reativação) e vigência (PD-123); troca aplicada só na data; código PIX não pagável | Vitest (funções puras) | `src/utils/comercial.test.ts` |
| Pagamento sem duplicidade (mesma chave e cobrança em aberto reaproveitada); PIX que vence na leitura; cartões aprovado, recusado e falha; confirmação que atualiza a assinatura sem tocar número e histórico; renovação antecipada; troca programada; cancelamento e renovação automática; reembolso só de confirmado; pedido de exclusão | Vitest + fake-indexeddb | `src/adapters/mock/comercial.test.ts` |
| Minha Jornada 365: indicadores iguais à contagem do histórico, conteúdo removido fora, período em data de Recife; frações só com base objetiva; tempo de participação | Vitest | `src/services/jornada365.test.ts` |
| Perfil, editar dados com confirmação de troca, Minha Jornada e listas dos indicadores, favoritos e downloads, Minha assinatura e situação em detalhe, renovação automática, cancelamento, planos por operação, checkout PIX e cartão até o resultado, comprovante e reembolso, notificações, segurança, cópia dos dados e exclusão; nenhum termo interno (split, repasse, FloxHub) nas telas do assinante; conta da equipe sem contratação | Testing Library | `src/pages/assinante/prompt08.test.tsx` |
| Acessibilidade automática (axe-core) em 14 telas novas | axe-core em jsdom | `src/tests/acessibilidade.test.tsx` |
| 14 telas novas em 5 larguras sem rolagem horizontal; texto extra grande em 320 px em 10 telas; PIX e cartão demonstrativos de ponta a ponta em 320 e 1024 px; contraste no Chrome | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Problemas encontrados e corrigidos no PROMPT 08: e-mail longo forçava rolagem horizontal a 320 px na lista de dados (valor agora quebra em qualquer ponto); comprovante com moldura dupla (variante `embutida`); rótulo "Situação em detalhe" repetido na seção e na lista; testes que consultavam a tela antes de os dados chegarem; dois testes antigos com o texto "Sair" e o total de tópicos de ajuda, atualizados para "Sair da conta" e 24 tópicos conforme o PROMPT 08. Na suíte visual completa, 6 testes que percorrem de 8 a 11 telas cada estouraram o limite padrão de 30 s com 4 processos em paralelo; isolados passaram em 28 s. Receberam limite de 120 s (`TEMPO_VARIAS_TELAS`), sem mudar nenhuma verificação, e a suíte completa passou. Não testado: aparelhos reais, leitor de tela real, provedor de pagamento real (não integrado na Fase 1).

### PROMPT 07 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Pergunta do dia (prioridade, não repetição de tema e jornada, retorno da atemporal mais antiga, determinismo); tarefas (recorrência, concluir e desmarcar, reprogramar, prioridades, Subir e Descer); metas (progresso real); hábitos (frequência, pausa, retomada, registro, frase do mês); lembretes; histórico; busca local; resumo emocional descritivo; exportação (seleção, período, CSV com aspas e BOM, texto); grade do calendário | Vitest (funções puras) | `src/services/prompt07.regras.test.ts` |
| Semente uma única vez e só na demonstração; isolamento entre contas; salvar sem duplicar; pergunta estável e imune a mudança editorial; uma só base de humor sem sobrescrever escolha; anotação de aula como registro; fila e diagnóstico sem texto; editorial não publicado fora | Vitest + fake-indexeddb | `src/adapters/mock/pessoal.test.ts` |
| Diário: abertura, pergunta, resposta sem duplicar, escrita livre, vários no mesmo dia, editar, excluir com "Manter" e "Excluir", rascunho com confirmação de saída e recuperação, busca e filtro, calendário, persistência ao reabrir, calendário emocional com alteração, exportação só da pessoa, escrita sem internet, falha de armazenamento, reflexão de etapa com origem | Testing Library | `src/pages/assinante/prompt07.test.tsx` |
| Planner: dia, adicionar, realizar, organizar sem arrastar; compromisso, reprogramar, excluir; semana e mês; metas com etapas, pausa, retomada e andamento manual; hábitos com registro, correção, pausa e criação com validação; gratidão; lembretes e aviso no aplicativo; histórico; modelos; checklist para o planner; máscara de suporte; administração sem dados pessoais | Testing Library | `src/pages/assinante/prompt07.test.tsx` |
| Acessibilidade automática (axe-core) em 22 telas novas | axe-core em jsdom | `src/tests/acessibilidade.test.tsx` |
| 16 telas novas em 5 larguras sem rolagem horizontal; texto extra grande em 320 px em 11 telas; contraste no Chrome; calendário pelo teclado | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Problemas encontrados e corrigidos no PROMPT 07: salvar e navegar no mesmo instante disparava o aviso de saída (referência liberada antes de navegar); data do histórico cortada em UTC; frase "0 realizadas" na semana (agora "atividades planejadas"); campo de adição rápida estreito a 390 px; "Feito" sem espaço nos dias do hábito (agora ícone, com nome acessível); cabeçalho do calendário em três linhas; nome da tarefa espremido pelo "Editar" com texto extra grande; humor repetido na tela do dia; teste do PROMPT 05 que esperava o Planner em preparação. Fora do escopo, registrado: sobreposição no cabeçalho a 320 px com texto extra grande (PD-120). Não testado: aparelhos reais, leitor de tela real, notificações fora do aplicativo (não implementadas).

### PROMPT 06 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Liberação imediata, sequencial, diária (a partir do início da pessoa), por datas e calendário coletivo; progresso só com etapas do plano; data de conclusão preservada | Vitest (funções puras) | `src/services/prompt06.regras.test.ts` |
| Elegibilidade: plano, indisponível, validade, antes e depois do período, acesso após o período | Vitest | `src/services/prompt06.regras.test.ts` |
| Estados editoriais; busca sem acento, por série, aula, tema e autor, filtros, ordenação, vazio; diagnóstico sem dados pessoais e com verificação de legenda | Vitest | `src/services/prompt06.regras.test.ts` |
| Adaptador: programado, rascunho e despublicado fora, pré-visualização dentro; vitrine sem item não publicado; item só de coleção; um áudio em cinco lugares sem duplicar; participação e anotação por pessoa; ocorrência só com códigos | Vitest + fake-indexeddb | `src/adapters/mock/conteudos.test.ts` |
| Explorar, busca pelo endereço, filtros e vazio; bibliotecas com filtros, áudios já recebidos, biblioteca inexistente | Testing Library | `src/pages/assinante/prompt06.test.tsx` |
| Escola: séries, Fortemente sem cópia, curso de outro plano; série com módulos e aula fora do plano; aula com vídeo que pausa o áudio, anotação privada, conclusão e progresso | Testing Library | `src/pages/assinante/prompt06.test.tsx` |
| Travessias: começar a diária, etapa seguinte com data, conclusão; sequencial bloqueada; por datas; etapa de retiro | Testing Library | `src/pages/assinante/prompt06.test.tsx` |
| Leitor de PDF sem visualizador; letra do texto guardada; vídeo sem internet; conteúdo indisponível | Testing Library | `src/pages/assinante/prompt06.test.tsx` |
| Acessibilidade automática (axe-core) em 16 telas novas | axe-core em jsdom | `src/tests/acessibilidade.test.tsx` |
| 17 telas novas em 5 larguras sem rolagem horizontal; texto extra grande em 320 px em 10 telas; contraste no Chrome; vídeo real com legenda; áudio e vídeo nunca juntos; PDF no leitor do Chrome | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Problemas encontrados e corrigidos no PROMPT 06: botões do carrossel e selo "Temporariamente indisponível" saíam da tela a 320 px com texto extra grande; título repetido na aula quando conteúdo e aula têm o mesmo nome; botão "Favoritar" esticado ao lado do download; concordância "começar a retiro" e "O período de este retiro"; grupos de Travessias montados durante a renderização (duplicariam em modo estrito); destaques acima das áreas, contra a ordem do DESIGN_SYSTEM 18.2; teste de retiro do PROMPT 05 atualizado porque a edição 2027 ainda não começou. Limite: com processos paralelos padrão, 6 verificações visuais esgotaram o tempo por carga; com 2 e 4 processos todas passaram. Não testado: PDF em celular Android real, vídeo em iPhone (PD-103, PD-104).

### PROMPT 05 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Motor de distribuição: idempotência, sem repetição, mais antigo primeiro, janela sazonal, data específica, calendário, plano, publicação, validade, espaço, reutilização, sem inédito, assinantes diferentes | Vitest (função pura) | `src/adapters/mock/motorDistribuicao.test.ts` |
| Distribuição persistida (mesmo áudio o dia todo, histórico preservado, nunca repete em 18 dias, sem inédito no fim do acervo); favoritos, progresso, práticas e humor por assinante; download real com progresso, falha e interrupção; remoção | Vitest + fake-indexeddb, `fetch` simulado | `src/adapters/mock/conteudos.test.ts` |
| Hoje: saudação, mensagem, pausa diária, humor, módulos; áudio com um toque, mini player entre telas, conclusão ao fim sem próximo automático; humor opcional, salvo, editado e só local | Testing Library, reprodução simulada | `src/pages/assinante/prompt05.test.tsx` |
| Player: avançar e voltar 15 s, pausar, continuar, velocidade lembrada; sem internet e sem download; arquivo com defeito e nova tentativa | Testing Library | `src/pages/assinante/prompt05.test.tsx` |
| Conteúdo: favoritar persiste e aparece no módulo; abrir não conclui; concluir por toque; baixar e remover; falha de download | Testing Library | `src/pages/assinante/prompt05.test.tsx` |
| Espiritualidade: oração da manhã e histórico; oração da noite fora do horário; exame que para e continua, sem pontuação; Evangelho sem texto inventado e sem registro; retiros | Testing Library | `src/pages/assinante/prompt05.test.tsx` |
| Mente: 11 categorias, aviso de cuidado, busca; Pausa: tema com recomendado e relacionados, distinção de Ajuda; apoio sem números de contato; Planner em preparação; Avisos: marcar todos e contador | Testing Library | `src/pages/assinante/prompt05.test.tsx` |
| Acessibilidade automática (axe-core) em 16 telas novas | axe-core em jsdom | `src/tests/acessibilidade.test.tsx` |
| 17 telas novas em 5 larguras sem rolagem horizontal; texto extra grande em 320 px em 8 telas novas; contraste calculado no Chrome nas telas novas; reprodução real de áudio no Chrome, com mini player acima da navegação | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Problemas encontrados e corrigidos no PROMPT 05: ícones com cara de IA (`sparkles`, `brain`, `fingerprint`, `scan-heart`, `battery-low`), trocados pela diretriz de 06/12/2026; `CardLink` com `block` conflitando com `flex`, que fazia o conteúdo sair da tela a 320 px; capa com largura duplicada; título de página sem hifenização com texto extra grande; badge de avisos fora do lugar em telas estreitas; saudação que passou a terminar em "!" quebrou um teste de rota antigo.

Limites: o áudio é uma trilha instrumental de demonstração, então a sensação de duração real depende do arquivo. Fechar a aba interrompe a reprodução; a posição fica salva. Tocar com a tela bloqueada depende do navegador e do sistema operacional, e não foi verificado em aparelho físico. Leitor de tela real, Firefox e Safari ficam para o PROMPT 16. Os testes de tela simulam a reprodução (`src/tests/audio.ts`), porque o jsdom não toca mídia; a reprodução real foi verificada só no Chrome.

### PROMPT 04 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Validações (nome, e-mail, celular, senha), máscara de celular ao digitar e colar; número do assinante (formato, primeiro dígito, mil números distintos, nova tentativa em colisão, limite de tentativas) | Vitest | `src/utils/validacao.test.ts` |
| Acesso por situação: sem assinatura, aguardando pagamento, ativa, próxima do vencimento, em atraso, expirada, cancelada, cancelada com período vigente, suspensa, reativada | Vitest | `src/services/acessoAssinatura.test.ts` |
| Cadastro válido, incompleto, sem aceites, e-mail repetido; senha só como derivação; número igual após sair, entrar e mudar a assinatura; perfil fixo; mesmo erro para senha errada e e-mail inexistente; manter conectado (`localStorage`) e só nesta aba (`sessionStorage`); sair; sessão inválida ou corrompida; recuperação sem revelar conta, link de uso único; foto adicionada, trocada e removida | Vitest + fake-indexeddb | `src/adapters/mock/autenticacao.test.ts` |
| Telas: Entrar (vazio, dados errados, mostrar senha, sucesso, sem internet); cadastro em 3 etapas com voltar sem perder dados, máscara, aceites obrigatórios, comunicações desmarcadas, foto opcional e tutorial; e-mail repetido; cadastro sem internet; recuperação; tutorial de 9 etapas (avançar, voltar, retomar, pular, concluir, sem botão de áudio sem gravação); Hoje bloqueado com assinatura vencida e caminho para Minha assinatura; Diário aberto sem assinatura; aviso de vencimento; foto e iniciais; sair; 12 tópicos de ajuda; nenhum contato inventado | Testing Library | `src/pages/publico/entrada.test.tsx` |
| Acessibilidade automática de 23 telas, incluindo 13 novas | axe-core em jsdom | `src/tests/acessibilidade.test.tsx` |
| 18 telas em 5 larguras sem rolagem horizontal, com capturas; texto extra grande em 320 px em 10 telas; contraste calculado pelo navegador nas 18 telas | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Problemas encontrados e corrigidos no PROMPT 04: `autocomplete="username email"` inválido no login (agora `username`); elemento de áudio da narração sem legenda (agora exige faixa WebVTT); rolagem horizontal com texto extra grande em 320 px no tutorial e nas abas de instalação (abas do app agora quebram linha); texto técnico ("PROMPT 08") visível ao assinante em Minha assinatura.

Não verificado no PROMPT 04: câmera e galeria em aparelho físico, convite de instalação real (depende do service worker do PROMPT 15), leitor de tela real, Firefox e Safari. Ficam para os PROMPTS 15 e 16.

### PROMPT 03 · o que foi coberto

| Área | Como | Arquivo |
|---|---|---|
| Formatação pt-BR, fuso Recife, centavos, número do assinante | Vitest | `src/utils/formatacao.test.ts` |
| Permissões: Master total, auditoria e demais módulos não delegáveis mesmo com função ou concessão indevida, negação individual, suspensão, função inativa, escopos financeiros | Vitest | `src/services/permissoes.test.ts` |
| IndexedDB: gravar, versionar, listar, remover, fila de sincronização, navegador sem IndexedDB; preferências locais com valor corrompido e cota cheia | Vitest + fake-indexeddb | `src/storage/armazenamento.test.ts` |
| Preferências (texto, contraste, animações) aplicadas em `<html>` e persistidas; conexão online e offline | Testing Library | `src/contexts/contextos.test.tsx` |
| Coerência dos dados de demonstração (vencimento x situação) | Vitest | `src/mocks/dados.test.ts` |
| Rotas e guardas: sem sessão leva a Entrar, assinante barrado no admin, administrador barrado em `/master/auditoria`, Master com acesso, menu sem módulos negados, indicador igual à lista filtrada, 404 nos ambientes, troca de perfil, Ajustar visualização, aviso offline | Testing Library + roteador em memória | `src/routes/rotas.test.tsx` |
| Componentes: Botão em carregamento, Campo com ajuda e erro, Interruptor, Abas por teclado, Paginação, Diálogo com devolução de foco | Testing Library | `src/components/ui/componentes.test.tsx` |
| Acessibilidade automática de 10 telas (WCAG 2.2 A e AA, exceto contraste) | axe-core em jsdom | `src/tests/acessibilidade.test.tsx` |
| Responsividade em 320, 390, 768, 1024 e 1440 px (8 telas, sem rolagem horizontal, com capturas), texto extra grande em 320 px, contraste ampliado, offline real do navegador, axe-core com contraste calculado pelo navegador | Playwright + Chrome | `tests-visuais/responsividade.spec.ts` |

Problemas encontrados pelos testes e corrigidos no PROMPT 03: transbordo horizontal com texto extra grande em 320 px (Interruptor e identificação do assinante); módulos de desenvolvimento presentes no build de produção; vencimentos de demonstração incoerentes com a situação; telas de página inexistente e acesso negado sem título principal (`h1`); rótulo ARIA em parágrafo no cabeçalho do app.

Não verificado no PROMPT 03: leitor de tela real (NVDA, TalkBack, VoiceOver), dispositivos físicos Android e iOS, navegadores Firefox e Safari. Ficam para o PROMPT 16.

Comandos: `npm run verificar` (tipos, lint, testes e build) e `npm run test:visual` (usa o servidor local; capturas em `test-results/capturas/` ou na pasta indicada em `CAPTURAS`).
