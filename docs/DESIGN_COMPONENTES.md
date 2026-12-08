# Componentes do Design System

Especificações para implementação. Tokens, cores, tipografia e estados gerais estão em [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) e não são repetidos. Situação: **primitivas e navegação implementadas no PROMPT 03**; a lista do que existe no código, com caminhos, está em [STATUS_DO_PROJETO.md](STATUS_DO_PROJETO.md) seção 5. Os demais componentes seguem especificados.

## 1. Arquitetura de componentes

Um único conjunto para os três ambientes. O tema vem dos tokens (`data-ambiente`), nunca de cópias do componente.

| Camada | Pasta (PROMPT 03) | Regra |
|---|---|---|
| Primitivas | `src/components/ui/` | Sem domínio. Ex.: Botao, Campo, Dialogo. Variantes por propriedade |
| Composições | `src/components/` (subpastas `navegacao/`, `midia/`, `dados/`, `feedback/`) | Combinam primitivas. Ex.: Player, TabelaDados, IndicadorClicavel |
| Domínio | `src/features/<modulo>/components/` | Usam composições com dados do módulo. Ex.: CardPausaDiaria, MatrizPermissoes |

Regras:
- Antes de criar, procurar no índice de STATUS_DO_PROJETO seção 5. Variante nova em componente existente vence componente novo.
- Propriedades em português (`variante`, `tamanho`, `carregando`, `desabilitado`), nomes de componente em PascalCase.
- Cada componente documenta: variantes, estados, rótulo acessível obrigatório.
- Todo componente interativo aceita `carregando`, `desabilitado` e repassa `ref` e atributos ARIA.

Legenda da coluna **Prompt**: em qual etapa o componente é implementado pela primeira vez.

## 2. Primitivas

| Componente | Variantes | Especificação essencial | Acessibilidade | Prompt |
|---|---|---|---|---|
| **Botao** | `primario`, `secundario`, `terciario` (só texto sublinhado no hover), `critico`, `confirmacao` (primário com ícone `check`) · tamanhos `app` (56), `app-compacto` (48), `admin` (40), `admin-pequeno` (32, só em tabelas com ponteiro) · `largura-total` | Ícone opcional à esquerda; texto sempre presente em ações essenciais; um primário por bloco | `button` nativo; `aria-busy` ao carregar; texto de carregamento ("Salvando...") | 03 |
| **BotaoIcone** | `app`, `admin` | Só para ações universais secundárias (fechar, mais opções); área mínima 48 no app | `aria-label` obrigatório e dica visível ao focar | 03 |
| **BotaoVoltar** | `app`, `admin` | Ícone `arrow-left` + "Voltar" (ou destino: "Voltar ao início") | Link ou botão conforme o destino | 03 |
| **Campo** (texto) | `app`, `admin` · com ícone, com prefixo/sufixo | Rótulo visível acima, ajuda abaixo, contador opcional; altura 56 (app) ou 40 (admin) | `label` ligado, `aria-describedby` para ajuda e erro, `aria-invalid` | 03 |
| **CampoSenha** | | Botão "Mostrar" / "Ocultar" com texto; permite colar | `autocomplete` correto (`current-password`, `new-password`) | 04 |
| **CampoBusca** | `pilula` (app), `padrao` (admin) | Ícone `search`, botão "Limpar"; busca ao digitar com atraso de 300 ms ou ao enviar | `role="search"` no formulário; resultados anunciados em `aria-live` | 06 |
| **CampoNumerico** | inteiro, monetário | Monetário: prefixo "R$", máscara brasileira, valor interno em centavos | `inputmode="decimal"` | 09 |
| **CampoTelefone** | | Máscara `(81) 99999-9999` | `inputmode="tel"`, `autocomplete="tel"` | 04 |
| **CampoData** | data, período | Campo digitável `dd/mm/aaaa` + calendário opcional; nunca só calendário | Calendário navegável por setas | 07 |
| **Seletor** | nativo, com busca (admin) | Nativo no app (melhor em celular); com busca no admin para listas longas | Combobox com padrão ARIA | 03 |
| **CaixaSelecao** (checkbox) | | Quadrado 24 px com área de toque 48; rótulo clicável | Nativo estilizado | 03 |
| **OpcaoUnica** (radio) | lista, cartão | Variante cartão para escolha de plano e de pagamento | `fieldset` + `legend` | 03 |
| **Interruptor** (switch) | | Trilho 52 × 32, mostra "Ligado" / "Desligado" em texto ao lado | `role="switch"`, `aria-checked` | 08 |
| **AreaTexto** | `app`, `admin`, `diario` | Altura cresce com o conteúdo; variante `diario` sem borda, `leitura` | Rótulo visível ou `aria-label` | 07 |
| **EnvioArquivo** | arquivo, mídia (admin) | Área de soltar + botão "Escolher arquivo"; lista com progresso e "Remover"; tipos e tamanho máximo explícitos | Botão como alternativa ao arrastar | 10 |
| **EnvioFoto** | perfil | Botões "Tirar foto" e "Escolher da galeria", recorte circular simples com botões (sem gesto obrigatório) | Prévia com `alt` | 04 |
| **SeloStatus** | sucesso, atencao, erro, informacao, neutro | Ícone + texto em pílula; nunca só cor | Texto legível pelo leitor | 03 |
| **Divisor** | horizontal, vertical, com rótulo | 1 px | `role="separator"` só quando semântico | 03 |
| **Avatar** | foto, iniciais, ícone · tamanhos 40, 56, 96 | Iniciais em Lora sobre verde-600 | `alt` com o nome; decorativo quando o nome está ao lado | 08 |
| **Dica** (tooltip) | | Só complementa; nunca contém informação essencial; aparece no foco e no hover | `aria-describedby`; fecha com `Esc` | 09 |
| **Alerta** | informacao, sucesso, atencao, erro · em linha, faixa | Ícone, título curto, texto, ação opcional | `role="status"` ou `role="alert"` | 03 |
| **Aviso** (toast) | sucesso, erro, com "Desfazer" | Canto inferior (acima da navegação no app), 6 s, pausa ao focar | `aria-live`; nunca única forma de mostrar erro de formulário | 03 |
| **Esqueleto** | linha, bloco, card, tabela | Forma do conteúdo final | `aria-busy` no contêiner | 03 |
| **EstadoVazio** | app, admin | Ícone 48, título, frase, ação | | 03 |
| **EstadoErro** | app, admin | Ícone, frase, "Tentar de novo" | | 03 |

## 3. Navegação

| Componente | Especificação essencial | Acessibilidade | Prompt |
|---|---|---|---|
| **NavegacaoInferior** | 4 itens fixos, ícone 24 + texto 15 px, altura 64 + área segura; ativo dourado, ícone preenchido e barra superior de 3 px; escondida com teclado virtual aberto | `nav` com `aria-label="Navegação principal"`, `aria-current="page"` | 04 |
| **CabecalhoApp** | Marca à esquerda, "Avisos" com contador à direita; fixo, fundo `fundo` com divisor ao rolar; variante com BotaoVoltar e título | Contador anunciado ("Avisos, 2 novos") | 04 |
| **MenuLateral** | Grupos com título; itens com ícone 20 + texto; ativo com barra dourada; recolhível para trilho de 72 px com dicas; versão gaveta abaixo de 1024 px; variante `master` (grafite) | `nav`, grupos com `aria-labelledby`, estado recolhido anunciado | 09 |
| **CabecalhoAdmin** | Nome do ambiente, busca global, avisos, menu da conta | | 09 |
| **TrilhaNavegacao** (breadcrumb) | Até 4 níveis, último sem link | `nav aria-label="Você está em"`, `aria-current` | 09 |
| **Abas** | `app` (segmentado, como "Aulas / Séries / Temas"), `admin` (sublinhado) | Padrão ARIA de abas, setas navegam | 06 |
| **Dialogo** (modal) | Título, conteúdo, ações à direita (desktop) ou empilhadas (celular, primária em cima); no celular sobe como painel inferior | Foco preso, `Esc`, foco devolvido, `aria-modal` | 03 |
| **PainelLateral** | Admin: abre à direita (480 px) para detalhes e filtros sem sair da lista | Mesmo padrão do diálogo | 09 |
| **Paginacao** | "Anterior", números, "Próxima", seletor de itens por página, texto "Mostrando 1 a 25 de 1.284" | `nav aria-label="Paginação"` | 09 |
| **MenuAcoes** | Botão "Ações" (texto) que abre lista; itens críticos separados e em vermelho com ícone | Padrão ARIA de menu | 09 |
| **ItemLista** | Ícone ou imagem, título, descrição, seta; linha inteira clicável; usado em Explorar, Diário, Perfil | Um único link por linha | 05 |

## 4. Componentes do assinante

| Componente | Especificação essencial | Estados e acessibilidade | Prompt |
|---|---|---|---|
| **CardPausaDiaria** | Fotografia autorizada 16:9 com véu uniforme ou, sem ela, faixa sólida (DESIGN_SYSTEM 12.2), "SUA PAUSA DIÁRIA", título (Lora 20), autor e duração ("Padre Alex · 4 min"), botão "Ouvir áudio de hoje" | Antes, em andamento ("Continuar ouvindo", progresso), concluído ("Ouvido hoje"), sem conteúdo inédito (mensagem de PD-030), offline (selo) | 05 |
| **CardModulo** | Ícone 32 dourado, título 18, descrição 16; altura mínima 96; grade 2 colunas | Link; nome acessível = título + descrição | 05 |
| **CardJornada** (Travessia, retiro) | Capa 4:3, título, duração ("21 dias"), autor, progresso ("Dia 5 de 21") | Não iniciada, em andamento, concluída, indisponível no plano | 06 |
| **CardSerie** | Capa 16:9, título, número de aulas, progresso | | 06 |
| **CardAula** | Miniatura com ícone de mídia, título, duração, marca de concluída | Concluída com ícone e texto | 06 |
| **CardAudio** | Miniatura 4:3 com botão de reprodução, título, duração | Tocando agora (ícone animado só com movimento padrão + texto "Tocando") | 05 |
| **CardEbook** | Capa 3:4, título, tipo e páginas, "Ler" e "Baixar" | Baixado | 06 |
| **CardReflexao** | Texto curto em Lora, autor, "Ler reflexão" | | 05 |
| **CardOracao** | Ícone (sol ou lua), título, duração de leitura, "Rezar agora" | | 05 |
| **CartaoClaro** | Superfície marfim, sobretítulo dourado-700, título grafite, botão primário verde | Usado na pergunta de hoje | 07 |
| **SeletorHumor** | 5 opções em linha (≥ 360 px) ou 3 + 2; rosto + rótulo; selecionado com borda dourada e ícone de marcação | `radiogroup` com legenda "Como você está hoje?"; mudar escolha permitido | 05 |
| **Player** (completo, mini, card) | Seção 10 do Design System | Tocando, pausado, carregando, erro ("Não conseguimos reproduzir este áudio. Tentar de novo"), offline disponível, offline indisponível | 05 |
| **PlayerVideo** | 16:9, legendas, "Tela cheia" | | 06 |
| **IndicadorProgresso** | `barra` (linear), `etapas` ("Dia 5 de 21"), `anel` (só com número visível ao lado) | `progressbar` com `aria-valuetext` em linguagem natural | 05 |
| **CalendarioPessoal** | Mês, dias com marcação (humor ou registro), dia atual destacado, setas "Mês anterior" e "Próximo mês" | Grade com nomes completos de dia lidos pelo leitor | 07 |
| **EditorDiario** | Área de texto ampla em `leitura`, tipo do registro, data, salvamento automático local com texto "Salvo neste dispositivo às 21:40", botão "Salvar minhas anotações" | Nunca perder texto em erro; confirmação ao sair com alterações | 07 |
| **ListaTarefas** (checklist) | Caixa de seleção, texto, prioridade em texto ("Prioridade alta"), data | Concluir com desfazer; sem mensagens de cobrança | 07 |
| **IndicadorHabito** | 7 dias da semana com marcação; texto "4 de 7 dias" | Sem chamas, sequências quebradas ou cores de alerta | 07 |
| **CardAssinatura** | Plano, situação (selo), benefícios, validade, ações ("Renovar minha assinatura", "Trocar de plano") | Ativa, vence em breve, em atraso, expirada, cancelada | 08 |
| **IdentificacaoAssinante** | Avatar 96, nome completo, número com "Copiar", data de ingresso, plano, situação | Copiar confirma "Número copiado"; nunca usa foto do autor | 08 |
| **AutorConteudo** | Foto pequena (40) do autor + nome + "Autor"; usado no player e em conteúdos | Distinto visualmente da identificação do assinante | 05 |
| **StatusDownload** | Não baixado, baixando com porcentagem e "Cancelar", disponível, interrompido | Textos da seção 11 | 15 |
| **IndicadorConexao** | Faixa "Você está sem internet" e aviso de retorno | `role="status"` | 15 |
| **ItemNotificacao** | Ícone por tipo, título, texto, data relativa ("há 2 horas"), não lida com ponto + texto oculto "Não lida" | Marcar como lida | 05 |
| **GuiaInstalacao** | Passo a passo por sistema (Android, iPhone) com ilustração simples do ícone do navegador e texto; botão "Instalar" quando o navegador oferecer | Sem depender de imagem para entender | 04 |
| **SelecaoPlano** | Opções em cartão (`OpcaoUnica`): nome, valor total, valor equivalente por mês, benefícios; plano recomendado com selo em texto | Valores configuráveis, nunca fixos | 08 |
| **SelecaoPagamento** | Cartões "PIX" e "Cartão de crédito" com explicação curta | | 08 |
| **PagamentoPix** | QR Code, código com "Copiar código", prazo de validade, estado "Aguardando pagamento" | Código também em texto | 08 |
| **FormularioCartao** | Campos com máscaras e aviso de demonstração na homologação; não aceita números reais na Fase 1 | `autocomplete` de cartão | 08 |
| **ResultadoPagamento** | Confirmado, pendente, recusado, expirado: ícone, título, explicação, próximo passo | | 08 |

### 4.1 Implementação no PROMPT 05

| Especificação | Implementação | Observação |
|---|---|---|
| CardPausaDiaria | `features/hoje/CardPausaDiaria.tsx` | Sem imagem autorizada, usa a capa editorial (13.3). Autor real do cadastro, nunca "Padre Alex" na demonstração |
| CardModulo | `features/hoje/ModulosAcessoRapido.tsx` | Ícone acima do texto para caber em 2 colunas |
| SeletorHumor | `features/hoje/SeletorHumor.tsx` | Rádios, "Salvar", confirmação e "Mudar minha resposta" |
| Player completo, mini | `features/player/` (ProvedorPlayer, ControlesPlayer, BotaoOuvir, BarraProgressoAudio, MiniPlayer) | Card de áudio usa BotaoOuvir |
| CardJornada | `features/conteudos/jornadas.tsx` | Retiros e treinamentos |
| CardAudio, CardReflexao, CardOracao | `features/conteudos/CardConteudo.tsx` | Um card de lista para todo conteúdo, com selos de plano, progresso, favorito e sem internet |
| AutorConteudo | `features/conteudos/AutorConteudo.tsx` | |
| StatusDownload | `features/conteudos/BotaoDownload.tsx` | Todos os estados da seção 11; cota e limpeza no PROMPT 15 |
| ItemNotificacao | `components/ui/ItemNotificacao.tsx` | Tipos do PROMPT 05 |

### 4.2 Implementação no PROMPT 06

| Especificação | Implementação | Observação |
|---|---|---|
| Player de vídeo | `features/player/PlayerVideo.tsx` | Controles em texto, legendas, velocidade, volume, tela cheia quando existir; pausa o áudio (DT-051) |
| Leitor de texto e PDF | `features/conteudos/Leitores.tsx` (LeitorTexto, LeitorPdf) | Três tamanhos de letra; PDF no leitor do navegador ou do aparelho (DT-052) |
| Página de coleção e de etapa | `features/jornadas/DetalheJornada.tsx`, `PaginaEtapa.tsx` | Série, curso, treinamento, Travessia e retiro; módulos, materiais, anotação privada |
| CardJornada, MarcadorEtapa | `features/conteudos/jornadas.tsx` | Estado da etapa sempre com ícone e texto |
| AvisoAcesso | `features/conteudos/AvisoAcesso.tsx` | Outro plano, indisponível, antes e depois do período |
| ChecklistInterativo, MateriaisComplementares | `features/conteudos/` | Checklist guardado no aparelho |
| Vitrine do Explorar | `features/explorar/Vitrine.tsx` (CarrosselDestaques, ListaAreas, ListaVitrine, CardVitrine) | Carrossel com "Anterior" e "Próximo" visíveis |
| Continuar de onde parei | `features/explorar/Continuidade.tsx` | Aulas, Travessias, retiros, áudios, vídeos e leituras |
| Filtros por tipo da busca | `pages/assinante/Explorar.tsx` | Botões com `aria-pressed`, estado no endereço |

### 4.3 Implementação no PROMPT 07

| Especificação | Implementação | Observação |
|---|---|---|
| Calendário mensal | `components/ui/CalendarioMensal.tsx` | Diário, calendário emocional e planner. Dia como botão com nome e marca em texto; setas, Home, End; detalhes fora da grade |
| Editor do diário | `features/diario/EditorRegistro.tsx` | Um editor para escrita livre, resposta, reflexão e gratidão. Rascunho automático, recuperação, "Sair sem salvar?", estados de salvamento em texto |
| Cartão da pergunta de hoje | `pages/assinante/Diario.tsx` | Superfície clara sólida (DESIGN_SYSTEM 18.3), sem imagem |
| Item de tarefa | `features/planner/Componentes.tsx` (ItemTarefa) | Caixa "Marcar como realizada", detalhes em texto, prioridade com ícone e borda; "Organizar meu dia" mostra Subir, Descer e Prioridade |
| Navegação do planner | `features/planner/Componentes.tsx` (VisaoPlanner, NavegarPeriodo) | Dia, semana e mês; anterior e próximo com texto |
| Seletor de humor por data | `features/hoje/SeletorHumor.tsx` | Mesmo componente de Hoje, com `data` opcional |
| Máscara de privacidade | `features/privacidade/ModoSuporte.tsx` (TextoPrivado) | "Conteúdo pessoal protegido" na sessão de suporte |
| Lista de atalhos | `features/perfil/Blocos.tsx` (ListaAtalhos) | Linhas com ícone, título e descrição, toque de 64 px, seta à direita. Perfil, Área administrativa e Segurança e privacidade |
| Lista de dados | `features/perfil/Blocos.tsx` (ListaDados) | Pares rótulo e valor (`dl`); itens falsos são ignorados; valores longos quebram sem rolagem lateral; variante `embutida` para dentro de cartões |
| Indicador do aplicativo | `features/perfil/Blocos.tsx` (IndicadorApp) | Número e rótulo; com destino, vira link "N. Ver a lista" para os registros que formam o número |
| Valores do plano | `features/comercial/Comercial.tsx` (ValoresPlano, textoCobranca) | Valor total em destaque, duração, equivalente mensal só para comparar e parcelas. Parcelar nunca aparece como mensalidade |
| Imagem ilustrativa do PIX | `features/comercial/Comercial.tsx` (QrIlustrativo) | SVG com cores do tema, sem padrão QR, com selo "Demonstração: não serve para pagar" |
| Acesso da equipe sem contratação | `features/comercial/Comercial.tsx` (SemContratacaoNaEquipe) | Cartão explicando que planos, pagamentos e comprovantes não se aplicam (RN-02.10) |

## 5. Componentes administrativos

| Componente | Especificação essencial | Estados e acessibilidade | Prompt |
|---|---|---|---|
| **IndicadorClicavel** | Design System seção 14.1. O valor vem da mesma consulta da lista de destino (RN-06.5) | Carregando, sem dados, erro; link com nome completo | 09 |
| **CardMetrica** | Versão não clicável do indicador, para relatórios; uso restrito | | 09 |
| **Grafico** | Barras, linhas, empilhado, rosca; "Ver como tabela"; clique abre lista filtrada | Alternativa tabular sempre disponível | 09 |
| **TabelaDados** | Seção 14.2: ordenação, busca, filtros, seleção, paginação, ações, exportação por permissão, colunas ocultáveis | `aria-sort`, cabeçalhos `th scope` | 09 |
| **FiltrosAvancados** | Painel com campos por tipo, filtros ativos em pílulas removíveis, "Limpar filtros"; estado refletido na URL | | 09 |
| **FormularioAdmin** | Seções com título, campos em 1 ou 2 colunas, ações fixas no rodapé ("Salvar", "Cancelar"), aviso ao sair com alterações | Resumo de erros no topo com links para os campos | 09 |
| **CalendarioEditorial** | Mês e semana; cada dia mostra conteúdos programados, datas litúrgicas e lacunas ("Sem áudio programado") com cor + ícone + texto | Navegável por teclado; lista alternativa | 10 |
| **GerenciadorMidia** | Grade ou lista de arquivos, filtro por tipo, prévia, envio, uso do arquivo em conteúdos | | 10 |
| **LinhaTempo** | Eventos em ordem, ícone por tipo, data e hora, autor da ação | Lista ordenada semântica | 09 |
| **FichaAssinante** | Cabeçalho com IdentificacaoAssinante versão admin + Abas (Dados, Assinatura, Pagamentos, Dispositivos, Jornadas, Relacionamento, Comunicações, Alterações). Nenhuma aba de diário ou humor | | 09 |
| **MatrizPermissoes** | Linhas = módulos, colunas = ações, células = caixa de seleção; escopo por módulo em seletor; módulos não delegáveis aparecem bloqueados com ícone de cadeado e texto "Exclusivo do ADM Master" | Cabeçalhos de linha e coluna lidos pelo leitor; ações em lote por linha | 14 |
| **IndicadorFinanceiro** | IndicadorClicavel com valor monetário, rótulo do tipo de valor (RN-10.1) e período | | 12 |
| **Carteira** | Saldo disponível, a receber, transferido; botão "Solicitar saque" só para a própria conta | | 13 |
| **Extrato** | TabelaDados com data, descrição, tipo, valor com sinal, saldo | | 13 |
| **DemonstrativoSplit** | Barra empilhada 365 / FloxHub + tabela por venda com valor bruto, parcelas, versão da regra | | 13 |
| **Relatorio** | Título, período, filtros, resumo, tabela, "Exportar" (Excel, CSV, PDF conforme permissão) | | 12 |
| **RegistroAuditoria** | Linha da Central de Logs: data e hora, usuário, perfil, módulo, ação, resultado (selo), dispositivo; detalhe somente leitura, sem campo editável | | 14 |
| **EstadoAutomacao** | Ativa, pausada, rascunho, com falhas: selo + última execução + "Ver execuções" | | 11 |
| **PainelConfiguracao** | Seções de configuração com descrição, valor atual, "Editar"; alterações críticas com confirmação digitada | | 14 |
| **IdentificacaoAmbiente** | Faixa no menu lateral: "Administração 365 Todo Santo Dia" ou "ADM Master FloxHub" (escudo) | | 09, 14 |

### 5.1 Implementação no PROMPT 09

Peças da especificação acima já construídas, com o nome real no código. Antes de criar outra, reutilizar estas.

| Especificado | Implementado | Arquivo | Observação |
|---|---|---|---|
| IndicadorClicavel | `CartaoMetrica` com `para` | `components/ui/CartaoMetrica.tsx` | Valor de `utils/indicadores.ts`, mesma fonte da lista (DT-069). Sem permissão para o destino, o cartão não vira link |
| Grafico | `GraficoBarras` | `features/administracao/GraficoBarras.tsx` | Barras horizontais em HTML, valor escrito, cada valor é link, "Ver em tabela" com `aria-pressed`, estado vazio e carregando, cores `grafico-1..6` (DT-068). Linhas e rosca não foram necessárias |
| TabelaDados | `Tabela` + `Paginacao` + `CampoBusca` | `components/ui` | Ordenação com `aria-sort`, seleção na página da lista de assinantes. Colunas ocultáveis ficam na exportação (escolha de colunas) |
| FiltrosAvancados | `PainelFiltrosCRM`, `CriteriosEmUso` e `FiltrosPainel` | `features/administracao/FiltrosCRM.tsx` e `comum.tsx` | Painel recolhível, pílulas removíveis, "Limpar filtros", estado na URL |
| Exportação | `DialogoExportacao` | `features/administracao/DialogoExportacao.tsx` | Escolha de colunas, aviso quando há e-mail ou telefone, CSV salvo no aparelho e aviso de conclusão |
| LinhaTempo | Tabela da seção Relacionamento da ficha | `pages/admin/FichaAssinante.tsx` | Tabela com data, tipo, descrição e autor, em vez de lista com ícones, para leitura e ordenação em telas largas |
| FichaAssinante | `FichaAssinante` com `Abas` em `?secao=` | `pages/admin/FichaAssinante.tsx` | Seções liberadas por permissão; nenhuma mostra diário ou dado emocional |
| Selo de situação | `SeloSituacao` | `features/administracao/comum.tsx` | Situação do CRM com cor, ícone e texto |


### 5.2 Implementação no PROMPT 10

Peças editoriais em `features/editorial/`. Reutilizar antes de criar outra.

| Peça | Arquivo | Uso |
|---|---|---|
| `SeloEditorial` | `comum.tsx` | Situação editorial com cor, ícone e texto; programado mostra data e hora de Recife |
| `ListaFaltas` | `comum.tsx` | O que falta para publicar, em linguagem simples, ligado ao campo |
| `PainelPublicacao` | `comum.tsx` | Ações possíveis pela situação e pela permissão (aprovar, devolver, publicar, programar, despublicar, arquivar, restaurar), confirmação nas críticas, data e hora para programar, link de pré-visualização |
| `HistoricoEditorial` | `comum.tsx` | Alterações e versões guardadas do item |
| `BotoesOrdem` e `mover` | `comum.tsx` | Reordenar sem arrastar: "Subir" e "Descer" com nome do item |
| `EscolhaDeItens` | `comum.tsx` | Lista ordenada de itens escolhidos com seletor para incluir, subir, descer e retirar |
| `CampoArquivo` | `comum.tsx` | Escolha de arquivo local com formatos e limite visíveis, verificação antes de enviar e duração lida do próprio arquivo |
| `PreviaMidia` | `comum.tsx` | Prévia de áudio ou vídeo para a equipe, sem reprodução automática, com legenda vinculada |
| `Grupo` | `comum.tsx` | Seção de formulário com `fieldset` e `legend`, desativável por permissão |
| `DialogoNovaMidia`, `DialogoTrocarArquivo` | `DialogoMidia.tsx` | Cadastro de mídia com metadados e direitos; troca de arquivo só para o mesmo material, com motivo |
| `AvisoPrevia` | `features/previa/AvisoPrevia.tsx` | Faixa fixa no app dentro da pré-visualização, com o plano em uso |

Calendário mensal e tabelas largas ficam numa região rolável com foco (como a `Tabela`), para não alargar a página em 320 px. Campos lado a lado usam base flexível que encolhe (`basis-64 min-w-0`), nunca largura mínima fixa.

## 6. Ordem de implementação no PROMPT 03

Tokens e temas → fontes → Botao, BotaoIcone, BotaoVoltar → Campo → Alerta, Aviso, SeloStatus → Esqueleto, EstadoVazio, EstadoErro → Dialogo → layouts de ambiente com NavegacaoInferior, CabecalhoApp, MenuLateral básicos. Os demais entram nos prompts indicados.
