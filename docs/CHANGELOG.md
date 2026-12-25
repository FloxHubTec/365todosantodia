# Changelog

Formato: data, prompt, alterações. Mais recente primeiro.

## 25/12/2026 · Áudio do dia deixa de repetir

- A entrega do áudio do dia passa a ser registrada. Antes o motor não sabia o que a pessoa já tinha recebido e escolhia sempre o mesmo primeiro áudio.
- O áudio escolhido no painel para uma data passa a valer no aplicativo, com a política de leitura da migração `20261225000000_calendario_audio_leitura.sql`.

## 24/12/2026 · Correções do teste de uso

- Menu sem telas vazias: Escola da Vida, Vídeos, Ferramentas Práticas, Retiros digitais, Exame de consciência e temas sem conteúdo só aparecem quando há algo publicado (`useComConteudo`). Voltam sozinhos quando a equipe publica. Os temas de Bem estar e Preciso de uma Pausa continuam fixos.
- Tela Hoje mais rápida: o acervo é lido uma vez e compartilhado entre os cartões, e o áudio do dia faz as consultas ao mesmo tempo, não uma depois da outra. A identificação da pessoa é consultada uma vez só, e não uma vez por cartão.
- Evangelho sem números de versículo soltos no texto importado.
- Benefícios dos planos com os nomes atuais dos módulos (ajuste nos dados).
- Retirada a palavra "demonstração" das telas em uso real. O saque continua identificado como simulado, porque ainda não transfere dinheiro.

## 24/12/2026 · Excluir na gestão de assinantes

- Botão Excluir ao lado de cada pessoa em Todos os assinantes, Assinaturas e Gestão de acessos, e na ficha, só para o ADM Master, com a mesma confirmação simples (Sim ou Cancelar) da tela Usuários, sem motivo. Em Todos os assinantes, marcar pessoas mostra Editar (uma por vez), Suspender, Liberar e Excluir. Suspender e liberar também deixam de pedir motivo. A exclusão cancela antes a cobrança automática e libera e-mail e celular para um novo cadastro.
- Corrigido: a aba Assinatura da ficha caía em "Algo não saiu como esperado" para quem está no período grátis, porque não há valor contratado. Pela mesma causa, Assinaturas mostrava "undefined".

## 23/12/2026 · Pix automático e cartão todo mês

- Plano Mensal da página de vendas ganha a cobrança todo mês: Pix automático (a pessoa autoriza no primeiro pagamento) e cartão recorrente, que ocupa no limite só o valor do mês. Na página, o Mensal é sempre assim (decisão da responsável); no aplicativo, a compra continua por um mês.
- Tabela `recorrencias` (migração 20261224020000) e `servidor/lib/recorrencia.ts`: cada cobrança mensal vira um pagamento próprio e soma um mês, uma única vez. Cancelar no aplicativo, pedir devolução, trocar de plano ou excluir a conta encerra a cobrança no provedor.
- Rotina de 15 minutos confere autorizações e repete cancelamentos que falharam.
- O Pix automático não aceita divisão do valor: a parte da FloxHub fica anotada como `repasse_devido` em cada mês.

## 24/12/2026 · Aviso claro quando os 3 dias grátis já foram usados

- Quem se cadastra com um celular que já usou o grátis vê o motivo assim que termina o cadastro, sem precisar tocar de novo.
- O endereço `/grátis`, com acento, leva para `/gratis`.

## 24/12/2026 · Grupo do WhatsApp nos 3 dias grátis

- Logo depois do cadastro dos 3 dias grátis, antes de qualquer tela do aplicativo, aparece o convite ao grupo do WhatsApp (`/gratis/grupo`). O botão de continuar só libera depois que a pessoa abre o convite. Planos e pagamento continuam livres.
- A confirmação fica em `assinaturas.condicoes.grupoConfirmadoEm` e aparece somada no painel. O WhatsApp não permite conferir quem de fato entrou.

## 24/12/2026 · Mensagem para quem voltou

- Quem já teve acesso (3 dias grátis ou assinatura anterior) e contrata não recebe mais as boas-vindas comuns: recebe "Que bom que você voltou" no e-mail da compra, na tela de pagamento confirmado e no aviso do aplicativo.
- Novo gatilho de automação "Voltou e contratou". Os gatilhos de boas-vindas passam a valer só para a primeira contratação.

## 24/12/2026 · Período grátis de 3 dias

- Página `/gratis` e endereço gratuito.365todosantodia.com.br (redireciona para ela). O dia da entrada é o dia 1; no quarto dia o conteúdo fecha e aparece "Quero contratar". Uma vez por conta e por celular (`POST /api/gratis`).
- O período é uma assinatura no plano interno "Período grátis" (fora de venda). Só abre o que estiver marcado para ele em Admin > Planos; e-book nunca abre e nada é guardado no aparelho. A regra vale na tela, no servidor e no banco.
- Contratar durante o grátis vale na hora. Quem está no grátis não conta como assinatura ativa nem recebe aviso de vencimento.
- Painel: botão "Período grátis" em Todos os assinantes, com quem está nos 3 dias, quem terminou e quem contratou depois.
- Áudio de boas-vindas em primeiro lugar na tela Hoje, todos os dias, para todos. Escolhido no cadastro do conteúdo.
- Correção: o último dia de qualquer assinatura vale até o fim do dia em Recife, e as datas sem hora aparecem no dia certo.
- Migrações 20261224000000 (antes da publicação) e 20261224010000 (depois da publicação).

## 23/12/2026 · Exclusão definitiva no banco

- Excluir uma conta passa a apagar o login e todos os dados da pessoa no banco, numa transação só (`excluir_conta`, migração 20261223193000). Cobranças não pagas também saem. Pagamentos confirmados ficam sem ligação com a pessoa (`pagamentos.assinante_id` aceita vazio) e a auditoria perde só o vínculo, sem mudar o registro.
- A confirmação de exclusão ficou simples: "Excluir este usuário?", com Sim e Cancelar. Saíram o motivo e o e-mail digitado. Continua só para o ADM Master, e a conta Master segue protegida.

## 23/12/2026 · Editar na tela Usuários

- Botão Editar ao lado de cada conta, para corrigir nome e celular. O e-mail de entrada do assinante continua sendo trocado só pela própria pessoa.

## 23/12/2026 · Gestão de usuários em uma tela só

- `/master/usuarios` reúne assinantes e equipe, cada pessoa uma vez, com suspender, liberar, excluir e atalho para mudar plano ou função. Nova rota `/api/governanca/usuarios/[id]`, exclusiva do ADM Master, com motivo e auditoria. Contas Master e a própria conta são protegidas.
- Em Gestão de acessos ficam só os assinantes; a equipe sai da lista (salvo quem contratou um plano) e um aviso leva o ADM Master a Usuários.
- Excluir pede o e-mail digitado e não tem volta: apaga dados pessoais, diário e planner, libera o e-mail e preserva pagamentos e auditoria. A conta sai de listas, indicadores e automações.
- Correção: suspender, editar e mudar a função de um administrador falhava, porque o aplicativo envia POST e a rota só aceitava PATCH. As permissões individuais passam a ser gravadas e os nomes reais aparecem no lugar do começo do e-mail. Suspender um administrador bloqueia também a entrada no aplicativo.

## 23/12/2026 · Avisos de demonstração e renovação automática

- Saíram os avisos de demonstração do cadastro, do cancelamento, do comprovante, do pedido de ajuda e do pedido de exclusão, porque essas funções já são reais.
- Renovação automática escondida do assinante (`RENOVACAO_AUTOMATICA_DISPONIVEL` em `src/config/comercial.ts`): o botão gravava a escolha, mas nenhuma cobrança era criada. Os textos dizem que o plano não renova sozinho.

## 23/12/2026 · Termos de uso e política de privacidade oficiais

- As telas de termos e de privacidade, também no cadastro, mostram o texto oficial (versão 1), igual ao da página de vendas, no lugar do texto de demonstração (`src/features/legal/documentos.ts`). Novos aceites gravam a versão 1.
- Fornecedores não são citados pelo nome, só o tipo de empresa (decisão da responsável).

## 23/12/2026 · Fotografias nas capas

- Conteúdos, jornadas e áreas do Explorar sem capa própria passam a mostrar uma fotografia por tema (`src/features/conteudos/capas.ts`, arquivos em `public/capas`). Oração da manhã com amanhecer, Oração da noite com entardecer, e-books com o nome sobre a foto. A capa escolhida na administração continua vencendo.
- Fotografias Creative Commons (BY-SA), com crédito em Perfil, Segurança e privacidade, "Créditos das fotografias".

## 22/12/2026 · Venda não trava quando o Asaas barra o split

- O repasse da FloxHub continua sendo enviado em toda cobrança. Se o Asaas recusar somente por split bloqueado ou carteira não autorizada, a cobrança é criada sem ele e o valor devido fica na auditoria do ADM Master (`repasse_devido`), para acerto à parte; só é dívida se a venda for paga e o último evento do pagamento for esse (`repasse_devido_anulado` cancela a anotação). Qualquer outra recusa continua parando a cobrança. Quando o Asaas liberar, o repasse volta sozinho.

## 22/12/2026 · Compra direta na página de vendas

- Nova via de compra sem cadastro prévio: a página de vendas chama `/api/pagamentos/site` (pedido), `/oferta` (valores) e `/situacao` (confirmação). Preço, cupom, parcelas e repasse são decididos no servidor, com as mesmas regras do checkout do app, que continua igual.
- O pedido fica em `pedidos_site`, sem CPF e sem cartão. Conta, pagamento e assinatura só nascem com a confirmação do Asaas, pelo webhook ou pela conferência direta feita pela página de obrigado. Pedidos não pagos são apagados depois de 30 dias.
- E-mail "Acesse sua compra", com botão para criar a senha, enviado pelo Supabase como contato@ (modelo "Magic link", cópia em `supabase/modelos-email/`). Se o envio falhar, o acesso continua liberado e a página tenta de novo.
- Proteções: limite por origem e por e-mail, campo escondido para robôs, CORS da página restrito a essas rotas. A busca de conta por e-mail deixou de tratar `_` e `%` como curinga, também na liberação pelos links de pagamento.

## 22/12/2026 · Conferência do repasse em compra parcelada paga à vista

- O Asaas exige que o checkout parcelado também aceite pagamento à vista. Quando isso acontece, o servidor confere se a FloxHub recebe os R$ 45,00 por mês inteiros, corrige a cobrança se faltar e registra na auditoria (`repasse_corrigido` ou `repasse_divergente`). A liberação do acesso não depende disso.

## 22/12/2026 · Cartão parcelado aceito pelo Asaas

- O Checkout parcelado envia `DETACHED` e `INSTALLMENT` juntos. O Asaas recusava `INSTALLMENT` sozinho, com erro 400. A página do Asaas volta a mostrar também o pagamento à vista, pelo mesmo valor total.

## 22/12/2026 · Cartão já vem no parcelamento anunciado

- No cartão, a escolha de parcelas começa no máximo do plano (3x no Trimestral, 12x no Anual), como na página de vendas. A pessoa ainda pode escolher menos parcelas ou à vista.

## 22/12/2026 · Proteção da conta e dos textos

- O perfil e a situação da conta só mudam pelo servidor, e o cadastro não aceita mais perfil enviado pelo navegador (migração `20261222230500_protecao_perfil_conta.sql`).
- Conteúdo com texto, roteiro ou checklist só chega à equipe e a quem tem acesso vigente ao plano, com a mesma regra da tela (migração `20261222231000_protecao_textos.sql`). Quem não assina deixa de ver esses itens na lista.
- As duas migrações foram aplicadas em produção em 22/12/2026, com autorização da responsável.

## 22/12/2026 · Motivo da recusa do Asaas na auditoria

- Quando o Asaas recusa uma operação de pagamento, a auditoria do ADM Master guarda o código e o motivo, sem e-mail, documento ou telefone. Antes o motivo se perdia. A mensagem ao assinante não muda.

## 22/12/2026 · Conferência da conta que emite as cobranças

- O processamento da fila, a cada 15 minutos, informa só ao agendador os 4 últimos caracteres da carteira do Asaas que emite as cobranças. Serve para confirmar de quem é a conta antes de ligar o repasse. A chave e o identificador completo não saem do servidor.

## 22/12/2026 · Fechamento da Stella Domus

- Distribuição financeira (B40) ganhou o fechamento, no total, por mês e por venda: valor da venda, parte da FloxHub, taxa do Asaas, imposto e o que sobra para a Stella Domus. É só consulta: nada é retido. Reembolso, estorno e contestação ficam fora da soma, com aviso.
- Decisão da responsável: todas as taxas e o imposto (6% sobre o valor total da venda) são da Stella Domus; a FloxHub recebe os R$ 45,00 por mês sem desconto.
- A regra de split ganhou o custo da nota fiscal por venda, editável pelo ADM Master ao lado do imposto, que só aparece no fechamento quando maior que zero. A emissão automática da nota ainda não existe: o interruptor da regra só guarda a preferência.
- O webhook guarda em `conciliacao_registros` a taxa real de cada parcela (`value` menos `netValue`). Até ela chegar, a tela mostra a estimativa, identificada como estimada, pelas taxas da conta.
- A estimativa do cartão usa a faixa do número de parcelas e cobra a parte fixa uma vez por venda. A conferência diária comparava centavos com reais e foi corrigida.

## 22/12/2026 · Gestão grava, e-mail de entrada e exclusão pelo ADM Master

Decisões da responsável sobre a lista de ações por perfil.

- Cupons, etiquetas, segmentos, observações, automações, modelos, canais, análises e execuções passam a ser gravados pelo servidor (`servidor/lib/escritaColecoes.ts`), com a permissão de cada ação. Antes o banco só aceitava o ADM Master. Autoria e situação anterior vêm do servidor; histórico não é alterado.
- Liberar, suspender e ajustar acesso muda a assinatura de verdade (`servidor/lib/acessoExcepcional.ts`). Antes só guardava o pedido e terminava em erro, para qualquer perfil.
- Trocar o e-mail em Editar meus dados troca também o e-mail de entrada, com a senha atual conferida no servidor. Só a própria pessoa troca. O nome da equipe passa a ser salvo.
- Só o ADM Master exclui conteúdo ou jornada já publicados, com confirmação na tela. A regra é revalidada no servidor. Vínculos ativos continuam impedindo a exclusão.

## 22/12/2026 · Repasse da FloxHub por mês contratado

- O repasse da FloxHub passou a ser o valor por mês da regra vigente vezes os meses contratados (`servidor/lib/repasse.ts`). Antes ia só o valor fixo salvo, sem os meses. No Checkout, o parcelado usa `totalFixedValue` e o à vista `fixedValue`, e a página do Asaas oferece só a forma escolhida no app.
- O servidor não envia repasse para a própria conta emissora, que faria o Asaas recusar a venda: a venda segue e o registro técnico `venda_sem_repasse` traz o motivo.

## 22/12/2026 · Preços do app iguais aos da página de vendas

- Autorizado pela responsável: Trimestral 3x R$ 109,90, Anual 12x R$ 99 ou R$ 1.097 à vista no PIX, cupom 365AGORA no Trimestral e R$ 1.000 no PIX do Anual para as 10 primeiras.
- Cupom ganhou a opção "Aplicar sozinho no PIX": o servidor escolhe a melhor oferta válida, a tela mostra o valor antes de confirmar e ela não vale no cartão. Vagas e vigência são geridas em Cupons.
- O limite por pessoa conta só compras confirmadas, e pedido abandonado deixa de segurar a vaga do cupom (PIX ao expirar, cartão após 24 horas).

## 22/12/2026 · Convite para o grupo do WhatsApp após a compra

- A tela de pagamento confirmado (`/app/checkout/:pedidoId/resultado`) mostra o cartão "Entre no grupo do 365" com o botão "Entrar no grupo do WhatsApp", que abre o grupo oficial de assinantes. O endereço fica em `src/config/comunidade.ts`. Teste em `src/pages/assinante/prompt08.test.tsx`.

## 22/12/2026 · Sessão e link depois de criar a senha

- Criar ou trocar a senha pelo link encerrava a sessão no Supabase, mas a tela continuava como conectada: áudio, pausa diária, humor e dados da conta eram recusados até a pessoa entrar de novo. Agora a tela também sai da conta e leva para Entrar.
- Sem sessão, o app diz que a sessão terminou e pede para entrar de novo, em vez de dizer que a ação não está liberada.
- O link de criar senha aceita `token_hash`, conferido só ao salvar: funciona em qualquer aparelho. O e-mail de compra já usa esse formato; o e-mail do Supabase depende do modelo Reset password apontar para `{{ .RedirectTo }}?token_hash={{ .TokenHash }}`.

## 22/12/2026 · Reembolso pela gestão e saque só do ADM Master

- `/api/financeiro/dados` deixou de ser exclusivo do ADM Master: o administrador lê só as seções que as telas liberadas a ele usam (`servidor/lib/leituraFinanceira.ts`), com a permissão conferida no servidor. Leitura completa, gateway e histórico do split seguem só do Master, e a carteira da FloxHub nunca sai para outro perfil.
- O histórico de reembolso passou a ser gravado pelo servidor (`reembolso_historico`), para a decisão de quem não é Master não terminar em erro.
- Decisão da responsável: a função Gestão completa 365 aprova reembolso e não pede saque. As rotas de escrita de saque continuam exclusivas do ADM Master.

## 22/12/2026 · Endereço oficial do aplicativo

- `ORIGEM_PERMITIDA` passou a aceitar vários endereços separados por vírgula, para app.365todosantodia.com.br e 365todosantodia.pages.dev funcionarem juntos. O primeiro é o oficial, usado nos links de e-mail e nos retornos do checkout.
- O `Access-Control-Allow-Origin` passou a ser definido em `servidor/proxy.ts`, conforme a origem da chamada. Origem fora da lista nunca é devolvida.
- 365todosantodia.pages.dev segue sempre aceito no CORS, mesmo quando a variável traz só o endereço oficial.

## 22/12/2026 · Página de vendas volta ao repositório próprio

- A `pagina-vendas-365/` saiu deste repositório e foi migrada para o repositório FloxHubTec/nova-pagina-365-todo-santo-dia, que a Cloudflare Pages já publica em lancamento.365todosantodia.com.br. Fonte única de novo, sem cópia duplicada.
- A versão publicada leva os botões de plano ao cadastro do app (`https://app.365todosantodia.com.br/cadastro`) e não tem mais o modal de checkout nem a `criar-senha.html`.

## 21/12/2026 · Cupom de desconto no checkout

- O checkout do app passou a aceitar cupom em `/app/checkout/:planoId`: a prévia vem de `POST /api/pagamentos/cupom` (autenticado) e o navegador envia só o código. Desconto, valor final e limites (ativo, vigência, plano elegível, usos totais e por pessoa) são decididos no servidor em `servidor/lib/cupom.ts` e revalidados por `pagamento_iniciar`, que também recusa desconto abaixo da regra do split. O pagamento guarda `cupomCodigo` e `cupomDescontoCentavos` nas condições e a cobrança usa o valor com desconto. Teste em `servidor/lib/cupom.test.ts`.
- A tela de Cupons do ADM passou a mostrar os usos reais de cada cupom.

## 21/12/2026 · Página de vendas integrada ao repositório

- `pagina-vendas-365/` absorvida neste repositório (o clone do repositório `nova-pagina-365-todo-santo-dia` perdeu o `.git` interno). A publicação continua na Cloudflare Pages, em lancamento.365todosantodia.com.br, agora conectada a este repositório com root `pagina-vendas-365`.
- `criar-senha.html` removida, junto da regra `/senha` do `_redirects`: o e-mail de compra já leva ao `/redefinir-senha` do app, pela `ORIGEM_PERMITIDA`.
- Rodapé da página de vendas com links para Termos de uso e Política de privacidade do app.

## 21/12/2026 · Histórico de migrações reconciliado e fila processada pelo Supabase Cron

- Reconciliado o histórico de migrações: as 8 migrações locais sem registro (`documento_pagador`, `clientes_gateway`, `gateway_link`, `regra_parametros`, `desempenho_consultas`, `manutencao_base`, `manutencao_contas_teste` e `evangelho_assinatura`) já estavam aplicadas na produção. Cada efeito foi conferido no esquema real e só o registro foi completado em `supabase_migrations.schema_migrations` (38 versões), sem reaplicar SQL.
- Extensões `pg_cron` (1.6.4) e `pg_net` (0.20.4) habilitadas no projeto Supabase. A URL do servidor e o `SERVICO_AGENDADOR_TOKEN` ficaram no Vault (`servidor_url`, `servico_agendador_token`).
- Job `365-processar-fila` (`*/15 * * * *`) chama `POST /api/automacoes/processar` a cada 15 minutos, esvaziando a fila de mensagens fora da rodada diária da Vercel. Chamada de teste: HTTP 200.

## 21/12/2026 · Pergunta do Diário automática todos os dias

- A pergunta do dia no modo real lia uma coleção que o painel não grava e sempre escolhia a primeira. Agora o servidor entrega as perguntas publicadas (`/api/editorial/diario`, só publicado, com a chave de serviço) e o app escolhe pela mesma regra da demonstração (`escolherPergunta`): data específica, programação, jornada, temática e rodízio das atemporais, voltando à mais antiga quando todas já saíram. Modelos e categorias de meta do Planner vêm pelo mesmo caminho.
- Conta institucional sem titular (Master) passa a ver a pergunta do dia, sem gravar nada.
- 60 perguntas atemporais do Padre Alex em 6 categorias cadastradas (fonte em `conteudos/perguntas-do-diario.md` nos arquivos do projeto).

## 21/12/2026 · Liberação automática de compras da página de vendas

- `servidor/lib/liberacaoCompra.ts`: pagamento confirmado no Asaas sem cobrança do app (links da página de vendas) cria a conta pelo e-mail do cliente (ou reaproveita a existente), escolhe o plano pelo total pago (Mensal, Trimestral ou Anual, aceitando cupom e Pix), grava o pagamento com o id do Asaas como chave única, ativa ou renova a assinatura pela regra do checkout e envia o e-mail "Seu acesso está liberado" com link para criar a senha (Resend; sem Resend, e-mail padrão do Supabase). Parcelas seguintes não estendem o acesso. Ligado em `servidor/lib/webhooks.ts`. Teste em `liberacaoCompra.test.ts`.
- Dados (sem código): Oração da manhã e da noite marcadas com a prática correspondente; 22 áudios de Bem estar marcados para o áudio do dia da tela Hoje.


## 21/12/2026 · Aviso da Homilia dominical

- Novo gatilho `homilia_dominical`: todo domingo às 08:00 (Recife), para quem tem acesso aos conteúdos, abre `/app/espiritualidade/homilia`. O aviso não sai depois do domingo nem para quem perdeu o acesso. Nova categoria "Homilia dominical" em Preferências de notificações. Modelo e automação de exemplo na demonstração; em produção a automação é criada e ativada no painel de Comunicações. Teste em `prompt11.relacionamento.test.ts`.
## 20/12/2026 · Evangelho do dia alimentado pela liturgia da Canção Nova

- Decisão da responsável: o Evangelho do dia é importado da liturgia diária da Canção Nova (liturgia.cancaonova.com) e exibido no próprio app, com o crédito "Liturgia diária Canção Nova".
- `servidor/lib/liturgia.ts`: lê o calendário da página, abre o dia, extrai título litúrgico, referência e texto do Evangelho (sem números de versículo e sem travessões) e grava em `evangelhos`, preservando reflexão e áudio cadastrados. Nova etapa `liturgia` na rodada diária do agendador, para hoje e os próximos 6 dias. Teste em `servidor/lib/liturgia.test.ts`.
- Admin Editorial: novo Evangelho já vem com a fonte preenchida.
- Assinatura: nova coluna `evangelhos.autor_id` (migração `20261220220000_evangelho_assinatura.sql`). O app mostra o Evangelho assinado pelo autor escolhido e a fonte como "Referência". A importação assina com `EVANGELHO_AUTOR_ID` ou, sem ele, com o autor "Padre Alex". Campo "Assinatura do Evangelho" no Admin.
- Homilia dominical (A21H): nova entrada em Minha Espiritualidade e rota `/app/espiritualidade/homilia` (e `/:data`). A homilia é a reflexão do Evangelho de domingo, assinada pelo autor (Padre Alex), com o histórico dos domingos anteriores. Novo `listarHomilias` no contrato de conteúdos (mock e Supabase). No Admin, o campo de reflexão de um domingo se chama "Homilia dominical". Notificação de domingo fica pendente.

## 20/12/2026 · Arquivos protegidos passam a tocar e abrir

- Correção: arquivos enviados pelo painel ficam na pasta protegida e o app usava o caminho interno como endereço, então nenhum áudio, vídeo ou PDF enviado tocava ou abria. Agora o app pede o link temporário em `/api/midias/url-assinada` (que confere conta, publicação e plano) antes de tocar ou abrir, no player de áudio, no vídeo, no leitor de PDF e nas prévias do painel. Arquivos com endereço público (demonstração) seguem como estão. Novo `urlDoArquivo` no contrato de conteúdos, serviço `origemDoArquivo` e hook `useOrigemArquivo`. Teste em `src/services/origemArquivo.test.ts`.
- Automação dos áudios: autor gravado em cada conteúdo (`AUDIOS_AUTOR_ID`), descrição curta tirada do roteiro e jornada dos primeiros 30 dias (prefixo `JD`) como etapas de coleção.

## 20/12/2026 · Automação de produção dos áudios

- Novo `scripts/audios/produzir-audios.mjs` com os comandos `estimar`, `gerar` e `publicar`: lê os roteiros em Markdown, gera a narração na ElevenLabs, aplica a trilha (entra 3 s antes, sai 4 s depois, a -24 dB e abaixando durante a fala), padroniza em -16 LUFS e cadastra mídia e conteúdo como rascunho pelas rotas do servidor. Modo `--simular` para testar sem crédito. Instruções em `scripts/audios/LEIA-ME.md` (DT-137).
- Testes em `scripts/audios/roteiros.test.mjs` (`npm run test:audios`). `producao-audios/` no `.gitignore`.

## 19/12/2026 · E-mail na fila das automações e segredos do agendador

- O canal de e-mail passou a ser processado na fila das automações. No aplicativo, um item de e-mail agora fica pendente com os valores das variáveis do modelo (`evento.email`) em vez de terminar em simulação; o servidor (`servidor/lib/automacoes.ts`) lê o modelo guardado em `dados_administrativos`, renderiza assunto e texto com esses valores e envia pelo Resend. Sem credenciais, o item continua pendente; com modelo inativo ou destinatário sem e-mail válido, falha com motivo.
- `servidor/lib/emailModelos.ts` ganhou `renderizarComValores` e `lerModeloEmailDaFila`, com testes.
- Valores locais de `SERVICO_AGENDADOR_TOKEN` e `CRON_SECRET` criados em `servidor/.env.local` (ignorado pelo Git), com orientação de geração em `servidor/.env.example` e em `docs/DEPLOY_VERCEL.md`. O cron já estava configurado em `servidor/vercel.json` (diário às 03:00 UTC); faltavam os segredos.

## 19/12/2026 · Links das mensagens pela origem do aplicativo

- Os exemplos da variável `{{link}}` e o link real montado nas automações deixaram de usar o domínio fixo `365todosantodia.com.br`. No navegador, a base passou a ser `window.location.origin` (`origemAplicativo` em `src/config/ambiente.ts`); no servidor, `ORIGEM_PERMITIDA`, lida por `origemPermitida()` em `servidor/lib/cors.ts` e usada em `servidor/lib/exemplosVariaveis.ts`.
- `DOMINIO_LINKS` foi removido de `src/config/gatilhos.ts`. Sem navegador (testes em Node), o link de exemplo cai no domínio público de produção.
- Novo teste em `servidor/lib/exemplosVariaveis.test.ts` confere que o link de exemplo acompanha a origem configurada.

## 19/12/2026 · Envio de e-mail de teste em Canais de comunicação

- Na aba E-mail de Canais de comunicação (`/master/integracoes/comunicacao`), a seção Modelos de e-mail lista os modelos do canal e cada um tem a ação "Enviar teste". O formulário mostra assunto, grupo e prévia com valores de exemplo, pede o e-mail de destino (já preenchido com o de quem está logado) e envia pelo Resend.
- Nova rota `POST /api/integracoes/email/teste`, com autorização de ADM Master, permissão `integracoes/gerenciar`, limite de taxa e auditoria sem o endereço de destino. O servidor lê o modelo guardado e renderiza as variáveis com valores de exemplo próprios: nada digitado no navegador entra na mensagem.
- `servidor/lib/emailModelos.ts` concentra a validação do destino, a renderização dos exemplos e a leitura do modelo, com testes em `emailModelos.test.ts`. Os exemplos das variáveis passaram para `servidor/lib/exemplosVariaveis.ts`, compartilhados com os modelos do WhatsApp.
- O envio pelo Resend passou a usar o assunto do pedido (antes usava sempre o assunto padrão) e mantém as quebras de linha no HTML.
- No aplicativo, o contrato `IntegracoesRepository` ganhou `enviarTesteEmail`; a demonstração devolve o aviso de que nenhum e-mail é enviado.

## 19/12/2026 · Canais de comunicação separados por aba

- Em Canais de comunicação (`/master/integracoes/comunicacao`), cada aba passou a reunir só o conteúdo do seu canal. WhatsApp: credenciais, webhook da Meta com eventos, modelos do WhatsApp e requisitos do canal, incluindo a nota da janela de 24 horas. E-mail: credenciais e requisitos do canal. Antes, webhook, modelos e requisitos dos dois canais apareciam juntos abaixo das abas, em qualquer uma delas.
- O `EditorCredenciais` ganhou a propriedade opcional `extras`, que recebe conteúdo por chave de serviço e o mostra dentro do painel da aba. A tela Integrações (C11) não muda.
- Teste da C13 atualizado para conferir que o conteúdo do WhatsApp sai da tela ao abrir a aba E-mail, e o contrário.

## 19/12/2026 · Situação dos modelos do WhatsApp na lista

- Em Modelos de mensagem (`/admin/automacoes/modelos`), cada modelo do WhatsApp já enviado ganhou a ação "Verificar na Meta" (ADM Master). A consulta é feita agora na conta comercial, pelo nome e idioma, e a tela mostra situação, qualidade, categoria, última atualização e o motivo da recusa, com o atalho para abrir o modelo. O modelo local recebe só o que a Meta controla (situação, qualidade, motivo, identificador e data), com versão e auditoria.
- Nova rota `POST /api/integracoes/whatsapp/modelos/status`, com permissão `integracoes/gerenciar`, limite de taxa e auditoria sem token. A Meta é lida por `GET /{waba_id}/message_templates?name=...`, sem tabela nova.
- Um modelo recusado pode ser corrigido e reenviado pelo editor ("Corrigir e reenviar"): o servidor confere na Meta que ele está mesmo recusado antes de editar `POST /{id_do_template}` (nome e idioma não mudam), e a Meta analisa de novo. Modelo aprovado ou em análise não é reenviado.

## 19/12/2026 · Envio de modelos do WhatsApp para a Meta

- O editor de modelo de mensagem (`/admin/automacoes/modelos/:id`) ganhou o botão "Enviar para a Meta" nos modelos do canal WhatsApp que ainda não foram enviados. O servidor lê o modelo guardado, confere de novo canal, limites, variáveis autorizadas, botões e categoria, monta os componentes oficiais (cabeçalho, corpo, rodapé e botões, com exemplos das variáveis) e chama `POST /{api_version}/{waba_id}/message_templates`. A Meta analisa o conteúdo antes de aprovar.
- Nova rota `POST /api/integracoes/whatsapp/modelos/criar`, com autorização de ADM Master, permissão `integracoes/gerenciar`, limite de taxa e evento de auditoria sem token nem telefone. O adaptador Supabase chama a rota; o de demonstração devolve o aviso de que nada sai do aparelho.
- Quando a Meta aceita, o modelo local recebe o identificador e a situação "Em análise" pelo `salvarModelo`, mantendo o histórico de versões. O botão some e a situação é atualizada pela sincronização em Canais de comunicação.
- O envio usa o texto salvo: o editor desabilita o botão enquanto houver alterações não salvas. Cabeçalho de texto, rodapé e botões de resposta rápida, URL e telefone entram no payload; a categoria Autenticação fica de fora porque tem estrutura própria.

## 19/12/2026 · Sincronização dos modelos do WhatsApp com a WABA

- Em Canais de comunicação (`/master/integracoes/comunicacao`), a seção Modelos do WhatsApp ganhou o botão "Sincronizar com a Meta". Com as credenciais do cofre, o servidor consulta `GET /{api_version}/{waba_id}/message_templates` (até 5 páginas de 100) e devolve nome, idioma, categoria, situação, qualidade, componentes e parâmetros. O token nunca sai do servidor.
- A sincronização atualiza nos modelos locais só o que a Meta controla: situação, qualidade, identificador do modelo, motivo da recusa e data. O texto local não é sobrescrito; quando difere do aprovado na Meta, a tela avisa para revisão. Templates que existem só na WABA são listados, nunca criados automaticamente.
- Nova rota `POST /api/integracoes/whatsapp/modelos`, com autorização de ADM Master, permissão `integracoes/gerenciar`, limite de taxa e evento de auditoria com contagens. Nenhuma migração nova: a Meta é consultada a cada clique.
- Regras puras de casamento e comparação em `src/utils/relacionamento.ts`, leitura da Meta em `servidor/lib/whatsappModelos.ts`. Testes em `servidor/lib/whatsappModelos.test.ts` e `src/utils/sincronizacaoModelosMeta.test.ts`, com o fluxo da tela coberto em `src/services/integracoes.test.ts` e `src/routes/prompt14.telas.test.tsx`.
- A lista de modelos do WhatsApp ganhou a ação "Enviar teste": escolhe-se uma assinante, o modelo aparece com valores de exemplo e a mensagem sai na hora pelo telefone do cadastro, sem entrar na fila das automações. A rota `POST /api/integracoes/whatsapp/teste` (ADM Master, permissão `integracoes/gerenciar`, limite de taxa e auditoria) lê o modelo guardado e só envia se ele estiver ativo e aprovado na Meta; os parâmetros são montados no servidor com valores de exemplo, nunca com texto digitado no navegador. Sem telefone válido, a resposta explica o motivo; a recusa da Meta volta como mensagem segura, sem detalhe do provedor.
- Cada template listado sem modelo local ganhou a ação "Trazer para o aplicativo": escolhe nome e grupo, liga cada parâmetro (`{{1}}` ou nomeado) a uma variável autorizada, confere a prévia e cria o modelo local em rascunho, com situação, qualidade, identificador, motivo da recusa e data vindos da Meta. O mesmo template atualiza o mesmo modelo (sem duplicar) e, depois de ativado em Modelos de mensagem, ele aparece no seletor do editor de automação. No formato nomeado da Meta, a variável precisa ter o mesmo nome do parâmetro, porque é esse nome que o envio manda de volta; sem isso, a importação é recusada com explicação.

## 18/12/2026 · Desempenho das telas administrativas e do aplicativo

- As leituras da interface passaram a usar cache (TanStack Query, DT-132) dentro do mesmo `useConsulta`: voltar a uma tela reaproveita o que já veio, duas leituras iguais viram uma requisição só, e ao trocar um filtro a lista anterior fica visível até a nova chegar. Depois de cada gravação o cache é invalidado, então a tela reflete a mudança sem recarregar tudo.
- O endpoint `/api/financeiro/dados` passou a aceitar `?secao=` e cada tela pede só o que mostra (regras, beneficiários, saques, gateway, conciliação, histórico). A conciliação era lida duas vezes na mesma chamada; agora uma leitura serve às duas listas.
- As bases compartilhadas (administrativa, governança, financeira e split) são carregadas uma vez por ciclo em vez de uma vez por chamador. Uma tela que pedia administradores e funções fazia duas cargas completas das mesmas tabelas.
- No servidor, a leitura financeira do ADM Master usa `use cache` com `cacheTag('financeiro')` (30 s de validade, 60 s de revalidação, 300 s de expiração) e é invalidada por `revalidateTag` nas escritas financeiras e administrativas (DT-133).
- Migração `20261218090000_desempenho_consultas.sql`, aplicada ao banco do projeto: índices para as colunas que a RLS junta em cada leitura (administradores, funções, permissões e vínculos) e `auth.uid()` dentro de subconsulta nas funções de autorização, como o Supabase recomenda. Os seis índices foram conferidos no banco.
- A abertura do aplicativo deixou de carregar funções administrativas e módulos desativados para o assinante: esses dados só são lidos nos ambientes administrativos (ou numa sessão de suporte).
- O menu dos painéis passou a marcar um único item, o mais específico do endereço aberto: antes, `/admin/financeiro` acendia junto com `/admin/financeiro/saques` e `/admin/financeiro/saques/novo`. O `aria-current="page"` continua num só item e há teste cobrindo isso.
- A SPA passou a falar com a API na mesma origem por padrão: em desenvolvimento o proxy do Vite encaminha `/api` ao servidor Next e, sem `VITE_SERVIDOR_URL`, não há CORS nem preflight. O preflight ganhou `Access-Control-Max-Age` de um dia, para o navegador não repetir o `OPTIONS` a cada chamada.
- As leituras do Supabase que alimentam governança e administração (coleções de `dados_administrativos` e tabelas como funções e permissões) passaram a ser compartilhadas em cache curto, com invalidação nas gravações: a mesma seção não é baixada várias vezes na mesma navegação.
- A rota financeira do servidor devolve `Server-Timing` (autorização, leitura e total) e registra o tempo no log, separando no DevTools o tempo do servidor do tempo de renderização.
- A conciliação do modo real passou a traduzir cada linha para o formato do domínio: registro externo por parcela, ligado ao pagamento interno por `pagamentos_gateway`, e ocorrência só de estorno ou chargeback, ligada ao assinante. Antes, a mesma linha crua era devolvida como os dois formatos e não casava com nenhuma venda.
- `useConsulta` passa o sinal de cancelamento para a busca, e `chamarServidor`/`enviarArquivo` aceitam `AbortSignal`. Leituras compartilhadas em cache não são canceladas por um consumidor, o que derrubaria a busca de outro; o resultado atrasado continua descartado.
- A origem permitida no CORS passou a ser normalizada, sem a barra do fim: com `ORIGEM_PERMITIDA=https://365todosantodia.pages.dev/`, o navegador recusava todas as chamadas à API, porque compara a origem exata (`https://365todosantodia.pages.dev`).
- A suíte de testes passou a rodar com no máximo 2 workers (a máquina tem 2 processadores lógicos), 20 s por teste, 8 s de espera do Testing Library e sem repetição de consultas que falham. Antes, dezenas de workers disputavam CPU e produziam falhas por atraso, não por erro. Na repetição, as falhas caíram de 29 para 11 (975 de 986 testes aprovados, em cerca de 11 minutos), e cada arquivo restante passa quando roda isolado.
- Testes: a base `prompt13.split` passou a usar versões numéricas da regra, como a interface e o banco exigem, e o teste da tela de novo conteúdo passou a esperar o identificador UUID real.
- O ADM Master ganhou a seção Manutenção da base dentro de `/master/configuracoes`: bloquear contas `@exemplo.test` e reiniciar a base mantendo só a conta Master. A rota `/api/master/manutencao` refaz a autorização no servidor, exige motivo e, no reinício, o e-mail do Master digitado de novo. A limpeza bloqueia em vez de excluir: o Auth bane a conta e o perfil é suspenso, porque a exclusão é recusada pelo gatilho de auditoria imutável (as contas já estavam banidas e suspensas). A função SQL `reiniciar_base` (migração `20261218120000_manutencao_base.sql`) é transacional: guarda a conta Master, limpa o esquema public, apaga as demais contas do Auth e restaura o Master; se qualquer passo falhar, nada é apagado. Arquivos do Storage não são removidos por ela. A leitura e o bloqueio das contas de teste usam `contas_de_teste` e `bloquear_contas_de_teste` (migração `20261218130000_manutencao_contas_teste.sql`), porque `auth.admin.listUsers` responde erro 500 em produção.

- A leitura das operações administrativas passou a normalizar os dois formatos gravados: os registros novos trazem `autor` e `modulo`, os antigos tinham só `por` (nome ou e-mail). A rota `/api/auditoria` passou a gravar os dois campos novos, e a ficha do administrador voltou a listar as operações recentes, casando pelo identificador ou, nos registros antigos, pelo e-mail. Antes, a ausência de `autor` quebrava a página do administrador.
- A semente de referência voltou ao banco de produção depois do reinício: funções Coordenação 365, Editorial e Relacionamento, com 60 permissões, e a função Coordenação 365 atribuída à Carla. O Master manteve a própria ficha.
- Beneficiários restaurados no banco de produção (`floxhub` e `casa365`), com Wallet ID pendente para preenchimento na ficha, e a rota `/master/financeiro/beneficiarios` ganhou o cadastro da empresa que falta (só as duas do modelo, sem duplicar). Depois de criar, Wallet ID, CNPJ, conta e credenciais são preenchidos na ficha. Nenhuma regra do split foi inventada: a tabela de versões está vazia e a primeira pode ser criada em `/master/financeiro/regras`.
- O Asaas ganhou a escolha explícita de ambiente em `/master/integracoes`: Sandbox (`https://api-sandbox.asaas.com/v3`) ou Produção (`https://api.asaas.com/v3`), com o aviso de que cada ambiente tem conta e chave próprias. Trocar de ambiente exige informar a chave nova na mesma ação. O ambiente continua sendo deduzido da URL guardada no cofre, então o servidor não mudou.
- A tela Pagamentos (`/master/integracoes/pagamentos`) foi consolidada em Integrações (`/master/integracoes`): credenciais, webhook do gateway, verificação das capacidades do provedor e histórico ficam num só lugar. A rota antiga, os links para ela e os testes correspondentes foram removidos.
- O seletor de ambiente do Asaas agora grava a escolha mesmo quando ela é a opção padrão (antes, escolher Sandbox sem mudar nada não salvava). Trocar um ambiente já configurado continua exigindo a chave de API do novo ambiente.
- O campo "Carteira da FloxHub (wallet ID)" saiu das credenciais do Asaas: essa credencial é da conta que emite as cobranças. A carteira que recebe o split passou a ser lida do cadastro da beneficiária FloxHub em `beneficiarios`, e uma carteira ainda pendente não envia split.
- Na aba do Asaas, o Ambiente da API aparece antes da Chave de API, e a dica da chave mostra o início do valor (`$aact_hmlg_` ou `$aact_prod_`), que identifica o ambiente. O ambiente guardado também aparece por extenso na situação do campo.
- A tela Integrações passou a ter só o cofre de credenciais. Saíram as seções do provedor em avaliação, das capacidades a confirmar, do que será configurado e da tabela de integrações previstas, que não tinham utilidade agora. A configuração do gateway continua guardada no banco e nos serviços, apenas sem tela própria.

## 17/12/2026 · Split para a FloxHub no cartão, Wallet ID e parâmetros da regra

- O Checkout hospedado do cartão agora envia `splits` com o Wallet ID e o valor fixo da FloxHub, lidos do servidor (cofre), como o PIX já fazia. O restante líquido fica na conta do 365, que cria a cobrança.
- A ficha do beneficiário no ADM Master passou a editar razão social, CNPJ, Wallet ID, chave PIX, conta de destino, contato e situação, com motivo e histórico. O grupo "Beneficiários e Wallet ID" foi movido para o grupo Financeiro do menu Master.
- A regra financeira ganhou parâmetros versionados (`parametros jsonb`, migração `20261217180000_regra_parametros.sql`): imposto da 365 em pontos-base, reserva de reembolso em dias, tabela de tarifas do Asaas e o interruptor de nota fiscal automática.
- O imposto (6% por padrão na nova versão) é descontado só da parte do 365, no detalhe da venda, no simulador e nos lançamentos da carteira.
- A reserva de 7 dias a partir da compra bloqueia o repasse para saque até a data de liberação; a carteira mostra "Reservado por prazo" e o extrato ganhou o status `reservado`.
- Tarifas reais do Asaas registradas a partir do MCP (`/v3/myAccount/fees/`): PIX R$ 1,99, cartão R$ 0,49 + 2,99% à vista (faixas até 21x), nota fiscal R$ 0,49, transferência PIX R$ 2 e TED R$ 5. A tabela fica guardada na versão da regra; a emissão de nota fiscal ainda não é executada.
- As faixas do cartão (2,99% à vista, 3,49% em 2 a 6x, 3,99% em 7 a 12x e 4,29% em 13 a 21x) passaram a valer no cálculo quando os parâmetros as trazem, em vez do percentual único somado ao adicional de parcelamento.
- A migração `regra_parametros` foi aplicada ao banco do projeto, corrigindo o erro 500 ao salvar uma nova versão de regra.
- A versão da regra passou a ser numérica na interface, alinhada à coluna inteira do banco; a comparação entre a versão guardada na venda e a regra aceita número ou texto. Antes, um nome como `demonstracao-2` virava `NaN` e derrubava a gravação com 500.
- O banco do projeto estava sem os dados financeiros iniciais. Foram criadas as beneficiárias `floxhub` e `casa365` e a versão 1 da regra (R$ 45,00/mês, tarifas e imposto de 6% da 365, reserva de 7 dias). O Wallet ID da FloxHub ficou pendente para preenchimento na ficha.

## 17/12/2026 · Reembolso automático: estorno no provedor e retorno no app

- A aprovação da equipe na tela de reembolsos agora executa o estorno no Asaas (`POST /payments/{id}/refund`), com valor parcial quando for o caso. No Sandbox, a confirmação simulada (`/sandbox/payment/{id}/refund/confirm`) é feita em seguida, sem passar pelo painel do Asaas.
- O webhook é processado logo após a resposta 200 (`after()` do Next), sem esperar o cron diário. O cron continua como rede de segurança.
- Ao receber `PAYMENT_REFUNDED`, o app marca o pagamento e o gateway como reembolsados e atualiza o pedido de reembolso para aprovado com o estorno concluído. O valor estornado vem de `refundedValue` ou da soma de `payment.refunds`.
- Se o pagamento estornado for o que sustenta a assinatura atual (último efeito aplicado no histórico), a assinatura é cancelada automaticamente com registro `cancelamento_por_estorno`. Pagamentos duplicados ou antigos não afetam a assinatura vigente.
- A conferência sob demanda (`/api/pagamentos/verificar`) também reconhece estorno e contestação, cobrindo evento perdido.
- Eventos presos em `PROCESSING` por mais de uma hora voltam para a fila.
- Reconciliado o cartão já estornado no Sandbox: pagamento e reembolso marcados como concluídos, evento do webhook dado como processado e assinatura mantida (outro pagamento a sustenta).

## 17/12/2026 · Webhook do Asaas aceito e cobrança do cartão reconciliada

- Diagnóstico: a fila do webhook no Asaas estava interrompida e `asaas_eventos` nunca recebeu um evento. A cobrança do cartão `pay_0_4ncfy50evr8kiu` (R$ 300) constava como RECEIVED no provedor, mas o app não a reconheceu.
- O servidor passou a aceitar qualquer evento bem formado do Asaas e a marcar como ignorado o que ainda não interpreta. Recusar eventos desconhecidos contava como falha e interrompia a fila.
- O vínculo do aviso com a cobrança agora tenta o id externo, o `checkoutSession` do pagamento do cartão e o `externalReference` do PIX. O id real da cobrança do Asaas também passa a ser guardado no pagamento, para estornos.
- Pagamento duplicado: se outro pagamento mais novo já foi confirmado, o antigo é marcado como confirmado mas não altera a assinatura; a duplicidade fica registrada no histórico.
- O assinante pode pedir reembolso do próprio pagamento confirmado pelo servidor (`pagamento_reembolso_solicitar`), sem permissão administrativa. O pedido entra em análise com situação controlada pelo servidor.
- Reconciliado o pagamento de cartão do usuário de teste: confirmado no app, sem alterar a assinatura vigente do PIX, com registro de duplicidade. O estorno será pedido pelo próprio assinante na tela.
- A fila do webhook precisa ser reativada no Asaas depois da publicação do servidor.

## 17/12/2026 · Checkout do cartão conferido contra o Sandbox real

- O Checkout do cartão foi testado contra o Sandbox do Asaas com as credenciais do cofre. O contrato só aceita endereços de retorno públicos em HTTPS: `http://localhost:5173` é recusado. O servidor agora avisa que o endereço público não está configurado em vez de devolver erro genérico do provedor.
- `customerData` foi removido: quando enviado, o Asaas exige telefone e endereço completos (rua, número, CEP, bairro). Sem ele, a página hospedada pede esses dados ao pagador, que é o fluxo previsto.
- O link do Checkout agora é o devolvido pelo Asaas (`link`), guardado em `pagamentos_gateway.link` (migração `gateway_link`, aplicada), em vez de uma URL montada por nós.
- `ORIGEM_PERMITIDA` precisa ser o endereço público HTTPS do aplicativo no ambiente do servidor para o pagamento com cartão funcionar.

## 17/12/2026 · Checkout do cartão e simulação no Sandbox

- Corrigido o corpo do Checkout hospedado do Asaas conforme a especificação oficial: sem `customer`, com `customerData` (nome, CPF/CNPJ e e-mail), `imageBase64` obrigatório no item, nome do item com no máximo 30 caracteres, `callback` completo e `externalReference`. Era isso que causava o `FALHA_PROVEDOR` no cartão.
- Nova rota `/api/pagamentos/sandbox`: no ambiente de Sandbox, chama `POST /sandbox/payment/{id}/confirm` do Asaas, que confirma a cobrança e dispara os eventos reais do webhook. Fora do Sandbox o servidor recusa a operação.
- A tela de PIX mostra "Simular pagamento no Sandbox" somente quando o servidor informa que a credencial é de Sandbox.
- Testes do contrato do Checkout e da identificação do ambiente no servidor.

## 17/12/2026 · CPF do pagador, cliente no Asaas e persistência do provedor

- `assinantes` ganhou `cpf_cnpj` (11 ou 14 dígitos), editável em Meus dados com máscara e validação de dígitos verificadores. É dado pessoal: só a própria pessoa lê e o servidor escreve; nunca vai para log ou auditoria. Migração `documento_pagador`.
- O checkout exige o documento no modo real e leva a pessoa a completá-lo; a demonstração segue simulando sem documento.
- Nova tabela `clientes_gateway` (migração `clientes_gateway`), acessível só pelo servidor, guarda o `cus_...` do assinante. O servidor procura o cliente pelo CPF/CNPJ e cria se não existir antes de gerar a cobrança PIX ou o Checkout do cartão.
- O campo de CPF de teste saiu do catálogo de integrações: o documento agora vem do cadastro do próprio assinante.
- C12 Pagamentos: o cartão "Provedor" mostra a seleção atual (não só a salva), a área de registro fica visível para quem pode editar e o valor confirmado pelo servidor permanece na tela depois de salvar.
- `base_url` do Asaas é normalizada para terminar em `/v3` e a falha do provedor passa a guardar status e resposta no log do servidor, sem expor nada ao assinante.
- Corrigida a edição de perfil do assinante no modo real: `perfil_dados` e `perfil_foto` agora aceitam a própria conta, não só administradores.
- As migrações novas ainda precisam ser aplicadas ao projeto Supabase antes de testar a cobrança.

## 17/12/2026 · Checkout do assinante passa pelo servidor

- Corrigido o erro 403 (`permission denied for table pagamentos`) ao assinar um plano no modo Supabase. O navegador não escreve mais direto em `pagamentos`: a nova operação `pagamento_iniciar` de `/api/escrita/conta` confere que o assinante é da própria conta e cria o pedido com a chave de serviço.
- Operação, valor, parcelas e condições congeladas são decididos no servidor a partir do plano gravado no banco (`servidor/lib/checkout.ts`, com testes), nunca pelo preço enviado pelo navegador. Toques repetidos devolvem o mesmo pedido pela chave de idempotência.
- A primeira contratação registra a assinatura como pendente, sem dar acesso antes do pagamento.
- PIX real: `/api/pagamentos/cobranca` agora exige a conta, confere que o pagamento é do próprio assinante, cria a cobrança no Asaas com o valor gravado no banco e devolve o QR Code e o código copia e cola oficiais. A tela deixa de exibir o código demonstrativo no modo real.
- Cartão no modo real: `/api/pagamentos/checkout` cria o Checkout hospedado do Asaas e a SPA redireciona para a página segura do provedor. O número do cartão nunca passa pelo servidor nem pela aplicação.
- Confirmação: o webhook (`PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`, `CHECKOUT_PAID` e eventos de estorno/contestação) atualiza o pagamento e ativa, renova, reativa ou programa a troca de plano uma única vez (`servidor/lib/pagamentoConfirmacao.ts`). A tela de PIX também consulta o provedor sob demanda em `/api/pagamentos/verificar`.
- Corrigido o teste instável de gratidão do PROMPT 07: ele lia o texto do campo de escrita antes da lista recarregar.
- Falta homologar com credenciais reais do Asaas em Sandbox (PD-188).

## 17/12/2026 · Decisões aplicadas: preços, módulos, retenção e aprovação de saque

- PD-135: preços confirmados pela responsável. O marcador ilustrativo saiu dos três planos e das versões vigentes na produção, sem mudar preços nem versões; os avisos só aparecem no modo simulado ou se um plano voltar a ser marcado.
- PD-168: C08 ganhou interruptor por módulo, só para o ADM Master, com motivo, histórico e auditoria. O módulo desativado vence funções e concessões na sessão, no menu, nas rotas e no servidor; o Master nunca é afetado. Dashboard, Suporte e módulos exclusivos do Master não podem ser desligados. A lista é legível por qualquer conta autenticada (migração `modulos_desativados_leitura`), sem dado pessoal.
- PD-167: política de retenção aprovada por categoria, em `src/config/retencao.ts` e exibida em C28. A eliminação automática dos vencidos fica para depois de um ensaio com relatório.
- PD-163: acima de R$ 500,00, o saque real exige segunda aprovação diferente de quem solicitou e de quem confirmou. Migração `saque_aprovacao` aplicada (28ª versão).
- PD-139: corrigida a ausência de `usuarios.ultimo_acesso` na produção, que fazia a consulta de Acesso recente falhar com 42703. Migração `usuario_ultimo_acesso` aplicada (30ª versão).
- Painel Master: o aviso de demonstração só aparece no modo simulado; cada fonte de indicador falha isolada e a tela mostra a área e a mensagem; falha de rede na API distingue sem internet de servidor indisponível.

## 17/12/2026 · Onda 1: minha conta administrativa, último acesso e filtros de suporte

- B03 `/admin/minha-conta`: dados da conta, atalho para trocar a senha e permissões efetivas (com ajustes individuais) em modo somente leitura, usando o mesmo cálculo do menu e das rotas (PD-131).
- Último acesso real: a entrada grava `usuarios.ultimo_acesso` na própria conta e a administração e a governança leem essa coluna, sem valor fixo em `null` (PD-139).
- Chamados guardam `moduloAfetado` e `abertoPor`; a lista filtra pelos dois na URL e o atendimento classifica o módulo com registro interno no histórico (PD-170, parte de filtros; prazos seguem pendentes).
- Revisão documental de PD-133, PD-142 e PD-143 à luz do modo Supabase.

## 16/12/2026 · Tabela de planos de exemplo na produção (PD-135 parcial)

- Os três planos de exemplo do modo simulado (Mensal R$ 120, Trimestral R$ 300 e Anual R$ 1.440) foram cadastrados na produção, ativos, com benefícios, formas de pagamento, parcelas e textos de renovação iguais aos da demonstração.
- Os planos continuam marcados como ilustrativos: o projeto proíbe declarar preço oficial sem aprovação comercial explícita. A aprovação final remove o marcador e fecha o PD-135.

## 16/12/2026 · Versões e arquivamento de planos no banco (PD-187)

- Nova migração `20261216170000_planos_versoes.sql`: `planos` ganhou `arquivado_em` e `vigente_desde`, e a tabela `planos_versoes` guarda cada versão comercial (dados completos, vigência, situação, autora). Leitura para contas autenticadas; escrita só do servidor.
- O servidor agora grava a versão encerrada, cria a nova, programa versão futura, aplica as vencidas e persiste o arquivamento. A versão comercial é sempre decidida no servidor.
- O adaptador Supabase lê o histórico, a versão programada e o estado de arquivamento; a tela voltou a oferecer programação por data e Arquivar/Restaurar no modo real.
- A migração foi ensaiada em transação com rollback e aplicada à produção (27ª versão); `supabase/tipos-banco.ts` regenerado.

## 16/12/2026 · Planos funcionando no modo Supabase

- Corrigido o carregamento de `/admin/planos` no modo Supabase: os adaptadores de planos, assinaturas e distribuição chamavam métodos com `this`, que não existe quando o repositório é acessado pelo proxy de carregamento sob demanda. Agora usam funções próprias.
- A aba "Conteúdos por plano" deixou de vir vazia: lista conteúdos e jornadas reais com os planos que os liberam.
- O servidor passou a exigir, ao salvar plano, as mesmas permissões do serviço: criar para plano novo, aprovar para preço e condições ou situação de venda, e gerenciar para benefícios. A versão comercial é calculada no servidor.
- Arquivos alterados: `src/adapters/supabase/administracao.ts`, `src/adapters/supabase/distribuicao.ts`, `src/adapters/supabase/modoReal.test.ts`, `src/pages/admin/Planos.tsx`, `servidor/lib/escritaConta.ts`, `servidor/app/api/escrita/conta/route.ts`.

## 16/12/2026 · Base de produção limpa e fim dos rótulos de demonstração

- A semente de teste de `supabase/seed.sql` e as contas `@exemplo.test` e `@exemplo.invalid` foram removidas da produção, com backup em arquivo fora do repositório. Ficaram as contas reais (Douglas Cuimar, Operação FloxHub, ADM Master e Pe. Alex). No Auth, as contas de teste foram banidas e os perfis suspensos, porque o histórico de auditoria é imutável e referencia os usuários.
- Os avisos de demonstração agora aparecem só no modo simulado: painel, central financeira e split. Textos como "como na demonstração", "acervo de demonstração" e "provedor simulado" foram corrigidos.
- Conteúdos, jornadas, perguntas do diário, modelos do planner e evangelhos novos deixam de nascer marcados como demonstrativos no modo Supabase.
- Tabelas que recebiam texto simples no estado vazio passam a mostrar o estado vazio do sistema de design.

## 16/12/2026 · Suporte delegado, escrita no servidor e histórico de migrações

- PD-090 decidida: a Central de suporte pode ser delegada a administradores 365 conforme a matriz (`suporte`: visualizar, criar, editar, encaminhar). Análise técnica, ocorrências técnicas e contexto técnico completo continuam exclusivos do ADM Master.
- PD-186 resolvida: nova rota `/api/suporte/escrita` confere a conta e a permissão no servidor e grava chamados com `service_role`; o assinante só abre, responde e reabre os próprios pedidos. A política `dados_administrativos_suporte_do_proprio` permite a leitura dos próprios chamados, e nada mais de `dados_administrativos` é exposto.
- O adaptador Supabase do suporte passou a usar o servidor para abrir e atualizar chamados.
- Criado `supabase_migrations.schema_migrations` com as 26 versões de `migrations/` e regenerado `supabase/tipos-banco.ts` pela API do Supabase.

## 16/12/2026 · Migrações aplicadas ao banco de produção

- Aplicadas ao projeto Supabase de produção (`qkumwtjuwtacgqtvadgh`) pela API de gerenciamento, cada uma antes executada inteira numa transação com rollback: `whatsapp_eventos`, `split_campos_completos` e `beneficiarios_chave_dominio`.
- `beneficiarios.id` e `saques.beneficiario_id` passaram de UUID para as chaves da interface (`floxhub`, `casa365`), com a chave estrangeira refeita. As tabelas estavam vazias, então nada foi convertido nem perdido (PD-184 resolvida).
- Estado real conferido: 9 usuários, 7 administradores, 3 funções, 60 permissões, 7 assinantes e a configuração do gateway. Split, saques, suporte, automações e modelos seguem sem registros (PD-185 parcial).
- `whatsapp_eventos` criada com RLS ligada e sem política, acessível só ao `service_role`.

## 16/12/2026 · Correções nos fluxos reais do ADM Master

- Suporte: a mudança passa a valer no próprio chamado (situação, responsável, prioridade, histórico), e não numa cópia à parte; a abertura no adaptador Supabase cria o chamado completo. A regra ficou compartilhada em `src/utils/suporte.ts` (`aplicarMudancaChamado`), usada pelo simulado e pelo real.
- Split: os campos do MODELO_DE_DADOS que faltavam nas tabelas reais foram criados (migração `20261216140000_split_campos_completos.sql`) e o adaptador mapeia beneficiárias, regras e saques com esses dados; a tela do beneficiário aceita o id da linha do banco.
- Monitoramento (`/master/infraestrutura`) descreve os serviços conforme o modo real (Supabase), em vez dos rótulos fixos da demonstração.
- Mensagem própria quando `VITE_SERVIDOR_URL` não está configurada, em vez de dizer que falta internet.
- Pendências registradas em PENDENCIAS: PD-184 (chave canônica das beneficiárias), PD-185 (dados iniciais da produção) e PD-186 (escrita de suporte fora do ADM Master).

## 16/12/2026 · Canais de comunicação funcionais e modelos do WhatsApp pela Meta

- `/master/integracoes/comunicacao` (C13) passou a reunir as credenciais de WhatsApp e e-mail no cofre, com teste de conexão, o endereço do webhook da Meta e o painel dos modelos do WhatsApp com situação e qualidade.
- O modelo de mensagem ganhou os campos da Meta (nome, idioma, categoria, cabeçalho, rodapé, botões, formato dos parâmetros, situação, qualidade e motivo de recusa), editados no editor existente com prévia e validação dos limites oficiais: corpo 1024, cabeçalho e rodapé 60, botão 20; até 10 respostas rápidas e 2 botões de ação.
- Servidor: rota `/api/webhooks/whatsapp` com verificação por token e assinatura `X-Hub-Signature-256`, guardando só metadados operacionais; envio de modelos aprovados pela Cloud API quando houver credenciais no cofre, com a fila de automações atendendo o canal WhatsApp.
- Migração `20261216130000_whatsapp_eventos.sql`. Nada é enviado sem credencial, modelo aprovado e consentimento.
- Testes novos em `src/utils/prompt11.regras.test.ts`, `src/routes/prompt11.telas.test.tsx`, `src/routes/prompt14.telas.test.tsx`, `servidor/lib/whatsappWebhooks.test.ts` e `servidor/lib/automacoes.test.ts`.

## 16/12/2026 · Capacidades do provedor conferidas na documentação

- As 11 capacidades do gateway em `/master/integracoes/pagamentos` foram revisadas com a documentação oficial do Asaas (via Context7): 8 confirmadas (split fixo, recorrência, parcelamento, subcontas, responsabilidade pelas tarifas, webhooks, transferências e antecipação) e 3 mantidas "a verificar" com a pendência escrita (prazos de liquidação, reembolsos/estornos e conciliação por beneficiária).
- Nenhum item de configuração foi marcado como pronto: provedor, conta, tarifas e demais ajustes continuam dependendo de contrato e conta reais.

## 16/12/2026 · Pagamentos do gateway funcional

- `/master/integracoes/pagamentos` (C12) deixou de ser só informativa: reúne as credenciais do Asaas e do Mercado Pago no cofre, com teste de conexão, endereço de webhook e eventos recomendados, além das capacidades a confirmar e do histórico.
- O editor de credenciais e a seção de webhook viraram um componente compartilhado (`src/features/integracoes/Credenciais.tsx`), usado por C11 e C12.
- O registro do gateway continua sem campos de credencial: os segredos vivem no cofre e o histórico guarda apenas a verificação registrada.
- Corrigida a leitura no modo Supabase: sem configuração salva, as capacidades começam "a verificar" em vez de quebrar a tela, e o histórico passa a gravar data e identificador.

## 16/12/2026 · Integrações em abas, com webhook e eventos recomendados

- `/master/integracoes` reorganizada em abas horizontais acessíveis (setas, Home e End), um serviço por aba, em vez de cartões empilhados.
- CRUD em lote: um único motivo por aba e um único botão "Salvar alterações", que grava os campos preenchidos e remove os marcados com "Remover ao salvar".
- As abas Asaas e Mercado Pago mostram o endereço do webhook montado a partir de `VITE_SERVIDOR_URL`, com botão de copiar, e os eventos recomendados agrupados, exatamente os que o servidor aceita hoje no Asaas. A rota do Mercado Pago aparece como prevista e não publicada, porque o provedor segue em avaliação.
- Teste novo da tela em `src/routes/prompt14.telas.test.tsx`.

## 16/12/2026 · Cofre de credenciais das integrações

- `/master/integracoes` deixou de ser só informativa: o ADM Master cadastra, remove e testa credenciais por serviço, com motivo obrigatório e auditoria sem o valor.
- Banco: migração `20261216120000_integracoes_credenciais.sql`, tabela `integracoes_credenciais` com valores cifrados, RLS sem policy e acesso só de `service_role`. Teste SQL em transação revertida.
- Servidor: `lib/cofre.ts` cifra com AES-256-GCM usando a chave mestra de `CRIPTO_CHAVE_ATIVA`/`CRIPTO_CHAVE_ID`; catálogo de campos em `lib/catalogoIntegracoes.ts`; rotas `GET/POST /api/integracoes` e `POST /api/integracoes/testar`, com `exigirMaster` e permissão `integracoes`.
- Asaas, webhook do Asaas, cobranças PIX e envio de e-mail passam a ler a credencial do cofre primeiro e da variável de ambiente depois.
- Nenhum valor de segredo volta ao navegador: a tela mostra origem, dica dos últimos 4 caracteres, data e responsável. O Supabase continua só em variável de ambiente, porque é a chave que dá acesso ao próprio cofre.
- Testes novos do cofre no servidor e do serviço no frontend. Tipos e lint aprovados nos dois projetos.

## 16/12/2026 · CLAUDE.md alinhado à Fase 2

- Fase atual atualizada para a Fase 2 em andamento, com as duas aplicações (SPA na raiz e servidor Next em `servidor/`), o modo de dados por `VITE_PROVEDOR_DADOS` e o que segue autorizado ou proibido.
- Stack atualizada com Next.js, Supabase, Asaas e as ferramentas de teste. Novas seções de banco, permissões, escrita pelo servidor e comandos.
- Regras de segredo no repositório e de revalidação da autorização no serviço, servidor e banco. Push passa a exigir autorização explícita.
- Mapa de documentação com TASK.md, supabase/README.md, guias de deploy e servidor/AGENTS.md.
- `AGENTS.md` na raiz aponta para o CLAUDE.md e para as regras do servidor. `servidor/AGENTS.md` não é editado à mão porque o `next dev` recria os blocos.

## 16/12/2026 · Guia de deploy na VPS

- `docs/DEPLOY_VPS.md` com instalação em Ubuntu (Node, nginx, certbot, ufw), serviço `systemd` da API, bloco do nginx com fallback da SPA e proxy `/api`, HTTPS, timer diário do agendador, atualização, verificação e diagnóstico.

## 15/12/2026 · Guia de deploy na Vercel

- `vercel.json` na raiz com rewrite para `index.html`, para links diretos e recarregamento da SPA não darem 404 na Vercel (o `_redirects` da Netlify é ignorado lá).
- `docs/DEPLOY_VERCEL.md` com os dois projetos (frontend na raiz, servidor em `servidor`), tabela de variáveis por projeto, ordem de deploy, configuração do Supabase Auth, verificação e problemas comuns.

## 15/12/2026 · CRUD editorial e administrativo funcionando no modo real

- Causa: o adaptador editorial real gravava em `dados_administrativos`, mas lia as tabelas do catálogo, então conteúdo novo não era encontrado e a edição não aparecia. Categorias e autores lidos de coleções diferentes das gravadas, e mídias sem arquivo.
- Servidor: `POST /api/escrita` grava conteúdos, jornadas, mídias, categorias, autores, evangelhos, vitrine e as coleções editoriais, com a permissão conferida por `podeNoServidor` (mesma regra do menu) e registro na auditoria. `POST /api/escrita/conta` cobre conta, planos, assinaturas, pagamentos, avisos e fila. `POST /api/midias/upload` envia o binário ao bucket privado.
- SPA: o adaptador editorial lê e grava nas mesmas tabelas, monta o histórico por item e a última alteração, e os identificadores novos são uuid, compatíveis com o banco.
- Mídias: `guardarArquivo` devolve o caminho protegido e a ficha da mídia guarda esse endereço.
- Testes: 4 novos do adaptador editorial real, 51 nas suítes afetadas, 37 do servidor, teste SQL de escrita do Master em transação revertida. Tipos e lint aprovados nos dois projetos.

## 15/12/2026 · Menus alinhados entre demonstração e modo real

- `PainelLayout`: o menu segue o painel aberto. O ADM Master em `/admin` volta a ver Conteúdos, Mídias e as demais rotas administrativas, mantendo o escudo e o nome FloxHub como identificação. Antes o menu era sempre o do Master.
- `SessaoContext.recarregar()` relê as funções, então alterações de governança aparecem no menu sem recarregar a página.
- Login mock recusa conta suspensa (`sem_permissao`), como o adaptador real; a senha `demonstracao365` só vale em desenvolvimento.
- `obterAdministrador` no adaptador Supabase passa a devolver as permissões individuais do banco, e não um array vazio.
- Seletor de perfil de desenvolvimento sem funções fixas no rótulo.
- Banco: migração `20261215190000_funcoes_demonstracao.sql` cria a Coordenação 365 (35 permissões) e completa a Editorial (30). Coordenação 365 atribuída à conta de demonstração da Carla, que mantém Editorial.
- `matrizPerfis.test.ts` reescrito com as contas reais da demonstração (Maria, Carla e Operação FloxHub): 10 testes aprovados. Tipos e lint aprovados.

## 15/12/2026 · Atalhos administrativos de volta no Painel Master

- O card "Navegação global" voltou a listar todos os atalhos, com a área administrativa renomeada para "Administração 365", separada das áreas exclusivas do Master. O pedido anterior de filtrar deixava conteúdos, mídias e outros módulos inacessíveis por esse índice.
- Tipos e lint aprovados.

## 15/12/2026 · Administrador lendo as próprias permissões

- Causa: `funcoes`, `funcao_permissoes` e `permissoes` só eram legíveis por quem tinha o módulo de governança. A sessão de um administrador comum vinha vazia e nenhum módulo era liberado, nem os que a função dele concede.
- Banco: funções `meu_administrador_id`, `minhas_funcoes` e `minhas_permissoes` (security definer) e políticas que permitem a cada administrador ler apenas os próprios vínculos, funções e permissões. Dados de outras pessoas continuam invisíveis.
- Teste SQL aprovado em transação revertida com a conta Carla: lê o próprio vínculo, a função Editorial e a permissão de dashboard, sem ver a função de outra pessoa.

## 15/12/2026 · Menus separados por painel

- `PainelLayout`: cada painel mostra somente as próprias rotas. `/admin` exibe o menu de Administração 365 e `/master` exibe somente os módulos exclusivos do Master. Antes o Master via os dois conjuntos em `/master`, por isso os menus pareciam iguais. A navegação entre painéis continua em "Outros painéis" e nos atalhos do perfil (PERMISSOES seção 7).
- Correção: `governancaRemota.ts` importava o cliente do Supabase no topo, o que quebrava telas em modo demonstração sem chaves. Agora o cliente é importado só na chamada.

## 15/12/2026 · Funções no cadastro de administrador

- Causa: a lista de funções do formulário lia a tabela genérica, mas as funções reais estão em `public.funcoes`. O campo aparecia vazio.
- Unificada a leitura em `carregarFuncoes()` (funções com as permissões vinculadas) e a gravação em `gravarFuncao()`, usadas pela sessão e pela governança. Tipos e lint aprovados.
- O campo "Departamento" é texto livre por desenho, não uma lista.

## 15/12/2026 · Cadastro de administradores pelo Master

- Causa: as tabelas de governança tinham só política de SELECT, então o Master listava mas não gravava. Além disso, o cadastro criava apenas um convite com `usuarioId` fictício, sem conta real.
- Banco: políticas de escrita em `dados_administrativos` e nas tabelas de governança, restritas ao ADM Master (`eh_master()`). Nenhum administrador 365 pode alterar governança.
- Servidor: `/api/governanca/administradores` (GET e POST) e `/api/governanca/administradores/[id]` (PATCH), com `service_role`, criação da conta no Supabase Auth e e-mail confirmado.
- SPA: no modo real, o cadastro usa o servidor e a tela mostra a senha provisória uma única vez para o Master repassar. Na demonstração, o convite local continua igual.
- Verificado ponta a ponta com a conta Master real: entrada 200, criação 201, listagem confirmou o administrador e a conta de teste foi removida. Tipos e lint aprovados; servidor com 37 testes e build aprovados.

## 15/12/2026 · Painéis do Master e dados financeiros

- Confirmado que os dois atalhos no `/app/perfil` para o Master são regra aprovada (PERMISSOES seção 7, item 5): a conta abre aplicativo, Administração 365 e ADM Master com a mesma sessão. Mantidos.
- Confirmado que o menu parece o mesmo porque `PainelLayout` inclui os módulos `admin` também no `/master`, e `resolverPermissao` libera tudo para perfil master. A diferença são os módulos exclusivos do Master e o layout (verde no admin, grafite no master).
- Tabelas financeiras protegidas passaram a ser lidas e gravadas pelo servidor Next com `service_role`, por `/api/financeiro/dados` e `/api/financeiro/escrita`. Os adaptadores `financeiroSupabase` e `splitSupabase` usam esses endpoints com o token da sessão, sem expor a chave de serviço ao navegador.
- Criadas as funções administrativas de teste `Editorial` e `Relacionamento`, com permissões de visualizar e editar em módulos delegáveis. Não afetam o ADM Master, que já tem acesso integral.
- Verificado: tipos, lint e build da SPA aprovados; servidor com 37 testes e build aprovados, 22 rotas; funções e permissões confirmadas no banco.

## 15/12/2026 · Conta Master para teste real

- Criada a conta ADM Master no Supabase Auth (`master@365todosantodia.com.br`) com senha provisória forte, e-mail confirmado e perfil `master` no banco, com vínculo ativo em `administradores`. A senha foi informada apenas na resposta ao responsável e não está em arquivo nem no repositório.
- A conta Master não é contada como assinante, conforme RN-02.10, e tem acesso institucional ao aplicativo aos painéis de Administração 365 e ADM Master.

## 14/12/2026 · Correção do QR code do segundo fator

- O SDK do Supabase já devolve `totp.qr_code` como data URL (`data:image/svg+xml;utf-8,...`). O componente codificava esse valor outra vez, gerando uma imagem inválida. Agora a data URL é usada diretamente, e SVG puro continua sendo codificado.
- Testes unitários cobrem os dois formatos. Tipos e lint aprovados.

## 14/12/2026 · Correção do segundo fator

- A inscrição TOTP recebia 422 porque uma tentativa anterior deixou um fator `unverified`; o Supabase não permite um segundo fator TOTP pendente. Agora `iniciarInscricao` remove fatores não verificados antes de criar o QR code.
- Erro 422 do Auth passou a ser traduzido como `dados_invalidos`, com mensagem adequada.
- O mapping `assinante -> usuario` passou a ser cacheado em memória, reduzindo consultas repetidas do lembrete a cada 30 segundos. O `ERR_CONNECTION_CLOSED` observado era transitório e já era tratado sem afetar o fluxo.
- Verificado: tipos, lint e build aprovados. Configuração MFA do projeto confirmada como habilitada via Management API, sem alteração.

## 14/12/2026 · Sincronização sem servidor

- O envio automático da fila local ao Next.js passou a ser opt-in por `VITE_SINCRONIZACAO_AUTOMATICA`, desligado por padrão nos três ambientes. Sem servidor na porta 3000, o navegador não tenta mais o POST e não registra `ERR_CONNECTION_REFUSED`.
- Para usar a sincronização real, suba o servidor e mude a variável para `true`. O aplicativo continua funcionando normalmente com ela desligada.
- Verificado: tipos e lint aprovados.

## 14/12/2026 · Correção da foto de perfil

- A gravação da foto do assinante recebia 403 porque `assinantes` e `usuarios` só tinham política de leitura. Adicionadas políticas de UPDATE restritas ao próprio titular (`usuario_id = auth.uid()` e `id = auth.uid()`).
- Trigger impede alterar o número público e o vínculo com o usuário, preservando RN-01.4. Teste SQL aprovado em transação revertida: a foto muda e o número não.
- Nenhuma mudança no frontend: basta repetir a ação no navegador já aberto.

## 14/12/2026 · Adaptadores reais para todas as rotas

- Com `VITE_PROVEDOR_DADOS=supabase`, todos os 23 repositórios passam a ter adaptador de banco. Antes só autenticação, catálogo e sincronização eram reais.
- Duas tabelas genéricas com RLS: `dados_pessoais` (uma linha por titular, coleção e registro) e `dados_administrativos` (por módulo e coleção). Dados privados só do titular; dados de gestão só com permissão efetiva do módulo. Os registros são gravados no formato do domínio, sem texto de diário em administração.
- Adaptadores novos em `src/adapters/supabase/administracao.ts`, `pessoais.ts`, `editorial.ts` e `distribuicao.ts`. A distribuição reaproveita a regra pura existente, sem duplicá-la. A leitura de catálogo continua sob demanda.
- Correção encontrada nos testes: os decoradores de prévia e suporte usavam spread sobre o repositório carregado sob demanda e perdiam métodos como `obterVitrine` e `listarTodas`. Agora usam um envelope que preserva todos os métodos, e o proxy sob demanda aceita propriedades aninhadas como `mfa` e `suporteServidor`.
- `.env.test` fixa `VITE_PROVEDOR_DADOS=mock` para a suíte, preservando o modo real no desenvolvimento. Tipos Node passaram a ser aceitos no tsconfig para o teste de integração ler as chaves públicas do `.env` local.
- Verificado: tipos, lint e build aprovados; teste de smoke com os 23 adaptadores no modo real aprovado; suíte de rotas e serviços voltou ao modo simulado, com 8 falhas intermitentes de espera em telas (PD-177).

## 14/12/2026 · Separação dos ambientes

- O `.env` da raiz agora contém só as quatro variáveis `VITE_`; todas as credenciais de servidor ficam apenas em `servidor/.env.local`. Antes os dois arquivos repetiam o mesmo conjunto de variáveis.
- `SUPABASE_ACCESS_TOKEN`, token pessoal de gestão usado nas migrações, foi removido do ambiente local. Ele não é usado pela aplicação.
- Novo script `npm run verificar:ambiente` e documentação em `SEGURANCA_E_PRIVACIDADE.md` seção 2.1. Verificado: 4 variáveis no navegador e 18 no servidor, nenhuma fora do escopo.

## 14/12/2026 · Ambiente para teste real

- `.env.example` da raiz e do servidor passam a declarar todas as variáveis usadas pelo código, incluindo `ASAAS_CLIENTE_TESTE`, `ASAAS_SPLIT_FIXO_CENTAVOS`, `ASAAS_WALLET_ID`, `ORIGEM_PERMITIDA`, as de Meta/WhatsApp e as de criptografia, estas últimas marcadas como reservadas e não implementadas.
- `.env` local passou a `VITE_PROVEDOR_DADOS=supabase` para desativar os adaptadores simulados. O servidor recebeu `servidor/.env.local` com as variáveis de servidor, sem o token pessoal de gestão do Supabase.
- Correção encontrada ao preparar o teste real: `repositorioSobDemanda` tratava `mfa` e `suporteServidor` como métodos, o que quebraria a tela de segundo fator e a sessão de suporte. Agora cada nível é um proxy e só a chamada final carrega o módulo.
- Verificado: tipos e lint aprovados, 3 testes novos do proxy aprovados, arquivos de ambiente ignorados pelo git.

## 14/12/2026 · Fase 2, Etapa 9

- Cabeçalhos de segurança centralizados no `proxy.ts` do servidor: CSP sem fontes externas nem unsafe-eval, HSTS em produção, nosniff, DENY para quadros, Referrer-Policy e Permissions-Policy. O Next.js 16Deprecated `middleware`, então o arquivo foi migrado para `proxy` e o build ficou sem avisos.
- Limites de taxa por conta e por webhook, com janela em memória e chave opaca: o token nunca é gravado. Em várias instâncias o limite precisa ser compartilhado (PD-181).
- Auditoria de eventos de sistema com ator nulo: o id vazio antes recusava o insert na coluna UUID.
- Verificado em execução real: `/api/saude` respondeu 200 com os seis cabeçalhos presentes; varredura em 578 arquivos versionados não encontrou segredos; `.env` e `.env.local` confirmados como ignorados. Servidor com 37 testes aprovados e build limpo.
- Pendente de infraestrutura e decisões externas: backup e restauração (PD-041), domínio e HTTPS, LGPD e documentos legais (PD-042), celulares físicos (PD-172), cofre de segredos (PD-181) e homologação final.

## 14/12/2026 · Fase 2, Etapa 8

- Agendadores: rodada única em `GET /api/agendador/rodada`, executando webhooks, fila de automações e conciliação de forma independente, com registro na auditoria. `servidor/vercel.json` agenda a rodada às 03:00 UTC. A validação aceita `CRON_SECRET` da Vercel ou o token local.
- E-mail: biblioteca de envio com Resend via API, sem biblioteca nova, com chave de idempotência, texto seguro e HTML escapado. Só envia com `RESEND_API_KEY` e `EMAIL_FROM`; permanece desligado até domínio autenticado e credenciais (PD-148). WhatsApp segue sem provedor (PD-070).
- Correção encontrada em execução real: eventos de sistema passavam `id: ''` para uma coluna UUID na auditoria, fazendo a rodada falhar com 500. Agora o id vazio vira null; coberto por teste.
- Verificado: 32 testes no servidor aprovados, tipos, lint e build aprovados, com 20 rotas. Em execução real a rodada respondeu 401 sem segredo e 200 com segredo, com as três etapas concluídas.
- Pendente: push (PD-173), WhatsApp e domínio de e-mail (PD-148).

## 14/12/2026 · Fase 2, Etapa 7

- Split e saques no servidor: regra pura de valor fixo multiplicado pelos meses, com versão escolhida pela data da venda e conferência da versão gravada; simulação em `/api/financeiro/split/simular`, sem gravar. Cobranças já registradas não são recalculadas.
- Tabelas `beneficiarios`, `saques` e `vendas_regra_split`, com acesso só ao servidor; `walletId` fica no servidor, nunca no navegador.
- Saque em `/api/financeiro/saques`, exclusivo do ADM Master, com confirmação reforçada, limites por saque e diário, idempotência por chave e auditoria. Transferência usa `POST /v3/transfers` do Asaas com `externalReference`.
- Webhook passa a tratar `TRANSFER_PENDING`, `TRANSFER_DONE`, `TRANSFER_FAILED` e `TRANSFER_CANCELLED`, atualizando a situação do saque.
- Documentação oficial consultada: split em parcelamentos (`fixedValue` por parcela) e transferência para conta Asaas. Confirmado o requisito de mecanismo de segurança ativo na conta para contas criadas a partir de 07/12/2026 (PD-163).
- Testes: 8 novos no servidor (split e saques), 28 no total; tipos, lint e build aprovados, com 19 rotas. Migração aplicada. Saques reais e relatórios dependem de contas e valores aprovados.

## 14/12/2026 · Fase 2, Etapa 6

- Asaas no servidor: biblioteca de cobrança PIX e assinatura recorrente com split por valor fixo (`fixedValue`) aplicado como template, conforme a documentação oficial. Valores internos em centavos; conversão para reais só na chamada à API.
- Webhook `POST /api/webhooks/asaas`: valida o header `asaas-access-token`, persiste pelo `id` com chave única e responde 200 antes de processar. Processamento em segundo plano por `/api/webhooks/asaas/processar`, com reivindicação atômica (`FOR UPDATE SKIP LOCKED`) e efeito gravado junto da marcação DONE.
- Tabelas `asaas_eventos`, `pagamentos_gateway`, `conciliacao_registros` e `regras_split_versoes`, com acesso só ao servidor. Conciliação por parcela em `/api/financeiro/conciliacao`, sem recalcular histórico.
- Documentação oficial consultada: split em assinaturas, idempotência e recebimento de webhooks. Confirmados `PAYMENT_SPLIT_DONE`, bloqueio por divergência de split e a regra de responder 200 somente após persistir.
- Testes: SQL de idempotência e reivindicação aprovado em transação revertida; 4 testes novos no servidor (conversão de valores, validação e tradução do webhook), 20 no total; tipos, lint e build aprovados, com 17 rotas. Webhook recusou 401 sem token e com token errado em execução real.
- Pendente: chamadas reais ao Sandbox (faltam chave de API e conta de teste), rota da assinatura recorrente e configuração do webhook no painel do Asaas (PD-158, PD-164).

## 14/12/2026 · Fase 2, Etapa 5

- Storage protegido: bucket `midias` privado, sem leitura direta por anon ou authenticated, com tipos e limite de 50 MB. Upload e assinatura só pelo servidor (DT-121).
- `POST /api/midias/url-assinada`: confere conta ativa, publicação, disponibilidade, validade, acesso institucional ou plano vigente e emite URL de 5 minutos. Acesso e recusa ficam na auditoria, sem dados íntimos.
- Validação de arquivos enviados por tipo permitido, tamanho e assinatura real do conteúdo (`lib/arquivos.ts`). A varredura antivírus continua pendente (PD-178).
- Vitest também no servidor, com testes de validação de arquivo e de nível do token (aal1/aal2), 9 verificações aprovadas (DT-122).
- Verificado: tipos, lint, testes e build do servidor aprovados, com 8 rotas.
- Fila de sincronização: tabela `sincronizacao_operacoes` com leitura só do titular e escrita só pelo servidor; `POST /api/sincronizacao` recebe lotes de até 100 operações com idempotência por (usuário, operação), detecta versão mais antiga como conflito preservando as duas versões e registra o lote na auditoria. A SPA envia a fila automaticamente com sessão e conexão, sem mexer em dados de suporte.
- Teste SQL da fila aprovado em transação revertida: isolamento entre titulares, duplicata recusada e nenhuma leitura por anônimo. Tipos e lint da SPA aprovados; servidor com tipos, lint, testes e build aprovados, com 9 rotas.
- Distribuição e automações no servidor: tabelas `distribuicoes_conteudo`, `execucoes_distribuicao`, `notificacoes`, `execucoes_automacao` e `registros_consentimento`, com RLS de leitura só do titular e escrita só pelo servidor. Rotas `/api/distribuicao/registrar`, `/api/distribuicao/historico`, `/api/automacoes/enfileirar` e `/api/automacoes/processar`, protegidas por token do agendador.
- A decisão do áudio do dia permanece nas regras puras da SPA (fonte única); o servidor valida, persiste com chave única, mantém o histórico e audita. A fila de automações grava aviso no aplicativo só com consentimento (PD-180).
- Testes: 16 verificações no servidor aprovadas, incluindo 7 novas de validação de distribuição e fila; tipos, lint e build aprovados, com 13 rotas.
- Pendente: validade dos downloads (PD-179) e extração do cálculo da distribuição para pacote compartilhado (PD-180).

## 14/12/2026 · Fase 2, Etapa 4

- Catálogo real no Supabase: `ConteudosRepository` e `CategoriasRepository` em `src/adapters/supabase/catalogo.ts`, carregados sob demanda só com `VITE_PROVEDOR_DADOS=supabase`. Telas e contratos não mudaram.
- Regra de publicação aplicada no adaptador além da RLS, porque a equipe vê rascunhos no banco; a busca reutiliza a função pura `buscarNoAcervo`, sem dados fictícios.
- Migrações novas: `jornada_materiais` e `mensagens_acolhimento` (contratos existentes) e correção de leitura do catálogo pelo anônimo nas tabelas de vínculo, encontrada pelo teste de integração.
- Semente fictícia aplicada ao projeto Supabase de teste, com área do Explorar, vitrine, mensagem e mídia de exemplo.
- Testes: contrato com 22 verificações, 11 no simulado e 11 no Supabase real com a chave pública, todas aprovadas; tipos, lint e build da SPA aprovados; servidor com tipos, lint e build aprovados; varredura do pacote confirma a chave pública presente e a chave de serviço e o token de acesso ausentes.

## 14/12/2026 · Fase 2, Etapa 3 (interface)

- Segundo fator na entrada: depois da senha, quando a conta tem fator verificado, a tela pede o código de 6 dígitos do aplicativo autenticador. Sessão restaurada sem o segundo fator é encerrada.
- Ativação em Segurança e privacidade: QR code, código em texto para quem usa leitor de tela, confirmação do código e desativação com confirmação. A seção só existe no adaptador real.
- Fluxo de suporte da SPA ligado ao servidor real quando disponível: alvos, lista de sessões, início, quadro somente leitura e encerramento por `/api/suporte/*`, com CORS por origem configurada (`ORIGEM_PERMITIDA`). A demonstração continua no caminho local.
- Contrato com capacidades opcionais (`mfa` e `suporteServidor`), sem quebrar o adaptador simulado. Novas funções de serviço para MFA e para recarregar o quadro.
- Verificado: tipos e lint da SPA aprovados; 88 testes das telas e serviços afetados aprovados; servidor com tipos, lint e build aprovados.
- Pendente: teste ponta a ponta com conta Master real e deploy.

## 14/12/2026 · Fase 2, Etapa 3 (complemento de segurança)

- Banco: `sessoes_suporte` (responsável, alvo, motivo, escopo, prazo máximo de 4 horas, encerramento) e `eventos_auditoria` (categoria, ação, ator, alvo, sessão, resultado, detalhe e dados). RLS: leitura só do ADM Master; escrita só pelo servidor. Gatilho recusa alteração e exclusão da auditoria.
- Teste SQL aprovado em transação revertida: administrador não lê auditoria nem sessões, Master lê, auditoria recusa alteração e exclusão, prazo acima de 4 horas é recusado.
- Servidor: `lib/conta.ts` (conta pelo token e exigência de segundo fator aal2 quando há fator verificado), `lib/auditoria.ts` (registro que falha fechado), `lib/suporte.ts` (criar, abrir quadro e encerrar, com auditoria) e `lib/requisicao.ts` (validação do corpo).
- Rotas novas: `POST /api/suporte/sessoes`, `POST /api/suporte/sessoes/[id]/encerrar` e `POST /api/suporte/quadro`, todas exclusivas do ADM Master e com o token conferido.
- Verificado: tipos, lint e build do servidor aprovados; `/api/saude` em 200 e `/api/sessao`, `/api/suporte/sessoes` e `/api/suporte/quadro` em 401 sem token.
- Continua pendente: telas de MFA no aplicativo (PD-175) e SPA usando o servidor no fluxo de suporte (PD-176).

## 14/12/2026 · Fase 2, Etapa 3

- Autenticação real com Supabase Auth no mesmo contrato `AutenticacaoAdapter`, usando `@supabase/supabase-js` 2.x só com a chave pública (DT-119). Seleção por `VITE_PROVEDOR_DADOS=supabase`; sem a variável, a demonstração continua no mock.
- Entrar, cadastrar, recuperar senha, redefinir, restaurar sessão, sair e alterar senha (conferindo a senha atual). "Manter conectado" escolhe `localStorage` ou `sessionStorage`.
- `Sessao.demonstrativa` passou de literal para boolean. Nova mensagem para confirmação de e-mail. As telas de recuperação e de nova senha tratam o envio real sem perder o modo demonstrativo.
- Gatilho de conta nova no banco: cria o assinante, o número público e os aceites a partir dos metadados do Auth.
- Servidor: `lib/sessao.ts` confere o token Bearer com `auth.getUser`, e `GET /api/sessao` responde 401 sem token e com o usuário autenticado quando houver.
- Testes novos: 10 no Vitest (montagem de sessão, motivo de falha, armazenamento da sessão), teste SQL de conta nova em transação revertida e rota de saúde e de sessão no build de produção.
- Suíte completa: 925 testes executados, com falhas intermitentes de tempo sob carga, variáveis a cada execução e todas em telas que passam isoladas (PD-152, PD-177). A espera assíncrona padrão dos testes foi para 5 s.
- Pendente da etapa: segundo fator do ADM Master (PD-175) e sessão de suporte real (PD-176).

## 14/12/2026 · Fase 2, Etapa 1

- Fase 2 autorizada por Douglas Cuimar em 14/12/2026. Decisões: Next.js somente como servidor, Supabase para banco Postgres, autenticação e armazenamento, Asaas como gateway, prioridade P1 e catálogo como primeiro módulo migrado (DT-117). Plano em [TASK.md](../TASK.md).
- Servidor Next.js 16.5.1 em `servidor/`, só API com App Router, TypeScript estrito e ESLint próprio. A SPA em Vite não foi alterada.
- Rota de saúde `/api/saude` sem dados pessoais, leitura de ambiente com falha clara (`lib/ambiente.ts`), erro padronizado (`lib/erros.ts`) e log técnico sem conteúdo íntimo (`lib/log.ts`).
- `.env` local e `.env.example` com os nomes das variáveis, sem valores. `servidor/.env.example` para as variáveis do servidor. Nenhum segredo no repositório.
- ESLint da raiz passa a ignorar `servidor/`, que tem configuração própria.
- Testes: tipos, lint e build do servidor aprovados; rota de saúde respondendo HTTP 200 no build de produção; lint da raiz aprovado. Deploy na Vercel pendente da conta do projeto.

## 14/12/2026 · Fase 2, Etapa 2

- Banco da Fase 2 no projeto Supabase de teste: 34 tabelas e 39 políticas de RLS, nenhuma tabela sem RLS. Migrações versionadas em `supabase/migrations` (fundação, identidade, assinatura e planos, catálogo, RLS), semente só de teste em `supabase/seed.sql` e tipos gerados em `supabase/tipos-banco.ts`.
- Identidade espelhando `auth.users` por gatilho, número público do assinante aleatório e único, funções `eh_master`, `eh_administrador` e `tem_permissao` no banco com a mesma regra da Fase 1: negação individual vence a função.
- Privilégio mínimo: leitura pública só do catálogo publicado, dados de conta só do titular, governança só com permissão. Escrita privilegiada fica no servidor com `service_role`.
- Aplicação pela API de gerenciamento do Supabase, porque a máquina não tem Docker nem senha do banco. O SQL foi antes executado inteiro numa transação com rollback. Histórico de migrações do CLI pendente de baselining, instruções em `supabase/README.md`.
- Testes: ensaio completo das 5 migrações em transação revertida; aplicação real; conferência de 34 tabelas com RLS em todas e 39 políticas; teste de RLS aprovado cobrindo anônimo, titular, administrador sem permissão, administrador autorizado e negação individual, tudo revertido ao final. `supabase db reset` não executado por falta de Docker.

## 08/12/2026 · PROMPT 16 e autorização complementar

- Auditoria integral da Fase 1: matriz dos 157 requisitos com evidência ([HOMOLOGACAO_FASE_1.md](HOMOLOGACAO_FASE_1.md)), inventário das 220 rotas do catálogo com cobertura de testes ([INVENTARIO_TELAS_FASE_1.md](INVENTARIO_TELAS_FASE_1.md)), roteiro de homologação humana e roteiro com pessoas idosas (não realizado), backlog técnico da Fase 2 em INTEGRACOES_FUTURAS.
- Varreduras sem achados a corrigir: nenhum travessão em texto visível, emojis só no registro de humor, nenhum ícone com estética de IA, nenhum termo técnico nas telas do assinante, nenhum segredo nos arquivos nem no histórico do Git, nenhum dado pessoal real.
- Correções: entrada sem senha pelos perfis de demonstração recusada fora do desenvolvimento (DT-116); link "Ver todos" do Planner com alvo de toque de 48 px; testes para seis rotas que não eram abertas por endereço e para o cenário "contratar e ver na ficha".
- Otimização medida: pacote principal de 736,04 para 633,31 kB (215,48 para 191,43 kB comprimido) com repositórios administrativos e layout dos painéis sob demanda (DT-114). Limite por teste do Vitest em 15 s para a instabilidade sob carga (DT-115). Relatório em [RELATORIO_OTIMIZACAO_FASE_1.md](RELATORIO_OTIMIZACAO_FASE_1.md).
- Testes novos: alvos de toque de 48 px em 14 telas do assinante; ferramentas de desenvolvimento ausentes e painéis sob demanda no build de produção.
- Relatório final em [RELATORIO_FINAL_FASE_1.md](RELATORIO_FINAL_FASE_1.md). PD-129, PD-151 e PD-152 tratadas. Versão 0.16.0. Nenhuma dependência nova.
- Testes: 915 automatizados, 8 no build de produção e 1.211 verificações visuais, todos aprovados; `npm audit` sem vulnerabilidades.

## 08/12/2026 · PROMPT 15

- Aplicativo instalável: manifesto com nome, ícones comuns e mascaráveis gerados do logotipo oficial candidato sem deformar, abertura independente e orientação livre; service worker sem dependência nova, com lista do que guardar gerada no build e um cache por versão (DT-107, DT-112).
- Estratégias por tipo de recurso: arquivos da aplicação guardados na instalação, páginas com rede primeiro e casca guardada, mídias e dados privados ou financeiros nunca no cache do service worker (RN-13.6, DT-109).
- Abertura e reabertura sem internet depois da primeira abertura com conexão, inclusive em telas ainda não visitadas; correção do `Vary` que impedia a reabertura (DT-108).
- Atualização com escolha da pessoa ("Atualizar agora" ou "Depois"), sem recarregar no meio de uma anotação e sem tocar nos registros (RN-13.7, DT-110).
- Tela Sem internet (A79), ligada ao aviso de conexão; aviso dos painéis explica que os dados são deste aparelho.
- Meus downloads: ordenar pelos maiores, remover todos com confirmação sem tocar em diário, planner, favoritos e progresso, remoção automática dos antigos pela preferência, aviso de falta de espaço. Download automático do áudio do dia com o aplicativo aberto, respeitando internet, espaço e Wi-Fi informado pelo navegador (RN-13.8, RN-13.9, DT-113).
- Diagnóstico para o ADM Master: o pedido de ajuda leva instalação, uso sem internet, versão, downloads, espaço e pendências; o Monitoramento mostra este aparelho.
- Regra de conflitos da sincronização futura sem sobrescrita silenciosa (RN-13.10).
- Documento [PWA_E_OFFLINE.md](PWA_E_OFFLINE.md) com configuração, estratégias, condições, matriz de funcionalidades e segurança do armazenamento. Decisões DT-107 a DT-113; pendências PD-171 a PD-174. Versão 0.15.0. Nenhuma dependência nova.
- Testes: 907 automatizados (21 novos), 6 testes do aplicativo instalável no build de produção e 1.210 verificações visuais no Chrome, todos aprovados; `npm audit` sem vulnerabilidades (TESTES seção 4). Pacote principal em 736,04 kB (215,48 kB comprimido), PD-151.

## 08/12/2026 · PROMPT 14

- Painel Master (C02) com visão executiva ligada às listas (contas, assinaturas, vendas, receita contratada, remuneração FloxHub, conteúdos, automações, administradores, chamados, ocorrências, falhas e integrações), situação operacional sem métricas inventadas e navegação global; menu do ADM Master pelas áreas da seção 4 (DT-106).
- Governança (C03 a C09, C06M, C06S): administradores com convite, edição, funções, concessões e negações individuais, suspender, reativar, arquivar e restaurar com motivo e confirmação reforçada; funções dinâmicas com criar, editar, duplicar, arquivar e histórico com o que entrou e saiu; matriz por ambiente, área, módulo, ação e escopo; simulador de permissões sem gravar; catálogo de módulos; visão global de usuários. Tudo vale na próxima leitura da sessão (DT-102).
- Regra de resolução única em `utils/permissoes.ts`, usada pelo `pode`, pelo simulador e pela matriz (RN-19.3, DT-101). Sem elevação de privilégio: nenhum módulo exclusivo do ADM Master entra em função ou concessão; ninguém altera as próprias permissões.
- Sessão de suporte (C31, C32): o ADM Master abre com motivo e chamado opcional e vê as telas reais num quadro, com a identidade de leitura da conta atendida, sem senha, em largura de celular, tablet ou computador. Somente leitura na origem: dados íntimos chegam vazios, uso não é gravado, gravação local é recusada, ações administrativas são bloqueadas, não é possível sair da conta atendida. Início e fim na auditoria com correlação (RN-19.8 a RN-19.10, DT-103).
- Central de Logs e Auditoria (C23 a C26): eventos de entrada, saída, sessão, acesso negado, navegação, suporte e erros, mais todas as operações administrativas, em 19 categorias; filtros completos, detalhe, registros relacionados, linha do tempo, exportação CSV e impressão registradas; exemplos da demonstração identificados; nada editado ou apagado (RN-19.11 a RN-19.13, DT-104, DT-105).
- Plataforma: configurações gerais com efeito real (período padrão dos logs e aviso para a equipe), segurança (C10S) sem declarar segurança efetiva, integrações e canais não conectados e sem credenciais, monitoramento só com dados existentes, privacidade e LGPD com pedidos de exclusão e retenção em preparação, minha conta Master.
- Chamados: registro técnico da FloxHub (classificação, análise, evento relacionado e correção), nunca visível à pessoa (RN-19.16).
- Correções: nomes acessíveis que juntavam palavras por causa do espaço dentro do texto só para leitores de tela, nas telas novas e em três pontos antigos (mostrar senha e dois botões do Planner); texto oculto em tabelas que alargava a página no celular; e-mail longo sem quebra com texto extra grande.
- Regras RN-19.1 a RN-19.16; decisões DT-101 a DT-106; pendências PD-167 a PD-170. MAPA_DE_TELAS (221 telas), PERMISSOES, SEGURANCA_E_PRIVACIDADE, MODELO_DE_DADOS, ROADMAP, INDICE e STATUS atualizados. Versão 0.14.0. Nenhuma dependência nova.
- Testes: 886 automatizados (72 novos: 14 de regra, 13 de serviço, 31 de tela e 14 telas no axe) e 1.203 verificações visuais no Chrome, todos aprovados; `npm audit` sem vulnerabilidades (TESTES seção 4). Pacote principal em 732,52 kB (214,38 kB comprimido), PD-151.

## 08/12/2026 · PROMPT 13

- Split demonstrativo: remuneração da FloxHub = valor por mês da versão da regra × meses contratados, nunca percentual; o 365 fica com o restante (RN-18.1). Cálculo puro em `utils/split.ts` sobre as vendas do PROMPT 12, sem base paralela (DT-095).
- Versões da regra com vigência encadeada, responsabilidade pelas tarifas e motivo; só o ADM Master cria (C16, C17), nunca retroativa; o checkout grava a versão vigente no dia e venda antiga nunca é recalculada (RN-18.2, DT-096).
- Distribuição financeira (B40) com painel do 365 ligado às listas, distribuição por venda (B40V) com parcelas, tarifas por empresa, ajustes e lançamentos; simulador que não grava nada (B40S); conciliação do split venda a venda e conferência das carteiras (B40C). Venda incompatível, reservada por reembolso, estorno ou contestação, ou com tarifa sem responsável aparece em alerta.
- Carteiras calculadas só dos lançamentos (B41), extrato com saldo acumulado e exportação com colunas escolhidas (B42), recebimentos futuros com antecipação só calculada (B43). Cada empresa vê a própria carteira; o ADM Master consulta a do 365 somente para leitura (RN-18.10, DT-097).
- Saques simulados (B44, B44D, B45, C20): só da carteira própria, até o saldo e os limites de demonstração, com revisão, ciência explícita e pedido idempotente; conclusão calculada na leitura (RN-18.11, DT-098).
- ADM Master: beneficiários (C14, C15) com edição cadastral por motivo, painel financeiro FloxHub em C18 com as duas carteiras, configuração do provedor (C12) só com a verificação das capacidades e sem campo de credencial (DT-100). Dez relatórios do split em B46.
- Módulos novos `distribuicao_financeira` e `carteira` (delegáveis, carteira só no escopo `conta_365`); função Financeiro 365 com carteira e distribuição; Coordenação só consulta a distribuição.
- Correções: o valor reservado de uma venda retida somava a reserva de tarifa já contida no repasse; a mensagem de versão de regra não encontrada mostrava a versão de reserva em vez da guardada na venda.
- Regras RN-18.1 a RN-18.16; decisões DT-095 a DT-100; pendências PD-160 a PD-166. MAPA_DE_TELAS (217 telas), PERMISSOES, MODELO_DE_DADOS, ROADMAP, INDICE e STATUS atualizados. Versão 0.13.0. Nenhuma dependência nova.
- Testes: 814 automatizados (110 novos: 53 de regra, 21 de serviço, 24 de tela e 12 telas no axe) e 1.082 verificações visuais no Chrome, todos aprovados; `npm audit` sem vulnerabilidades (TESTES seção 4). Pacote principal em 694,05 kB (204,52 kB comprimido), PD-151.

## 08/12/2026 · PROMPT 12

- Central financeira (B37) com 18 indicadores, cada um com definição, critério de data e período, que abrem a lista com o mesmo filtro e o mesmo total (RN-17.12); 9 gráficos em reais com alternativa em tabela; alertas de reembolsos aguardando decisão, contestações e planos incompatíveis com a regra financeira. Previsão nunca se mistura com receita.
- Vendas (B38) a partir dos pagamentos do checkout, sem base paralela (DT-088): tentativas da mesma contratação viram uma venda só (RN-17.1, DT-089); filtros na URL, ordenação, paginação e exportação CSV registrada. Ficha da venda com pessoa do CRM, situação da venda, do pagamento e da assinatura separadas, transações, parcelas, divisão prevista pela regra guardada, conciliação, histórico e ações (cancelar cobrança em aberto, pedir e decidir reembolso, registrar ajuste) com justificativa; impressão.
- Transações (B39T) e cobranças PIX e cartão, recorrência, contas a receber, reembolsos, ocorrências (estornos e contestações), conciliação, tarifas e cupons (B39 e variações). Estados e transições em RN-17.2 e RN-17.3; parâmetros demonstrativos versionados por cobrança (DT-090); provedor simulado com liquidação e três diferenças de conciliação (DT-091); histórico somente inserção e ajustes como registros próprios (DT-092).
- ADM Master: financeiro consolidado (C18) com a regra financeira vigente, e conciliação (C19) e ocorrências (C21) reutilizando as telas da administração.
- Relatórios: 12 financeiros em B46, com aviso de que são gerenciais, período "Este ano", CSV e impressão ou PDF registrados antes de imprimir (DT-093).
- No app, Meus pagamentos mostra a situação do pedido de reembolso decidido pela equipe (em análise, aprovado ou recusado), sem a justificativa interna; o aviso de demonstração diz que nenhum valor é devolvido de verdade.
- Permissões novas por módulo e ação, conferidas no serviço (PERMISSOES, regras do PROMPT 12). `GraficoBarras` ganhou formato em reais e `FiltrosPainel` ganhou período padrão e observação, sem mudar as telas anteriores (DT-094).
- Correções: gráficos em reais que alargavam a página em 320 px com texto extra grande; definição de "cobrado" diferente da lista de contas a receber; período padrão dos relatórios financeiros diferente do da tela; página que lia o adaptador direto (agora pelo serviço); valores ausentes do provedor na conciliação.
- Regras RN-17.1 a RN-17.15; decisões DT-088 a DT-094; pendências PD-153 a PD-159. MAPA_DE_TELAS (213 telas), PERMISSOES, MODELO_DE_DADOS, ROADMAP, INDICE e STATUS atualizados. Versão 0.12.0. Nenhuma dependência nova.
- Testes: 704 automatizados (70 novos: 20 de regra, 16 de serviço, 22 de tela e 12 telas no axe) e 979 verificações visuais no Chrome, todos aprovados; `npm audit` sem vulnerabilidades (TESTES seção 4). A primeira rodada visual achou os gráficos em reais alargando a Central financeira em 320 px com texto extra grande; corrigido em `GraficoBarras` (no celular a barra vai para a linha de baixo) e a suíte completa foi repetida.

## 08/12/2026 · PROMPT 11

- Motor de distribuição individualizada com uma regra só para a tela Hoje, o processamento diário, o simulador e o histórico (DT-080): ordem de decisão, elegibilidade e motivo de cada exclusão; modos híbrido, calendário e histórico; ordem do mais antigo ou própria de cada pessoa; histórico da pessoa preservado em renovação, troca de plano e reativação; dia sem inédito registrado sem repetir (RN-16.1 a RN-16.7).
- Central de distribuição (B29) com dez indicadores ligados às listas, processar o dia, cobertura confirmada separada da projeção, por categoria, conteúdos ainda não usados, reserva por pessoa, revisão do acervo e execuções; Simular distribuição (B30) sem gravar nada; Histórico (B31) com filtros, paginação e exportação CSV registrada.
- ADM Master: Motor de distribuição (C22) com configuração versionada e motivo, versões e diagnóstico por número do assinante só com referências.
- "Cadastrar como conteúdo novo" no editor, com motivo e vínculo de origem; trocar o arquivo continua sendo nova versão (RN-16.3).
- Automações (B32 a B34, B33N, B34F): 28 gatilhos em cinco grupos, editor com prazo, segmento, canal, modelo, atraso, frequência e janela, composição do público, versões, ativar, pausar, desativar, arquivar e duplicar; fila idempotente com mensagem idêntica impedida, revalidação antes de sair, novas tentativas e resumo do processamento (RN-16.8 a RN-16.11, DT-082, DT-083).
- Modelos de mensagem (B33M, B33MN, B33ME) com variáveis autorizadas, prévia e validação; Notificações (B35) para envio avulso; Comunicações (B36) com indicadores, canais, preferências e consentimentos. E-mail e WhatsApp só em simulação.
- No app: sugestões "A partir do que você salvou e ouviu" em Explorar, só por favoritos e progresso, com motivo (RN-16.12); mudança de preferência de notificação registra consentimento com a versão do texto (DT-085). Pagamento confirmado cancela avisos de cobrança e vencimento (DT-084).
- Correções: aviso de conteúdo programado cancelado antes da publicação; aviso de áudio do dia depois de o dia passar; indicador "atendidos" sem lista; revisão de duplicados inundada por arquivos de amostra; diagnóstico que recusava o formato 365-12345678; editores que reiniciavam a cada renderização; paginação, grupos de campos e prévia de mensagem que alargavam a página em 320 px com texto extra grande (DT-087).
- Regras RN-16.1 a RN-16.17; decisões DT-080 a DT-087; pendências PD-147 a PD-152 e PD-145 resolvida. MAPA_DE_TELAS (203 telas), MATRIZ_DE_CONTEUDOS, PERMISSOES, MODELO_DE_DADOS, ROADMAP, INDICE e STATUS atualizados. Versão 0.11.0. Nenhuma dependência nova.
- Testes: 634 automatizados (86 novos: 75 de regra, serviço e tela e 11 telas no axe) e 888 verificações visuais no Chrome, todos aprovados; `npm audit` sem vulnerabilidades (TESTES seção 4).

## 07/12/2026 · PROMPT 10

- Central editorial (B14) com os 16 indicadores pedidos, cada um levando à lista com o mesmo critério; Alimentação do aplicativo (B14A) por área com gerenciar e pré-visualizar; Pendências editoriais (B14N) com link para o cadastro que resolve; Calendário editorial (B28) em dia, semana, mês e lista, com conflitos, datas sem programação e períodos sazonais.
- Base editorial única para app, Administração 365 e ADM Master (DT-074): o que a equipe salva aparece no app sem cópia. Biblioteca de conteúdos e editor com essenciais para publicar, fluxo com aprovação, programação em horário de Recife, despublicar, arquivar, restaurar, vínculos e histórico com versões (RN-15).
- Biblioteca de mídias com envio local validado (extensão, tipo, assinatura e tamanho; SVG e HTML recusados), metadados e direitos, troca de arquivo com versão guardada e remoção bloqueada quando há vínculo.
- Gestão de cada área: Tela Hoje (mensagens), áudios diários (reserva e programação), Evangelho por data, Espiritualidade, Mente, Pausa e Escola (categorias e coleções), séries, cursos, Travessias e retiros numa só estrutura, Explorar (áreas, destaques, recomendados, novidades), perguntas do diário (regras, programação, categorias), modelos do planner (versões) e categorias de metas, categorias e autores, Institucional (canais de suporte lidos pela Ajuda; situação dos textos institucionais).
- Pré-visualização (B15P) com as telas reais num quadro, celular ou computador, por plano e com texto ampliado; mostra rascunhos, não grava uso e só vale para a equipe dentro do quadro (DT-076).
- Permissões granulares por módulo e ação (novos `midias`, `autores`, `areas_app`, `institucional`; ações `despublicar`, `arquivar`, `previsualizar`), verificadas no serviço; publicar do rascunho exige aprovar. Menu, busca e "visualizar como" respeitam a ação exigida de cada tela (DT-079). Exportação CSV registrada da biblioteca de conteúdos e das pendências.
- Exportação CSV da Biblioteca de conteúdos e das Pendências editoriais, com os filtros da tela, escolha de colunas, permissão `exportar` verificada no serviço e operação registrada; só dados editoriais.
- Correções: datas das pendências e do histórico em dd/mm/aaaa; colunas de título das tabelas editoriais que quebravam letra a letra no celular; editor que abria "não encontrado" logo depois de salvar um item novo; tabelas e calendário que alargavam a página em 320 px; campos com largura mínima fixa; botão de desenvolvimento dentro da pré-visualização; Planos abre a matriz por `?aba=beneficios`.
- Regras RN-15.1 a RN-15.14; decisões DT-074 a DT-079; pendências PD-140 a PD-146, PD-088 e PD-129 atualizadas. MAPA_DE_TELAS (198 telas), MATRIZ_DE_CONTEUDOS, PERMISSOES, MODELO_DE_DADOS, DESIGN_COMPONENTES 5.2, ROADMAP e STATUS atualizados. Versão 0.10.0. Nenhuma dependência nova.
- Testes: 548 automatizados (91 novos: 22 de serviço, 44 de tela, 25 telas no axe) e 821 verificações visuais no Chrome (6 repetidas depois de o servidor de desenvolvimento reiniciar durante a execução; 56 repetidas depois dos últimos ajustes), todos aprovados; `npm audit` sem vulnerabilidades (TESTES seção 4).

## 07/12/2026 · PROMPT 09

- Dashboard (B04) com indicadores de posição e de movimento, filtros de período, plano, situação e segmento na URL, 9 gráficos em HTML com alternativa em tabela e atendimento. Cada número abre a lista que o forma, com o mesmo total, e a lista oferece "Voltar ao dashboard". Definições em RN-06.7 a RN-06.12 e na própria tela.
- Gestão de assinantes: Todos os assinantes (busca tolerante, filtros combináveis, ordenação, seleção, salvar como segmento, exportação CSV com escolha de colunas), ficha por seções, CRM com etiquetas manuais e calculadas, segmentos dinâmicos e estáticos, observações versionadas. Nada de diário ou dado emocional.
- Planos com versões (agora ou em data futura), histórico, duplicar, ativar, desativar, arquivar e matriz de conteúdos por plano; assinaturas, vencimentos, renovações (taxa com numerador e denominador) e cancelamentos por motivo; gestão de acessos com ações excepcionais justificadas e sem pagamento fictício; engajamento só com contagens autorizadas.
- Suporte: central, solicitações, histórico e pedido de ajuda com 8 situações, nota interna, encaminhamento à FloxHub e informações técnicas; no app, pedir ajuda e acompanhar os próprios pedidos (A82 a A84), separado do "Preciso de uma Pausa". ADM Master: fila "Com a FloxHub", ocorrências técnicas e prévia "visualizar como" de assinante e de administrador, somente leitura e registrada.
- Relatórios operacionais com referência, filtros e exportação registrada; busca global no cabeçalho, agrupada e limitada ao que o perfil pode ver. Permissões verificadas nos serviços (DT-070), com novos módulos `assinaturas`, `segmentos`, `observacoes`, `engajamento` e ação `encaminhar`.
- Correções: `Seletor` e `AreaTexto` repassavam `obrigatorio` ao HTML (agora mostram "(obrigatório)" como o `Campo`); estados "não encontrado" das telas novas viram título da página; abas administrativas quebram linha em telas estreitas; busca do cabeçalho vira botão no celular; "Carregando..." da pergunta do dia com contraste correto sobre a superfície clara.
- Regras RN-06.7 a RN-06.12 e RN-14; decisões DT-068 a DT-073; pendências PD-130 a PD-139 e PD-129 atualizada. PERMISSOES, MAPA_DE_TELAS (182 telas), MODELO_DE_DADOS, DESIGN_COMPONENTES 5.1, ROADMAP e STATUS atualizados. Versão 0.9.0. Nenhuma dependência nova.
- Testes: 457 automatizados (45 novos do PROMPT 09 e 21 telas novas no axe) e 675 verificações visuais no Chrome, todos aprovados; `npm audit` sem vulnerabilidades (TESTES seção 4).

## 07/12/2026 · PROMPT 08

- Perfil (A60) com identificação, atalhos da conta e da jornada; Editar perfil (A61) com nome, e-mail e celular, confirmação ao trocar e-mail ou celular.
- Minha Jornada 365 (A62), Meu progresso e Meu histórico: indicadores que abrem a lista dos registros que os formam, todos de uma fonte (`montarRegistros`), período em data civil de Recife, sem percentuais sem base. Meus favoritos e Meus downloads (A63, A64) com conteúdos removidos identificados.
- Minha assinatura (A65) com situação em detalhe, histórico, alertas de pagamento em aberto e de troca programada; Gerenciar renovação (só em plano recorrente, com confirmação ao ligar); Solicitar cancelamento com consequências claras, motivo opcional e sem obstáculos.
- Planos (A66) e checkout demonstrativo (A67 a A70): contratação, renovação antecipada, troca de plano no fim do período e reativação; PIX com imagem ilustrativa, código não pagável, prazo de 30 minutos e simulação do banco; cartões de demonstração (aprovado, recusado, falha); resultado com comprovante. Condições congeladas e chave sem duplicidade.
- Meus pagamentos e comprovantes (A71 a A73) com busca, período e situação, comprovante demonstrativo para baixar e pedido de reembolso em análise. Notificações (A74) por categoria e canal; Segurança e privacidade (A75, A76) com troca de senha, cópia dos dados e pedido de exclusão da conta.
- Ajuda com 24 tópicos em quatro grupos (13 novos); aviso de conteúdo de outro plano leva a Planos.
- Regras RN-02.11 a RN-02.17; decisões DT-063 a DT-067; pendências PD-122 a PD-129. MAPA_DE_TELAS, MATRIZ_DE_CONTEUDOS seção 11, MODELO_DE_DADOS, INTEGRACOES_FUTURAS, SEGURANCA_E_PRIVACIDADE e DESIGN_COMPONENTES atualizados. Versão 0.8.0. Nenhuma dependência nova.
- Testes: 391 automatizados e 536 verificações visuais (TESTES seção 4). Testes visuais que percorrem várias telas ganharam limite de tempo próprio.

## 07/12/2026 · Diretriz de acesso unificado e registro dos PROMPTS 08 a 16

- Login único: os três perfis entram e chegam a Hoje. Administrador 365 e ADM Master usam o aplicativo com a própria conta, com acesso institucional (RN-02.10): todos os planos liberados, sem assinatura, cobrança ou número de assinante, e fora das listas e indicadores de assinantes (RN-06.6).
- Registros pessoais por titular da sessão (`titularId`): contas administrativas têm diário, planner, favoritos, progresso e foto próprios. Elegibilidade usa `planoAcesso` e uma regra única de plano (`planoLibera`).
- Perfil: identificação da equipe e seção "Área administrativa" com "Acessar painel administrativo 365" e, para o Master, "Acessar ADM Master". Minha assinatura mostra "Acesso da equipe".
- Painéis: nome do ambiente aberto e "Voltar ao aplicativo" no cabeçalho; menu com o outro painel autorizado. Sem novo login. Acesso negado aponta para o painel ou para o app, conforme o perfil.
- Documentos: PERMISSOES seções 1 e 7, RN-02.10, RN-06.6, RF-013 a RF-016, ARQUITETURA seção 4, MAPA_DE_TELAS (A03, A60, B01, C01, ambiente 02), ícones no DESIGN_SYSTEM 12, TESTES. B01 e C01 deixam de ter rota própria.
- `docs/prompts/`: textos integrais dos PROMPTS 08 a 16, das duas diretrizes complementares e das duas autorizações, com o índice de execução.
- Testes: 16 novos de acesso unificado, 4 telas novas no axe e 6 no Playwright.

## 06/12/2026 · PROMPT 07

- Meu Diário (A33 a A37): pergunta de hoje estável por dia, escrita livre, resposta, reflexão de etapa e gratidão num editor único com rascunho automático e confirmação ao sair, registro com editar, baixar e excluir com confirmação, Minhas reflexões com busca local, filtro e calendário, calendário emocional sobre o registro de humor do PROMPT 05 com resumo descritivo, exportação em texto e CSV, página de privacidade e favoritos.
- Meu Planner (A38 a A47): meu dia com prioridades, adição rápida, observações e hábitos do dia; semana em lista vertical; mês com calendário e detalhes do dia; tarefas e compromissos com recorrência, reprogramação, cancelamento e reorganização por botões; metas por etapas ou andamento informado, com pausa, conclusão e arquivo; hábitos diários, em dias escolhidos ou semanais, com correção, pausa e frase descritiva; gratidão na mesma base do diário; lembretes dentro do aplicativo; histórico calculado; modelos que criam cópia pessoal.
- Integrações: reflexão da etapa (Escola e Travessias) no diário; anotação de aula passou a ser registro do diário; checklist de conteúdo vira tarefas.
- Privacidade e suporte: coleções por assinante no aparelho, fila sem texto, máscara para a sessão de suporte, estado técnico sem conteúdo, ocorrências de falha de salvamento só com código. Versão do aplicativo 0.7.0 exposta só no diagnóstico.
- Componente novo `CalendarioMensal`; `SeletorHumor` aceita data. Nenhuma dependência nova.
- Documentos: MATRIZ_DE_CONTEUDOS seção 10, SEGURANCA_E_PRIVACIDADE, MODELO_DE_DADOS, DT-056 a DT-062, PD-113 a PD-121, PD-110 atualizada.
- Testes: 302 automatizados e 419 verificações visuais (TESTES seção 4).

## 06/12/2026 · Diretriz permanente: sem efeitos decorativos

- DESIGN_SYSTEM 12.2 (nova) e CLAUDE.md: proibidos blur, vidro, glow, halos, pontos luminosos, degradês decorativos, luz sobre ícones, sombras luminosas e fundos abstratos artificiais. Seções 7, 13.2 e 13.3 ajustadas; DESIGN_COMPONENTES (CardPausaDiaria).
- Correção centralizada: capas sem fotografia passaram a superfície sólida com borda (áudios, vídeos, séries, cursos, jornadas, retiros, materiais, áreas do Explorar); cartão da pausa diária sem véu em degradê; botões de reproduzir e mini player sem sombra; halo do tutorial virou contorno sólido; vídeo de demonstração refeito com fundo sólido.
- Pendência PD-112 (logotipo com dourado metálico). Funcionalidades, navegação e regras de negócio sem alteração.
- Testes: 233 automatizados e 321 verificações visuais no Chrome, todos aprovados.

## 06/12/2026 · PROMPT 06

- Explorar (A54) com busca, continuar de onde parei, 7 áreas, destaques, recomendados, novidades e temas, tudo vindo da vitrine cadastrável. Busca (A55) sem acento, com filtros por tipo e ordenação no endereço. Bibliotecas (A56) de áudios, vídeos, leituras, e-books e ferramentas, com filtros e os áudios do dia já recebidos.
- Escola da Vida (A50), série (A51), aula (A52) e progresso (A53). Travessias (A57 a A59) e etapas de retiro, na mesma estrutura de coleção com cinco modos de liberação. Fortemente aparece em Bem estar e na Escola sem cópia.
- Player de vídeo com legendas e coordenação com o áudio; leitor de texto com letra ajustável e de PDF (A31); checklist interativo; materiais complementares; anotação privada por aula.
- Acesso por plano, período, edição e indisponibilidade; estados editoriais de RN-03.3 com pré-visualização preparada; biblioteca de mídias sem duplicação; ocorrências técnicas e diagnóstico para o ADM Master, sem dados pessoais.
- Mídias novas de demonstração: um vídeo sem narração com legenda e dois PDFs, gerados por `scripts/gerar-video-demo.mjs` e `scripts/gerar-materiais-demo.mjs`. Nenhuma dependência nova.
- Documento novo: [MATRIZ_DE_CONTEUDOS.md](MATRIZ_DE_CONTEUDOS.md). Decisões DT-049 a DT-055; pendências PD-101 a PD-111; RN-03.3 revista e RN-03.8 a RN-03.12.
- Testes: 233 automatizados e 321 verificações visuais (TESTES seção 4).

## 06/12/2026 · PROMPT 05

- Hoje (A16): data, saudação com nome e "!", mensagem do dia, "Sua pausa diária" com um toque para ouvir, humor opcional, seis módulos, continuar de onde parou, avatar do próprio assinante no cabeçalho.
- Avisos (A17), player completo (A18), mini player contínuo acima da navegação, Meu minuto com Deus (A20 a A26), Bem estar (A27 a A29), Preciso de uma Pausa (A48, A49), detalhe de conteúdo (A30), orientação "Quando procurar ajuda" (`/app/apoio`), categorias vindas do serviço.
- Motor de distribuição simulado (RN-04), uso pessoal numa fonte única, downloads reais com estados, histórico de práticas, favoritos e progresso.
- Mídia de demonstração gerada sem voz: `scripts/gerar-midias-demo.mjs` e três arquivos em `public/midias-demo/`.
- Diretriz de 06/12/2026 contra estética de IA: ícones trocados e regra em DESIGN_SYSTEM 12.1 e CLAUDE.md.
- Planner e Escola da Vida mostram "Este espaço está em preparação" até os PROMPTS 07 e 06.
- Decisões DT-041 a DT-048; pendências PD-093 a PD-100.
- Testes: 176 automatizados e 215 verificações visuais (TESTES seção 4).

## 06/12/2026 · Diretriz permanente: gestão integral, visão global e suporte do ADM Master

- Requisitos RF-321, RF-322 e RF-410 a RF-416 (origem D).
- MAPA_DE_TELAS: correspondência editorial (tela, conteúdo dinâmico, módulo, prompt) e telas C31 e C32 (total 163).
- PERMISSOES seção 6 (sessão de suporte), SEGURANCA seção 1.1, ROADMAP com o que cada prompt (09, 10, 11, 14, 15, 16) incorpora, sem mudar a divisão. TESTES seção 2 com os casos novos. CLAUDE.md com duas regras permanentes.
- Pendências PD-090 e PD-091. Nada implementado em código.

## 06/12/2026 · PROMPT 04

- Entrada do assinante: abertura, boas-vindas, entrar, cadastro em 3 etapas, foto do perfil, recuperação e nova senha simuladas, "Não lembro meu e-mail", tutorial de 9 etapas, instalar no celular, Ajuda com 12 tópicos, Ajustar visualização pública, termos e privacidade demonstrativos.
- Área do assinante: Minha assinatura (leitura, sem contratação), Minha foto, Ajuda dentro do app, avisos de assinatura e restrição de Hoje e Explorar conforme a situação, convite para notificações, atalho para a apresentação.
- Base demonstrativa local com contas, senhas derivadas (PBKDF2), fotos e situações simuladas; sessão com "Manter minha conta conectada"; número do assinante gerado na criação da conta.
- Novos componentes e funcionalidades: CampoSenha; Campo com `obrigatorio` e `acessorio`; CaixaSelecao com erro; acesso, tutorial, perfil, instalação, ajuda, assinaturas, notificações e legal em `src/features/`. Abas do app quebram linha em telas estreitas.
- Desenvolvimento: simulador de situação da assinatura no painel, acesso de demonstração recolhido em Entrar.
- Decisões DT-033 a DT-040; pendências PD-087 a PD-089 e PD-092; PD-011, PD-013, PD-020, PD-021 e PD-023 atualizadas.
- Testes: 123 automatizados e 111 verificações visuais (TESTES seção 4).

## 05/12/2026 · PROMPT 03

- Fundação do frontend: Tailwind CSS 4 a partir dos tokens, React Router com telas sob demanda, Lucide, idb, fontes auto-hospedadas, ESLint e ferramentas de teste (DT-021 a DT-032).
- Estrutura `src/` por camadas: app, routes, layouts, pages, features, components, hooks, contexts, services, adapters, storage, types, utils, mocks, styles, config, tests.
- Tokens do Design System em `src/styles/tokens.css` e `global.css`; temas assinante, admin e master; contraste ampliado, três tamanhos de texto e redução de movimento.
- 35 componentes de interface reutilizáveis (lista em STATUS seção 5), três layouts, guardas por ambiente e por módulo, sessão demonstrativa com três perfis e autorização centralizada (auditoria exclusiva do Master).
- Armazenamento local: IndexedDB versionado com fila de sincronização; preferências em `localStorage`.
- Visualizações iniciais: abertura, entrar, Hoje, Explorar, Diário, Perfil, Ajustar visualização, painel e assinantes da Administração 365, Painel Master, Logs e auditoria, páginas de acesso negado e não encontrada. Catálogo interno em `/dev/design-system` (só desenvolvimento).
- Removido o painel provisório `src/PainelAcompanhamento.tsx` (DT-014). Favicon e ícone Apple provisórios a partir do logotipo candidato.
- Testes: 57 automatizados e 51 verificações visuais no Chrome (TESTES seção 4).
- Pendências PD-083 a PD-086.

## 05/12/2026 · PROMPT 02

- 5 imagens de referência das telas encontradas em Downloads, copiadas para `referencias/imagens-do-aplicativo/` e analisadas.
- `DESIGN_SYSTEM.md` reescrito como versão 1.0: análise das referências, paleta com 48 pares de contraste verificados, tipografia, espaçamentos, tokens, três ambientes, acessibilidade, Ajustar visualização, estados, player, offline, ícones, imagens, dados e finanças, responsividade, UX writing e especificações conceituais de 6 telas.
- Criado `DESIGN_COMPONENTES.md` com a especificação dos componentes.
- Decisões DT-015 a DT-020; pendências PD-007 a PD-009 e PD-014 a PD-017; PD-002 resolvida.
- Nenhuma tela implementada, nenhuma dependência instalada.

## 05/12/2026 · Move _redirects

- `_redirects` movido da raiz para `public/`.

## 05/12/2026 · Repositório e servidor local (pedido da responsável)

- Repositório git próprio criado e ligado a github.com/FloxHubTec/365todosantodia, preservando o `_redirects` já existente no remoto.
- Criados `.gitignore`, `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/PainelAcompanhamento.tsx`.
- Instaladas as dependências base (DT-012). `npm audit`: 0 vulnerabilidades.
- Servidor local em http://127.0.0.1:5173 com painel provisório de acompanhamento.

## 05/12/2026 · PROMPT 01-A (complementar)

- Criado `docs/TOKEN_EFFICIENCY.md` com a estratégia de eficiência de contexto.
- Criado `docs/INDICE.md`, índice central com a fonte oficial de cada assunto.
- Criado `.claude/settings.json` bloqueando a leitura de pastas geradas (node_modules, dist, coverage, caches).
- `CLAUDE.md` passou a referenciar o índice e a diretriz de eficiência.
- `STATUS_DO_PROJETO.md` ganhou protocolo de retomada de sessão.

## 05/12/2026 · PROMPT 01

- Diretório inspecionado: estava vazio.
- Criados `CLAUDE.md`, `README.md` e os 15 documentos obrigatórios em `docs/`.
- Criada a pasta `referencias/` com subpastas e inventário.
- Copiado logotipo candidato de `~/Downloads` para `referencias/logotipo/` (aprovação pendente).
- Registrada a diretriz permanente de comunicação e UX writing.
- Nenhuma tela implementada. Nenhuma dependência instalada. Nenhuma integração realizada.
