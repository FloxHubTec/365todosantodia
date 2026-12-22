# Regras de negócio

Legenda: **[C]** confirmado pela responsável no PROMPT 01. **[P]** proposta técnica, depende de validação. **[PD-xxx]** pendência registrada em [PENDENCIAS.md](PENDENCIAS.md).

Na Fase 1 todas as regras são simuladas no frontend. Na Fase 2 a autoridade de cada regra é o backend.

## RN-01 Identificação do assinante

| ID | Regra | |
|---|---|---|
| RN-01.1 | Cada assinante tem um UUID interno (técnico) e um número público exclusivo | [C] |
| RN-01.2 | Formato do número público: `365-XXXXXXXX`, com 8 dígitos aleatórios, sem sequência de cadastro | [C] |
| RN-01.3 | Na Fase 2 o número é gerado no backend, com verificação de unicidade e nova tentativa em caso de colisão | [C] |
| RN-01.4 | O número nunca muda: renovação, troca de plano, cancelamento, expiração e reativação preservam o número | [C] |
| RN-01.5 | O número não é senha nem prova de autorização. Nenhuma ação sensível pode ser liberada só com ele | [C] |
| RN-01.6 | Na Fase 1 os números são fictícios e únicos dentro dos dados simulados | [C] |
| RN-01.7 | Propõe-se que o primeiro dígito não seja zero, para evitar perda em planilhas | [P] |

## RN-02 Assinatura e acesso

| ID | Regra | |
|---|---|---|
| RN-02.1 | Planos, preços, duração em meses e benefícios são configuráveis. Nenhum valor comercial definitivo está aprovado | [C] |
| RN-02.2 | Estados propostos da assinatura: `pendente`, `ativa`, `em_atraso`, `expirada`, `cancelada`, `suspensa` | [P] |
| RN-02.3 | Cancelamento: proposta de manter acesso até o fim do período já pago | [P] [PD-020] |
| RN-02.4 | Período de carência após o vencimento antes de `expirada`: a definir | [PD-021] |
| RN-02.5 | Reativação mantém número, histórico, diário, planner, progresso e histórico de distribuição | [C] |
| RN-02.6 | Troca de plano: regra de proporcionalidade (pro rata) a definir | [PD-022] |
| RN-02.7 | Confirmação de pagamento só vale quando validada pelo backend (webhook do gateway). A interface nunca libera acesso por conta própria na Fase 2 | [C] |
| RN-02.8 | Diário e planner continuam acessíveis ao assinante com assinatura expirada? A definir. Proposta: sim, em modo leitura e exportação, porque são dados do próprio titular | [P] [PD-023] |
| RN-02.9 | Conteúdo fora do plano mostra tela de acesso restrito com caminho para conhecer os planos, sem linguagem de cobrança agressiva | [P] |
| RN-02.10 | Acesso institucional: administrador 365 ativo e ADM Master usam o aplicativo com a própria conta sem assinatura comercial e com todos os planos liberados (plano de acesso `acesso-institucional`). Não recebem número de assinante, não geram assinatura, cobrança, venda, renovação, remuneração FloxHub nem distribuição financeira, e não entram em listas ou indicadores de assinantes. Administrador suspenso perde o acesso institucional. Diretriz de acesso unificado (PERMISSOES seção 7) | [C] |
| RN-02.11 | Condições contratadas são congeladas na contratação: plano, versão do plano, duração, valor, benefícios, cobrança, método, parcelas e versão da regra financeira. Mudanças posteriores no catálogo nunca alteram contratações anteriores | [C] |
| RN-02.12 | A operação (contratação, renovação, troca de plano, reativação) é decidida pela situação da assinatura e recalculada no servidor; a tela não decide sozinha. Iniciar um pagamento nunca ativa a assinatura: a primeira contratação fica `pendente` até a confirmação | [C] |
| RN-02.13 | Vigência (proposta da Fase 1, PD-123): renovação antes do vencimento soma ao período restante; contratação e reativação começam na confirmação; troca de plano começa no fim do período atual, sem cobrança proporcional, crédito ou devolução automáticos | [P] [PD-022] [PD-123] |
| RN-02.14 | Renovação automática só existe em plano de cobrança recorrente, começa desligada e só liga com confirmação da pessoa. Parcelar um plano de pagamento único não é recorrência | [C] |
| RN-02.15 | Pagamento sem duplicidade: mesma chave devolve o mesmo pagamento e cobrança igual em aberto é reaproveitada. PIX demonstrativo vale 30 minutos (PD-122) e expira na leitura. Confirmado não é liquidado | [C] |
| RN-02.16 | Cancelamento com motivo opcional, sem obstáculos; mantém acesso até o vencimento (PD-020) e desliga a renovação. Não devolve valores (reembolso é pedido à parte) e não exclui a conta | [P] [PD-020] |
| RN-02.17 | Pedido de reembolso só para pagamento confirmado, fica em análise e nunca é aprovado automaticamente. Pedido de exclusão da conta é registrado e depende de nova confirmação; registros com obrigação legal de guarda seguem a política a definir (PD-127) | [P] [PD-124] [PD-127] |

## RN-03 Conteúdos

| ID | Regra | |
|---|---|---|
| RN-03.1 | Todo conteúdo tem identificador único e os campos: título, autor, descrição, categoria, subcategoria, palavras-chave, tipo de mídia, arquivo, duração, data de produção, data de publicação, tipo de conteúdo, elegibilidade, planos autorizados, permissão de reutilização, validade e status editorial | [C] |
| RN-03.2 | Classificação temporal: `atemporal`, `sazonal`, `data_especifica`, `sequencial`, `exclusivo` | [C] |
| RN-03.3 | Status editorial (PROMPT 06): `rascunho`, `incompleto`, `aguardando_publicacao`, `programado` (com data e hora de publicação), `publicado`, `despublicado`, `arquivado`. O assinante vê só `publicado` e `programado` com data alcançada, em listas, busca, vitrine e endereço direto. Substitui a proposta anterior (`em_revisao`, `aprovado`, `agendado`) | [P] |
| RN-03.4 | Categorias e subcategorias são dados, nunca fixas no código | [C] |
| RN-03.5 | Download só é oferecido para conteúdos com permissão de download e para assinantes elegíveis | [C] |
| RN-03.6 | O autor exibido é o cadastrado no conteúdo. A plataforma admite outros autores além do Padre Alex | [C] |
| RN-03.7 | A data de produção de conteúdos atemporais não é exibida ao assinante | [C] |
| RN-03.8 | Um conteúdo tem uma categoria principal e pode ter categorias secundárias e várias bibliotecas do Explorar. Aparecer em vários lugares nunca duplica o cadastro nem o arquivo ([MATRIZ_DE_CONTEUDOS](MATRIZ_DE_CONTEUDOS.md) seção 1) | [P] |
| RN-03.9 | Conteúdo marcado "só em coleção" aparece apenas dentro da série, Travessia ou retiro, nunca solto em listas e busca | [P] |
| RN-03.10 | Liberação das etapas de coleções: imediata, sequencial, diária (a partir do início da pessoa), por datas ou calendário coletivo. Etapa fechada mostra quando abre, nunca um erro | [P] |
| RN-03.11 | Conclusão de coleção conta só as etapas incluídas no plano da pessoa; a data da primeira conclusão de cada etapa não muda. Concluir uma etapa vale para aquela coleção | [P] |
| RN-03.12 | Acesso a conteúdo e coleção: plano, indisponibilidade temporária, validade, período (antes, durante, depois) e acesso após o período por edição. Mensagens em linguagem simples; sem oferta de venda na Fase 1 | [P] |

## RN-04 Motor de Distribuição Inteligente 365

Objetivo: reutilizar o acervo sem apresentar como novo um áudio diário que o assinante já recebeu.

### Regras confirmadas [C]

| ID | Regra |
|---|---|
| RN-04.1 | Verificar elegibilidade do assinante (plano, situação da assinatura, validade do conteúdo) |
| RN-04.2 | Consultar o histórico individual de distribuição antes de escolher |
| RN-04.3 | Não repetir involuntariamente um conteúdo já distribuído ao mesmo assinante |
| RN-04.4 | Permitir distribuir um conteúdo antigo a quem ainda não o recebeu |
| RN-04.5 | Respeitar calendário religioso, datas específicas, sequência das jornadas e restrições do plano |
| RN-04.6 | Diferenciar data de produção e data de disponibilização |
| RN-04.7 | O assinante pode ouvir voluntariamente conteúdos antigos pela biblioteca, sem que isso conte como distribuição nova |
| RN-04.8 | O histórico individual é preservado em renovação e reativação |
| RN-04.9 | Não gerar duas distribuições para o mesmo evento (chave única: assinante + data + tipo de espaço, por exemplo "áudio do dia") |
| RN-04.10 | Quando não houver conteúdo inédito elegível: sinalizar à administração e **não repetir automaticamente** |
| RN-04.11 | Modo inicial: distribuição híbrida (calendário atual combinado com histórico individual), mantido configurável |

### Ordem de decisão proposta para o áudio do dia [P]

Para o assinante S no dia D (fuso America/Recife):

1. Se já existe distribuição de S para D, devolver a mesma (idempotência).
2. Conteúdo de `data_especifica` marcado para D (ex.: Natal, Sexta-feira Santa), elegível e não recebido por S.
3. Conteúdo programado no calendário editorial para D, elegível e não recebido por S.
4. Conteúdo `sazonal` cuja janela inclui D (ex.: Quaresma, Advento), elegível e não recebido, pela ordem editorial.
5. Conteúdo `atemporal` com reutilização permitida, elegível e não recebido, pela ordem editorial definida (proposta: mais antigo primeiro, para aproveitar o acervo).
6. Nada encontrado: registrar ocorrência "sem conteúdo inédito elegível" para S em D, exibir à administração e mostrar ao assinante uma mensagem acolhedora com sugestão da biblioteca. Texto exato a validar [PD-030].

Conteúdos `sequencial` pertencem a Travessias e retiros e seguem a etapa do assinante, não o áudio do dia. Conteúdos `exclusivo` só entram para planos autorizados.

### Itens administrativos do motor [C]

Biblioteca centralizada, calendário editorial, publicações programadas, conteúdos disponíveis para reutilização, cobertura editorial (quantos dias de inéditos restam por perfil de assinante), necessidade de produção, categorias com poucos conteúdos, assinantes sem inéditos elegíveis, prévia da distribuição, histórico e sugestões editoriais.

## RN-05 Privacidade do diário e dados emocionais

| ID | Regra | |
|---|---|---|
| RN-05.1 | Registros do diário, humor e sentimentos são privados do titular | [C] |
| RN-05.2 | Esse conteúdo nunca aparece em telas administrativas, relatórios, CRM, marketing, automações ou logs, para nenhum perfil, incluindo ADM Master | [C] |
| RN-05.3 | Logs podem registrar apenas o fato técnico (ex.: "registro criado", sem texto e sem humor) quando necessário para sincronização | [P] |
| RN-05.4 | Indicadores agregados de uso do diário (ex.: quantidade de assinantes que usaram o diário na semana) dependem de decisão. Proposta: permitidos somente agregados, sem conteúdo e sem humor | [P] [PD-031] |
| RN-05.5 | O assinante pode exportar e excluir os próprios registros | [C] |

## RN-06 Dashboards e indicadores

| ID | Regra | |
|---|---|---|
| RN-06.1 | Todo indicador tem detalhamento correspondente e é clicável quando relevante | [C] |
| RN-06.2 | O total exibido é igual ao total da lista detalhada com o mesmo filtro | [C] |
| RN-06.3 | Listas de detalhamento têm filtros, busca, paginação e exportação quando autorizada | [C] |
| RN-06.4 | Proibido indicador decorativo ou com número desconectado de dados | [C] |
| RN-06.5 | Indicador e lista usam a mesma função de consulta, para garantir RN-06.2 | [P] |
| RN-06.6 | Indicadores separam usuários cadastrados, assinantes pagantes, administradores e contas com acesso institucional (RN-02.10). Conta administrativa nunca conta como assinante pagante | [C] |
| RN-06.7 | Indicadores de **posição** mostram a base hoje e não mudam com o período; indicadores de **movimento** contam eventos dentro do período escolhido. A tela diz qual é qual | [C] PROMPT 09 |
| RN-06.8 | Definições (iguais às da tela "Como cada número é calculado", fonte `utils/indicadores.ts`): contas = pessoas cadastradas sem contas da equipe; ativas = situação ativa hoje, inclusive as que vencem em breve e as liberadas pela equipe; sem assinatura = nunca teve assinatura; vencendo = ativas que vencem em até 30 dias (já contadas em ativas); em atraso; expiradas; canceladas = cancelamento pedido, acesso até o vencimento; acesso recente = último acesso em até 7 dias; pedidos de ajuda abertos = não resolvidos nem encerrados, de qualquer data | [C] PROMPT 09 |
| RN-06.9 | Movimento: novos cadastros (contas criadas), novos assinantes (primeira contratação), renovações (cada uma conta uma vez), reativações (expirada ou cancelada que voltou a valer), cancelamentos (pedidos feitos) e pedidos de ajuda resolvidos, todos no período | [C] PROMPT 09 |
| RN-06.10 | Taxa de renovação = renovações registradas no período ÷ (renovações registradas + assinaturas que venceram no período e ficaram expiradas, em atraso ou canceladas). Sem base no período, a taxa não é calculada e a tela diz "Sem base no período" (`resumirRenovacoes` em `utils/indicadores.ts`) | [C] PROMPT 09 |
| RN-06.11 | Filtros conflitantes resultam em zero, sem link e sem erro. O indicador carrega na URL os mesmos critérios da lista e o período, para a volta ao dashboard manter o contexto | [C] PROMPT 09 |
| RN-06.12 | Gráficos são barras em HTML com valor visível, legenda, unidade e alternativa em tabela; cada valor abre os registros que o formam | [C] PROMPT 09 |

## RN-07 Automações e comunicação

| ID | Regra | |
|---|---|---|
| RN-07.1 | Cada automação tem: nome, gatilho, público, canal, mensagem, agendamento, frequência, condições, status, histórico, resultado, tratamento de falhas e controle de duplicidade | [C] |
| RN-07.2 | Gatilhos previstos: boas-vindas, orientação de instalação, confirmação de assinatura, liberação de acesso, distribuição de conteúdo, nova jornada, lembrete de vencimento, assinatura expirada, renovação, reativação, confirmação de pagamento, relacionamento | [C] |
| RN-07.3 | Canais: notificação no app, WhatsApp e e-mail (os dois últimos na Fase 2) | [C] |
| RN-07.4 | Prazos configuráveis (ex.: lembrete X dias antes do vencimento) | [C] |
| RN-07.5 | Comunicações de cobrança são canceladas automaticamente quando a assinatura é regularizada | [C] |
| RN-07.6 | Respeitar consentimento e preferências de comunicação de cada assinante por canal | [C] |
| RN-07.7 | Nenhum envio real na Fase 1 | [C] |
| RN-07.8 | Chave de duplicidade proposta: automação + assinante + evento de origem | [P] |
| RN-07.9 | Proibido usar diário ou dados emocionais como gatilho ou segmentação | [C] |

## RN-08 Governança administrativa

| ID | Regra | |
|---|---|---|
| RN-08.1 | A FloxHub é o ADM Master e autoridade máxima | [C] |
| RN-08.2 | Somente a FloxHub cria administradores e funções, concede e revoga permissões, suspende administradores, define módulos acessíveis, configura integrações e beneficiários, altera o split e consulta logs | [C] |
| RN-08.3 | Funções são dinâmicas. Permissões por administrador, função, módulo, ação e escopo de dados | [C] |
| RN-08.4 | Nenhum administrador subordinado eleva as próprias permissões ou altera o ADM Master | [C] |
| RN-08.5 | A Central de Logs e Auditoria não é delegável, nem por função personalizada | [C] |
| RN-08.6 | Ocultar elemento na interface não é segurança | [C] |

Detalhamento em [PERMISSOES.md](PERMISSOES.md).

## RN-09 Logs e auditoria

| ID | Regra | |
|---|---|---|
| RN-09.1 | Exclusivo do ADM Master | [C] |
| RN-09.2 | Registros imutáveis, sem edição manual. Inclui as ações do próprio ADM Master | [C] |
| RN-09.3 | Nunca registrar senhas, tokens, credenciais, chaves privadas, número completo de cartão, CVV, conteúdo do diário ou registros emocionais | [C] |
| RN-09.4 | Minimização de dados e política de retenção a definir | [C] [PD-040] |
| RN-09.5 | Toda exportação de logs gera um novo registro de log | [P] |

## RN-10 Financeiro

| ID | Regra | |
|---|---|---|
| RN-10.1 | Distinguir: valor contratado, valor bruto pago, valor líquido, valor a receber, valor disponível, valor transferido, tarifas, ajustes e devoluções | [C] |
| RN-10.2 | Valores em centavos inteiros | [C] |
| RN-10.3 | Sem custódia própria: a movimentação é feita pelo provedor de pagamento | [C] |
| RN-10.4 | Carteira no gateway é diferente de conta bancária de destino | [C] |
| RN-10.5 | Nenhuma empresa saca recursos da outra | [C] |
| RN-10.6 | Confirmação de pagamento validada somente pelo backend | [C] |
| RN-10.7 | Nenhuma cobrança real e nenhum número real de cartão na Fase 1 | [C] |

## RN-11 Split financeiro

Beneficiárias iniciais: **FloxHub** e **365 Todo Santo Dia**. [C]

### Fórmula [C]

```
repasse_bruto_floxhub = valor_por_mes_floxhub × meses_contratados
repasse_bruto_365     = valor_bruto_assinatura − repasse_bruto_floxhub
```

Com `valor_por_mes_floxhub` = R$ 45,00 (4500 centavos) na regra vigente inicial.

### Exemplos demonstrativos (não são preços comerciais) [C]

| Plano | Meses | Valor bruto | FloxHub | 365 |
|---|---|---|---|---|
| Mensal | 1 | R$ 120,00 | R$ 45,00 | R$ 75,00 |
| Trimestral | 3 | R$ 300,00 | R$ 135,00 | R$ 165,00 |
| Anual | 12 | R$ 1.440,00 | R$ 540,00 | R$ 900,00 |

Valores brutos, sem tarifas.

### Regras complementares

| ID | Regra | |
|---|---|---|
| RN-11.1 | O valor por mês da FloxHub é parametrizável somente pelo ADM Master | [C] |
| RN-11.2 | Cada regra de split tem versão, data de início e data de fim de vigência | [C] |
| RN-11.3 | A transação guarda a versão da regra aplicada. Novas regras nunca recalculam transações passadas | [C] |
| RN-11.4 | Preparar para pagamento à vista, parcelado, recorrente, liquidação proporcional, tarifas, antecipações, reembolsos, estornos e contestações | [C] |
| RN-11.5 | Responsável por tarifas, estornos e antecipações: a definir. Não assumir que uma empresa arca com tudo | [C] [PD-050] |
| RN-11.6 | Se o valor bruto de um plano for menor que `45 × meses`, o sistema bloqueia o cadastro do plano com aviso. Comportamento final a validar | [P] [PD-051] |
| RN-11.7 | Cupons e descontos: a definir se reduzem só a parte do 365 ou ambas | [PD-052] |
| RN-11.8 | Parcelamento: proposta de distribuir cada parcela na proporção do total (FloxHub/total), com arredondamento em centavos e a diferença de arredondamento ajustada na última parcela | [P] [PD-053] |
| RN-11.9 | Reembolso parcial: regra de rateio a definir | [PD-054] |
| RN-11.10 | O cálculo é demonstrado no frontend na Fase 1. Na Fase 2 o split é configurado no gateway pelo backend | [C] |

## RN-12 Transparência financeira

| ID | Regra | |
|---|---|---|
| RN-12.1 | As duas empresas veem todas as vendas, assinantes, planos, valores brutos, distribuição por venda, tarifas pertinentes e situação das transações | [C] |
| RN-12.2 | O administrador financeiro do 365 pode: consultar vendas e divisão, ver saldo, extrato e recebimentos futuros da própria conta, solicitar e consultar saques próprios, exportar relatórios da própria conta e demonstrativos gerais de vendas | [C] |
| RN-12.3 | A FloxHub tem visão consolidada | [C] |
| RN-12.4 | A equipe do 365 não acessa credenciais, saldos privados externos ou movimentações particulares da FloxHub | [C] |

## RN-14 Gestão de assinantes, planos, acessos e suporte (PROMPT 09)

| ID | Regra | |
|---|---|---|
| RN-14.1 | Etiquetas manuais nunca classificam emoção, saúde, fé, diário ou vulnerabilidade. Etiquetas calculadas (novo assinante, renovação próxima, renovação pendente, atendimento em andamento, assinatura reativada, contratação não concluída) vêm das regras e não são guardadas | [C] |
| RN-14.2 | Segmento dinâmico guarda critérios e é recalculado a cada uso; segmento estático guarda as pessoas escolhidas | [C] |
| RN-14.3 | Observações administrativas guardam versões; nenhuma versão é apagada. Visibilidade "só FloxHub" é vista apenas pelo ADM Master | [C] |
| RN-14.4 | Alterar preço, condições ou situação de um plano cria nova versão, agora ou em data futura. Quem já assinou mantém a versão contratada até a renovação. Desativar ou arquivar não cancela assinaturas existentes; plano arquivado sai das listas, não aceita nova contratação e pode ser restaurado | [C] |
| RN-14.5 | Preço em centavos inteiros e maior que zero; nome único entre planos não arquivados; ao menos uma forma de pagamento e um benefício; parcelas só no cartão e nunca em cobrança recorrente (validação em `utils/planos.ts`) | [C] |
| RN-14.6 | Ações excepcionais de acesso (liberação, extensão, suspensão, restauração) exigem justificativa de 10 caracteres ou mais, nunca criam pagamento ou receita e ficam registradas | [C] [PD-137] |
| RN-14.7 | Pedido de ajuda tem 8 situações (recebido, em atendimento, aguardando informações, encaminhado à FloxHub, em análise técnica, resolvido, encerrado, reaberto) e transições definidas em `utils/suporte.ts`. Só o ADM Master marca "em análise técnica". O histórico só cresce | [C] |
| RN-14.8 | A pessoa vê só os próprios pedidos e só interações públicas; notas internas, responsável e contexto técnico nunca aparecem para ela. A resposta da pessoa a um pedido aguardando informações devolve o pedido ao atendimento | [C] |
| RN-14.9 | Informações do aparelho só são enviadas com consentimento marcado no pedido e não identificam o aparelho | [C] |
| RN-14.10 | Exportação CSV usa separador ponto e vírgula, escolhe colunas, avisa quando há dados de contato e registra quem exportou, quando, quantas linhas, colunas e filtros, sem guardar o conteúdo | [C] |
| RN-14.11 | Prazo de atendimento (SLA) não é calculado na Fase 1 | [C] [PD-134] |

## RN-15 Gestão editorial (PROMPT 10)

| ID | Regra | |
|---|---|---|
| RN-15.1 | Salvar nunca publica. Item novo vira `rascunho`, ou `incompleto` quando falta algo essencial; item `publicado` ou `programado` só aceita alteração que mantenha os essenciais; `arquivado` não é editado sem restaurar | [C] |
| RN-15.2 | Essenciais para publicar: título, descrição, autor e categoria existentes; arquivo coerente com o tipo (áudio, vídeo, PDF) e não removido; vídeo com legenda; leitura com texto; exercício com roteiro, lista ou texto; data quando a classificação é por data; período válido quando sazonal. Coleções: finalidade, etapas com conteúdo ou texto e datas quando a liberação exige | [C] |
| RN-15.3 | Fluxo: rascunho completo → aguardando publicação (aprovar) → publicado ou programado (data e hora futuras em Recife). Publicar ou programar direto do rascunho exige também a ação `aprovar`. Despublicar tira do app; arquivar tira de listas e só volta por restaurar | [C] [PD-146] |
| RN-15.4 | Excluir só vale para item nunca publicado e sem vínculos; o restante é arquivado. Exceção (22/12/2026): o ADM Master pode excluir conteúdo ou jornada já publicados, com confirmação. Mídia usada por conteúdo, coleção ou legenda não pode ser removida, e a tela mostra onde é usada | [C] |
| RN-15.5 | Trocar o arquivo de uma mídia cria nova versão e guarda a anterior, só quando é o mesmo material; material diferente é novo conteúdo. O áudio do dia já entregue guarda a versão recebida | [C] |
| RN-15.6 | Toda alteração guarda autor, data, ação, resumo e a versão anterior do item | [C] |
| RN-15.7 | Evangelho pertence a uma data. O áudio associado precisa ser da mesma data; conteúdo atemporal nunca é apresentado como Evangelho do dia. Texto bíblico só com fonte e tradução informadas (PD-032) | [C] |
| RN-15.8 | Programação do áudio do dia e da pergunta do diário: um item por data, só itens que estarão publicados na data. Conflitos (dia duplicado, item fora do ar, item removido) aparecem no calendário e nas pendências | [C] |
| RN-15.9 | Ordem da pergunta do dia: dia específico, programada pela equipe, da jornada em andamento, do tema vigente e, por fim, de qualquer dia ainda não recebida. Editar a pergunta não altera respostas já dadas | [C] |
| RN-15.10 | Modelo do planner: mudar título ou itens cria nova versão; cópias pessoais já feitas não mudam | [C] |
| RN-15.11 | Quais planos acessam cada conteúdo é definido só na matriz de Planos (B09); o editor mostra os planos efetivos, sem segunda fonte | [C] |
| RN-15.12 | Textos são limpos de marcação e caracteres de controle ao salvar. Canais de suporte só em `https://wa.me/` com dígitos, `mailto:` ou `tel:` | [C] |
| RN-15.13 | Pré-visualização só para a equipe, dentro do quadro da administração: mostra itens não publicados, não grava progresso, favoritos, distribuição, diário ou planner e é identificada na própria tela | [C] |
| RN-15.14 | Necessidades de alimentação (datas sem Evangelho ou sem pergunta programada, reserva de áudios do dia abaixo de 30, categoria vazia, aula sem conteúdo, coleção incompleta, e-book sem arquivo, conteúdo sem essenciais, publicação com mídia indisponível, programação em conflito) são calculadas da base, cada uma com link para o cadastro que resolve | [C] |

## RN-16 Distribuição individualizada, automações e relacionamento (PROMPT 11)

Complementa RN-04 e RN-07. Valores de prazo, limite, horário, texto e modo usados na demonstração aguardam aprovação (PD-147).

| ID | Regra | |
|---|---|---|
| RN-16.1 | Ordem de decisão do áudio do dia: distribuição já registrada (reaproveitada, nunca refeita), data específica, calendário editorial, sazonal e atemporal reutilizável, sempre entre os elegíveis e não recebidos. Elegível: publicado e no ar na data, disponível, no espaço certo, liberado para o plano e sem restrição de data ou janela. Cada exclusão tem motivo explicável | [C] |
| RN-16.2 | Modos do motor: híbrido (padrão), só calendário e só histórico; ordem de reutilização do mais antigo ou ordem própria de cada pessoa. A configuração é versionada com autor, data e motivo (mínimo de 10 caracteres), exclusiva do ADM Master. Cada distribuição guarda a versão usada; mudar a configuração não recalcula o passado | [C] [PD-147] |
| RN-16.3 | Conteúdo novo só nasce por ação editorial: "Cadastrar como conteúdo novo" cria outro registro em rascunho, sem planos, com vínculo de origem e motivo. Trocar o arquivo do mesmo material é nova versão (RN-15.5) e não o torna inédito | [C] |
| RN-16.4 | O histórico é da pessoa, não da assinatura: renovação, troca de plano, expiração e reativação não liberam repetição. Esgotado o acervo, o dia fica registrado sem conteúdo (RN-04.10) | [C] |
| RN-16.5 | Processamento diário: elegíveis com acesso na data, uma distribuição por pessoa, data e espaço. Cada rodada registra versão da configuração, elegíveis, criadas, sem conteúdo e duplicidades impedidas. Abrir a tela Hoje e o processamento usam o mesmo motor e a mesma chave | [C] |
| RN-16.6 | Simulador: mostra a decisão e o motivo de cada conteúdo excluído, sem gravar distribuição, progresso ou fila | [C] |
| RN-16.7 | Cobertura editorial: dias confirmados (distribuições registradas) separados da projeção (inéditos elegíveis ÷ 1 por dia). Pessoa com reserva menor que o alerta configurado aparece como perto de esgotar | [C] |
| RN-16.8 | Fila de comunicações com chave automação + pessoa + evento: a mesma chave nunca entra duas vezes. Mensagem idêntica (mesmo modelo, canal, pessoa e evento) de outra automação fica como duplicidade impedida. Eventos até 45 dias à frente entram como programados | [C] |
| RN-16.9 | Ativar uma automação vale daqui para a frente: eventos anteriores à ativação ou ocorridos durante a pausa não disparam | [C] |
| RN-16.10 | Criar e editar rascunho exige `criar` ou `editar`; editar automação ativa, ativar, pausar, desativar e arquivar exigem `gerenciar`. Ativar exige modelo ativo, canal não desativado e gatilho disponível na Fase 1. Desativar ou arquivar cancela os itens em aberto. Automação arquivada não é editada | [C] |
| RN-16.11 | Antes de sair, cada item é revalidado: automação e modelo vigentes, evento ainda válido (renovação, pagamento confirmado ou conteúdo fora do ar cancelam), acesso, preferência, canal, janela de horário (a mais restrita entre automação e canal, horário de Recife), limite diário por canal para mensagens não operacionais e variáveis preenchidas. Falta de dado é falha definitiva; falha temporária segue o limite de tentativas e o intervalo do canal | [C] [PD-147] |
| RN-16.12 | Sugestões pessoais ("A partir do que você salvou e ouviu") usam só favoritos, progresso, categoria e plano. Diário, humor, planner e registros emocionais não entram. Cada sugestão diz o motivo e respeita o plano | [C] |
| RN-16.13 | Natureza da comunicação: aviso operacional no aplicativo sempre chega; solicitada e lembrete seguem a preferência por categoria e canal; comercial exige aceite de comunicações e a preferência de ofertas ligada. Cada mudança de preferência gera registro de consentimento com a versão do texto | [C] |
| RN-16.14 | Modelos de mensagem: só variáveis autorizadas entre chaves duplas, sem travessão, com título no aplicativo e assunto no e-mail, dentro dos limites de tamanho. Modelo em uso por automação ativa ou pausada não é desativado. A fila guarda modelo e versão, nunca o texto montado | [C] |
| RN-16.15 | Canais: o aplicativo cria aviso real na central do assinante; e-mail e WhatsApp ficam em simulação, sem provedor e sem envio, até a Fase 2. Configurar canal exige `editar` em Comunicações | [C] |
| RN-16.16 | Pagamento confirmado cancela de imediato as comunicações de cobrança e de vencimento que deixaram de valer (RN-07.5) | [C] |
| RN-16.17 | Diagnóstico do ADM Master por número de assinante (com ou sem o prefixo 365) mostra só referências: datas, situação, automação, canal e motivo. Nunca mostra diário, registros emocionais, texto montado ou dados financeiros protegidos | [C] |

## RN-17 Central financeira, vendas e transações (PROMPT 12)

Complementa RN-10 a RN-12. Tarifas, prazos de liquidação e casos financeiros da demonstração são fictícios e aguardam o provedor escolhido (PD-153). Nada é cobrado, devolvido ou transferido na Fase 1.

| ID | Regra | |
|---|---|---|
| RN-17.1 | A venda é a contratação registrada no checkout: tentativas da mesma contratação (cartão recusado, PIX expirado ou cancelado e nova tentativa em até 24 horas, mesmo plano e operação) são cobranças da mesma venda. Não existe segunda base de vendas nem de assinantes | [C] |
| RN-17.2 | Situação da venda (13 estados), do pagamento e da assinatura são coisas diferentes e aparecem separadas. Confirmado não é liquidado; previsão não é receita; recorrência futura não é receita garantida | [C] |
| RN-17.3 | Transições permitidas: iniciado para aguardando ou cancelado; aguardando para processando, confirmado, recusado, expirado ou cancelado; processando para confirmado, recusado ou cancelado; confirmado para reembolsado, estornado ou em contestação; em contestação para confirmado ou estornado. Qualquer outra é recusada | [C] |
| RN-17.4 | Cobrança em aberto pode ser cancelada pela equipe com `transacoes:gerenciar` e justificativa. Pagamento confirmado nunca é cancelado: segue pelo reembolso. Ninguém confirma pagamento à mão | [C] |
| RN-17.5 | Reembolso: a pessoa pede no aplicativo ou a equipe registra (`reembolsos:criar`); a decisão (`reembolsos:aprovar`) aprova o valor elegível, um valor parcial ou recusa, sempre com justificativa. Elegível = pago menos o já reembolsado, estornado ou em contestação. A pessoa vê a decisão, a data e o valor, nunca a justificativa interna. Quem arca com o valor e o efeito no acesso seguem pendentes | [P] [PD-054] [PD-124] |
| RN-17.6 | Estorno e contestação (chargeback) vêm do provedor, têm registro próprio e preservam a transação original. Contestação aberta retém a liquidação; estorno cancela a liquidação ainda não feita e a tarifa correspondente. Nenhuma decisão do banco é presumida | [C] |
| RN-17.7 | Tarifas: sete tipos, estimadas pelos parâmetros da versão guardada em cada cobrança e registradas quando o provedor liquida. Trocar parâmetros nunca recalcula o passado. Líquido é estimado enquanto alguma tarifa não foi registrada | [C] |
| RN-17.8 | Contas a receber: contratado, cobrado, confirmado, confirmado e não liquidado, liquidado, previsto por recorrência e em disputa, com parcelas pela data estimada de liquidação | [C] |
| RN-17.9 | Conciliação compara, parcela a parcela, o registro interno com o do provedor (simulado): conciliado, pendente, divergência, registro ausente ou em análise. Mostra a diferença e o motivo; nunca altera valores. Marcar em análise exige `conciliacao:gerenciar` | [C] |
| RN-17.10 | Correção financeira só por ajuste (`ajustes_financeiros:criar`, não delegável fora do ADM Master na demonstração): crédito ou débito com motivo, registro novo ao lado do original, que nunca é editado | [C] |
| RN-17.11 | Cupom: código único, vigência, planos, limites e versão. Ativar exige que o valor final cubra a regra financeira (RN-11) em cada plano; ativo não se edita sem pausar; encerrado não volta. Nenhum cupom vale no checkout da Fase 1. O checkout recusa iniciar ou confirmar cobrança cujo valor não cubra a regra | [C] [PD-157] |
| RN-17.12 | Todo indicador financeiro tem definição, critério de data e período visíveis, e abre a lista filtrada pela mesma função que o calcula | [C] |
| RN-17.13 | Relatórios financeiros são gerenciais, com aviso de que não são documento contábil nem fiscal. CSV (abre no Excel) e impressão ou PDF pelo navegador exigem `relatorios:exportar` e ficam registrados | [C] [PD-156] |
| RN-17.14 | Valores sempre em centavos inteiros; percentuais em pontos-base com arredondamento ao centavo; a soma das parcelas é sempre o total | [C] |
| RN-17.15 | Todo cancelamento, pedido, decisão, ajuste, análise e mudança de cupom gera histórico financeiro (somente inserção) e registro de operação. Diário e registros emocionais nunca aparecem na central financeira | [C] |

## RN-18 Split, beneficiários, carteiras e saques (PROMPT 13)

Complementa RN-11. Na Fase 1 o split é demonstrativo: nada é dividido, transferido ou sacado de verdade, e nenhuma credencial do provedor é pedida ou guardada. Cálculo em `src/utils/split.ts`.

| ID | Regra | |
|---|---|---|
| RN-18.1 | Remuneração da FloxHub = valor por mês da versão da regra × meses contratados. Nunca é percentual. O 365 fica com o valor final da venda menos essa remuneração | [C] |
| RN-18.2 | Versão da regra: nome único, valor por mês, início de vigência, responsabilidade pelas tarifas e motivo (mínimo de 10 caracteres). Só o ADM Master cria. A nova versão começa a partir de amanhã e depois do início da última; a anterior termina no dia antes. A venda guarda a versão vigente no dia da contratação e nunca é recalculada | [C] |
| RN-18.3 | Venda cujo valor final não cobre a remuneração fica "incompatível": valores bloqueados e aviso de tratamento comercial. A remuneração nunca é reduzida automaticamente. Venda que sobra menos que a remuneração depois das tarifas gera alerta | [C] [PD-051] |
| RN-18.4 | Desconto reduz só a parte do 365 enquanto a regra definitiva não for decidida | [P] [PD-052] |
| RN-18.5 | Parcelas: a remuneração é repartida na proporção de cada parcela, arredondada ao centavo, com a diferença na última; a soma fecha no total (proposta RN-11.8) | [P] [PD-053] [PD-166] |
| RN-18.6 | Tarifas por parcela atribuídas por modalidade: a definir (ninguém arca e o valor fica reservado nas duas carteiras), uma empresa, rateio em pontos-base, por forma de pagamento ou por tipo. Na semente, "a definir" | [P] [PD-154] [PD-160] |
| RN-18.7 | Reembolso aprovado ou em análise, estorno e contestação aberta reservam a venda inteira até a divisão ser definida. Estorno antes da liquidação cancela a distribuição. Ajuste financeiro aparece no extrato como informativo e não mexe no saldo | [P] [PD-054] [PD-161] |
| RN-18.8 | Situação da distribuição: pendente (sem pagamento confirmado, nada é distribuído), prevista, parcial, concluída, bloqueada, cancelada ou incompatível. Uma parcela gera um único repasse por empresa: nada é contado duas vezes | [C] |
| RN-18.9 | Carteira calculada só pelos lançamentos do extrato (repasse, tarifa, reserva de tarifa, saque, ajuste e venda pendente), com saldo acumulado a cada lançamento. Ninguém altera saldo à mão. Disponível = repasses liquidados menos tarifas, reservas e saques em processamento ou concluídos | [C] |
| RN-18.10 | Cada operador vê só a carteira da própria empresa: o ADM Master opera a da FloxHub e consulta a do 365 somente para leitura; a equipe do 365 com `carteira:visualizar` vê só a do 365. Ninguém pede saque da carteira da outra empresa | [C] |
| RN-18.11 | Saque simulado: só da carteira própria, conta de destino validada, até o saldo disponível, mínimo de R$ 10,00, até R$ 5.000,00 por saque e R$ 8.000,00 por dia; revisão com ciência explícita; a mesma chave devolve o mesmo pedido (duplo clique não duplica). Conclui na demonstração um dia depois; recusado volta ao saldo | [P] [PD-163] |
| RN-18.12 | Recebimentos futuros: parcelas confirmadas não liquidadas, menos tarifas atribuídas e reservadas. Antecipação só calculada; sem tarifa definida, o líquido estimado é igual ao bruto e a tela avisa | [P] [PD-165] |
| RN-18.13 | Conciliação do split compara valor da venda, confirmado, tarifas, distribuição prevista e registrada pelo provedor (simulado), líquidos, liquidações e extratos. Diferença nunca é escondida por ajuste; versão de regra não encontrada vira divergência | [C] |
| RN-18.14 | Simulador calcula sem gravar: não cria venda, cobrança, lançamento, saque nem registro de operação | [C] |
| RN-18.15 | Beneficiários: cadastro, contato e situação editáveis só pelo ADM Master com motivo; dados bancários e do provedor não são editáveis na Fase 1. Configuração do provedor registra só a verificação das capacidades, sem campos de credencial | [C] [PD-162] [PD-164] |
| RN-18.16 | Exportar extrato exige `carteira:exportar`, usa as colunas escolhidas e fica registrado. Relatórios do split seguem RN-17.13 e mostram só as carteiras visíveis ao operador | [C] |

## RN-19 ADM Master, governança, suporte global e auditoria (PROMPT 14)

Complementa RN-08 e RN-09 e as seções 6 e 7 de PERMISSOES. Fase 1: tudo demonstrativo, conferido no aplicativo; na Fase 2 o servidor repete cada verificação.

| ID | Regra | |
|---|---|---|
| RN-19.1 | Só o ADM Master cria, edita, suspende, reativa e arquiva administradores, cria e edita funções e concede ou revoga permissões (módulo `governanca`, não delegável). Toda mudança pede motivo de pelo menos 10 caracteres e fica no histórico da governança (somente inserção) e no registro de operações | [C] |
| RN-19.2 | Ninguém altera a própria conta administrativa nem as próprias permissões; a conta ADM Master não é alterada pela governança e não recebe permissões individuais | [C] |
| RN-19.3 | Resolução determinística, a mesma no `pode`, no simulador e na matriz: ação inexistente no módulo; ADM Master; conta não administrativa; administrador suspenso ou arquivado; módulo não delegável; negação individual; concessão individual; união das funções ativas; senão negada | [C] |
| RN-19.4 | Sem elevação de privilégio: nenhuma função nem concessão individual recebe módulo exclusivo do ADM Master (governança, integrações, split, motor de distribuição, ajustes financeiros, infraestrutura, auditoria). Escopo inválido para o módulo é recusado | [C] |
| RN-19.5 | Suspender ou arquivar tira o acesso aos painéis na próxima leitura da sessão; arquivar exige suspensão antes e tira das listas; nada é apagado. Arquivar uma função tira o que ela concede de todos que a têm, na hora | [C] |
| RN-19.6 | Administrador criado na demonstração é um convite: não recebe e-mail e não entra com senha na Fase 1 | [C] [PD-169] |
| RN-19.7 | Simulador de permissões mostra módulos, ações com o motivo de cada decisão, menu, rotas, escopo financeiro, restrições e conflitos de um administrador ou de uma combinação de funções, sem gravar nada | [C] |
| RN-19.8 | Sessão de suporte: só o ADM Master abre, com motivo e chamado opcional; vale até ser encerrada ou por 4 horas; usa as telas reais num quadro, com a identidade de leitura da conta atendida, sem senha | [C] |
| RN-19.9 | Na sessão de suporte nada é gravado em nome da pessoa: uso, progresso, favoritos e downloads não são registrados; toda gravação local é recusada como somente leitura; ações administrativas diferentes de visualizar são bloqueadas. Diário, rascunhos, planner, registros emocionais, gratidão, metas, tarefas, anotações e práticas chegam vazios da origem. Não é possível sair da conta atendida | [C] |
| RN-19.10 | Início e encerramento de cada sessão de suporte vão para a Central de Logs com o mesmo identificador de correlação, o responsável, a conta vista, o motivo e o chamado | [C] |
| RN-19.11 | Central de Logs e Auditoria exclusiva do ADM Master: autenticação, sessão, acesso negado, navegação nos painéis, operações administrativas, permissões, publicações, finanças, beneficiários, split, saques, automações, exportações, suporte, integrações, erros e sincronização. Filtros por pessoa, número, período, horário, categoria, módulo, ação, resultado, dispositivo, correlação, chamado e origem; detalhe, linha do tempo e exportação registrada | [C] |
| RN-19.12 | Nenhum evento é editado ou apagado pela interface nem apagado automaticamente. Detalhe nunca contém senha, token, chave, dado de cartão, diário ou registro emocional; entrada recusada não registra o e-mail digitado; erros registram só o tipo. Armazenamento local não garante imutabilidade | [C] [PD-167] |
| RN-19.13 | Exemplos de eventos criados para a demonstração aparecem identificados como exemplo e nunca como ocorrência real | [C] |
| RN-19.14 | Painel executivo, monitoramento e integrações mostram só o que existe nos dados: nenhuma métrica de disponibilidade, infraestrutura, segurança ou desempenho; serviço não conectado aparece como não conectado | [C] |
| RN-19.15 | Configurações operacionais com efeito real (período padrão da Central de Logs e aviso para a equipe nos painéis), com motivo e histórico. Definições jurídicas, comerciais e financeiras definitivas não são inventadas | [C] |
| RN-19.16 | Chamados técnicos: a FloxHub registra classificação, análise, evento relacionado e correção no histórico do chamado, nunca visíveis à pessoa. Nenhum prazo de atendimento é prometido | [C] |

## RN-13 Offline

| ID | Regra | |
|---|---|---|
| RN-13.1 | Acesso offline não é apresentado como acesso a todo o acervo, apenas ao que foi baixado ou preparado | [C] |
| RN-13.2 | Política de expiração de downloads offline definida na Fase 2 | [C] [PD-060] |
| RN-13.3 | Não guardar credenciais, dados financeiros sensíveis ou dados privados desnecessários no dispositivo | [C] |
| RN-13.4 | Operações offline entram em fila com identificador, data e versão. Conflitos: proposta de "último a gravar vence" para planner e de manter as duas versões para o diário, pedindo escolha ao titular | [P] [PD-061] |
| RN-13.5 | Aplicativo instalável (PROMPT 15): abre sem internet depois de aberto uma vez com conexão no build de produção e preparado; primeiro acesso, cadastro, recuperação de senha, pagamento e downloads novos exigem internet | [C] |
| RN-13.6 | Cache do service worker só para arquivos da aplicação da versão atual; mídias, dados privados e financeiros nunca entram nele. Cada versão tem o próprio cache e a anterior sai ao ativar | [C] |
| RN-13.7 | Nova versão espera a escolha da pessoa ("Atualizar agora" ou "Depois") e nunca apaga registros pessoais | [C] |
| RN-13.8 | Download automático do áudio do dia só com a opção ligada, o aplicativo aberto, internet, espaço livre e, se pedido, Wi-Fi informado pelo navegador; nunca na prévia da equipe nem na sessão de suporte | [C] [PD-173] |
| RN-13.9 | Limpar downloads (um, todos ou os antigos pela preferência) remove só arquivos de mídia; diário, planner, favoritos e progresso ficam | [C] |
| RN-13.10 | Na sincronização futura nada é sobrescrito em silêncio: edição ou exclusão nos dois lados guarda as duas versões até a escolha da pessoa (`utils/sincronizacao.ts`) | [P] [PD-061] |
