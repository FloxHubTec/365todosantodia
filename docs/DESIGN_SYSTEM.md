# Design System 365 Todo Santo Dia

Versão 1.0 (PROMPT 02, 05/12/2026). Fonte oficial de identidade visual, tokens, padrões de interface e UX writing. As especificações de componentes ficam em [DESIGN_COMPONENTES.md](DESIGN_COMPONENTES.md).

Situação: **documentado, não implementado.** A implementação dos tokens e dos componentes base começa no PROMPT 03. Conformidade de acessibilidade só pode ser declarada depois de implementar e testar as telas.

Sumário: 1 Referências · 2 Princípios · 3 Cores · 4 Tipografia · 5 Espaço e forma · 6 Tokens · 7 Ambientes · 8 Acessibilidade e Ajustar visualização · 9 Estados de interação · 10 Áudio e vídeo · 11 Online e offline · 12 Ícones · 13 Imagens · 14 Dados, tabelas, gráficos e finanças · 15 Responsividade · 16 Desempenho · 17 UX writing · 18 Telas de referência

---

## 1. Referências analisadas

| Arquivo | Conteúdo | Uso |
|---|---|---|
| `referencias/logotipo/logotipo-dourado-365-todo-santo-dia.png` | Emblema circular, "365" serifado dourado, "TODO SANTO DIA" em versais | Marca. Aprovação formal pendente (PD-001), mas é o mesmo logotipo usado em todas as telas de referência |
| `referencias/imagens-do-aplicativo/00-visao-geral.jpeg` | Composição com 5 telas, slogan, pilares e faixa de recursos | Composição geral, pilares, nomes de módulos |
| `01-tela-hoje.jpeg` | Tela Hoje anotada | Estrutura da tela inicial |
| `02-tela-explorar.jpeg` | Tela Explorar anotada | Lista de áreas do acervo |
| `03-tela-diario.jpeg` | Tela Diário anotada | Pergunta do dia e registros |
| `04-tela-perfil.jpeg` | Tela Perfil anotada | Identificação e jornada |

Origem das imagens: `~/Downloads/WhatsApp Unknown 2026-12-05 at 20.18.06/`, copiadas em 05/12/2026 (inventário em [referencias/README.md](../referencias/README.md)).

### O que preservar das referências

- Fundo verde profundo em todas as telas do assinante, com cards um tom acima e borda fina.
- Dourado em ícones de traço, item ativo da navegação, botão de reprodução e títulos de destaque.
- Títulos em serifa ("Bom dia!", "Explorar", "Diário", "Meu Perfil") e textos em sem serifa humanista.
- Sobretítulo em versais espaçadas ("QUINTA-FEIRA, 3 DE DEZEMBRO", "SUA PAUSA DIÁRIA", "PERGUNTA DE HOJE").
- Cabeçalho com marca "365 · TODO SANTO DIA" e notificações.
- Tela Hoje: data, saudação, frase de acolhimento, card da pausa diária com paisagem, "Como você está hoje?" com 5 rostos, grade 2 × 3 de módulos, navegação inferior com 4 itens.
- Explorar: busca no topo e lista de áreas com foto à esquerda, título, descrição e seta.
- Diário: card claro (marfim) da pergunta de hoje com botão de escrita; lista "Meus registros".
- Perfil: bloco de identificação, "Minha Jornada 365", lista de atalhos com ícone, título, descrição e seta.
- Ícones de traço uniforme, compatíveis com Lucide.

### Refinamentos necessários (profissionais ou de acessibilidade)

| Ponto observado na referência | Problema | Decisão |
|---|---|---|
| Botão "Escrever no meu diário" com texto branco sobre dourado em degradê | Contraste medido 2,99:1 a 3,65:1 (mínimo 4,5:1) | Em superfície marfim, botão primário em verde-700 com texto marfim (10,6:1) |
| Dourado metálico com brilho em botões, selos e logotipo | Contraria "dourado fosco" e "sem brilhos" | Dourado chapado `#D8B878` na interface. O logotipo mantém seu arquivo original |
| Foto do Padre Alex como foto do assinante no Perfil | Viola RF-185 | Perfil mostra a foto do próprio assinante ou suas iniciais (PD-007) |
| Perfil sem número de assinante, plano, situação e vencimento | Falta RF-180 | Componente de identificação completo (seção 18) |
| "73%" e "12 sequências de constância" com ícone de chama | Indicador sem definição; sequência pode soar como cobrança (RF-107) | Não exibir até a métrica ser definida (PD-008) |
| Menu de três linhas no cabeçalho | Menu oculto; o prompt pede evitar como acesso a funções essenciais | Removido do app do assinante. Tudo acessível pela navegação inferior e pelo Perfil (PD-015) |
| Rostos do humor sem texto | Dependem só da imagem | Cada rosto com rótulo visível |
| Botão de reprodução da pausa só com ícone | Ação essencial sem texto | Botão "Ouvir áudio de hoje" com ícone e texto |
| Subtítulos dos cards em cerca de 13 px | Pequeno para o público | Mínimo de 15 px no app, corpo de 17 px |
| "100% privado. Só você tem acesso ao que escreve." | Afirmação absoluta que depende de garantias técnicas e jurídicas da Fase 2 | Texto provisório mais preciso, validação pendente (PD-009) |
| Explorar usa "Jornadas Temáticas"; a visão geral usa "Travessias" | Nomenclatura dupla | Título "Travessias", descrição "Jornadas temáticas com começo, meio e fim" (PD-014) |
| Paisagens com brilho intenso e aparência gerada | Diretriz pede imagens naturais e reais | Usar fotografias reais e autorizadas; as das referências servem só como direção de clima |
| Ícone do Diário diferente entre telas (livro com seta e livro aberto) | Inconsistência | `book-open` em todos os contextos |

### Referências ausentes

Logotipo em vetor (PD-004), fotografia autorizada do Padre Alex (PD-005), telas de referência da administração (não existem; os padrões administrativos deste documento são propostas a validar, PD-016).

## 2. Princípios

1. **Facilidade antes de sofisticação.** Em conflito, vence quem precisa usar.
2. **Calma.** Muito espaço, poucas cores por tela, movimento discreto.
3. **Uma ação principal por área.** Um botão de destaque por bloco.
4. **Ícone nunca sozinho** em ação essencial.
5. **Editorial, não dashboard,** no app do assinante: títulos, listas e divisores antes de cards; card só quando agrupa uma ação.
6. **Dourado é escasso:** destaque, item ativo, ação principal e títulos especiais. Nunca em texto corrido nem em grandes áreas.
7. **Marca independente:** a figura do Padre Alex aparece como autor, nunca como identidade do produto.

## 3. Cores

Valores derivados das referências (fundo medido entre `#00281C` e `#0B3925`; cards entre `#163D2C` e `#1E4B32`; dourado ativo em torno de `#EEC670`) e ajustados para contraste. Todos os contrastes abaixo foram calculados pela fórmula WCAG 2.x (seção 3.6).

### 3.1 Paleta base

| Família | Token | Hex | Uso |
|---|---|---|---|
| Verde | `verde-950` | `#05211A` | Barra de status, fundo da navegação inferior |
| | `verde-900` | `#082B20` | Fundo principal do app, menu lateral do admin |
| | `verde-800` | `#0F3528` | Superfície intermediária, mini player |
| | `verde-700` | `#163D30` | Cards, botão primário em superfícies claras |
| | `verde-600` | `#1F4C3C` | Card pressionado ou selecionado |
| | `verde-500` | `#2C5A48` | Borda decorativa de cards |
| | `verde-400` | `#1F5C46` | Links no admin |
| | `verde-300` | `#7E978A` | Borda de controles no tema escuro, texto desabilitado |
| Dourado | `dourado-300` | `#F0D49C` | Destaque no contraste ampliado |
| | `dourado-400` | `#E4C98F` | Hover do botão primário, anel de foco no tema escuro |
| | `dourado-500` | `#D8B878` | **Dourado fosco oficial** |
| | `dourado-600` | `#A8812F` | Série de gráfico |
| | `dourado-700` | `#7A5A1E` | Texto dourado sobre marfim |
| Marfim | `marfim-50` | `#FAF7F1` | Fundo do admin |
| | `marfim-100` | `#F5F0E6` | Texto principal no escuro, cartão claro |
| | `marfim-200` | `#EAE2D3` | Divisores no claro, fundo de linhas alternadas |
| Grafite | `grafite-900` | `#262D29` | Texto no claro, menu lateral do Master |
| | `grafite-700` | `#4F5953` | Texto secundário no claro |
| | `grafite-600` | `#5E6862` | Texto de apoio no claro |
| | `grafite-500` | `#8A938D` | Borda de controles no claro |
| Neutro claro | `neutro-claro-1` | `#C8D3CC` | Texto secundário no escuro |
| | `neutro-claro-2` | `#A9B8AF` | Texto de apoio no escuro |

### 3.2 Tokens semânticos: tema escuro (app do assinante)

| Token | Valor | Finalidade |
|---|---|---|
| `fundo` | verde-900 | Fundo principal |
| `fundo-secundario` | verde-950 | Navegação inferior, áreas recuadas |
| `superficie` | verde-800 | Mini player, painéis |
| `card` | verde-700 | Cards e linhas de lista destacadas |
| `card-selecionado` | verde-600 | Estado selecionado ou pressionado |
| `superficie-clara` | marfim-100 | Cartão claro (pergunta do dia) |
| `texto` | marfim-100 | Texto principal |
| `texto-secundario` | neutro-claro-1 | Descrições |
| `texto-apoio` | neutro-claro-2 | Legendas, metadados |
| `texto-sobre-claro` | grafite-900 | Texto em superfície clara |
| `destaque` | dourado-500 | Ícones, item ativo, títulos especiais |
| `destaque-sobre-claro` | dourado-700 | Sobretítulo em cartão claro |
| `botao-primario` | dourado-500, texto verde-900 | Ação principal no escuro |
| `botao-primario-hover` | dourado-400 | |
| `botao-primario-sobre-claro` | verde-700, texto marfim-100 | Ação principal em cartão claro |
| `botao-secundario` | transparente, borda verde-300, texto marfim-100 | |
| `borda` | verde-500 | Contorno decorativo de cards |
| `borda-controle` | verde-300 | Campos, checkboxes (≥ 3:1) |
| `divisor` | verde-500 a 60% | Separação de listas |
| `foco` | dourado-400, 3 px, afastamento 2 px | Anel de foco |
| `desabilitado` | texto verde-300, fundo verde-800 | Sempre com texto explicando o motivo quando possível |
| `sucesso` | `#8FD6A8` | Sempre com ícone e texto |
| `atencao` | `#F2BE6B` | |
| `erro` | `#F5A99F` | |
| `informacao` | `#A3CBEA` | |

### 3.3 Tokens semânticos: tema claro (Administração e ADM Master)

| Token | Valor | Finalidade |
|---|---|---|
| `fundo` | marfim-50 | Área de trabalho |
| `superficie` | `#FFFFFF` | Tabelas, formulários, painéis |
| `menu-lateral` | verde-900 (Admin 365) ou grafite-900 (Master) | Identificação do ambiente |
| `menu-texto` | marfim-100 | |
| `menu-ativo` | dourado-500 com barra lateral de 3 px | |
| `texto` | grafite-900 | |
| `texto-secundario` | grafite-700 | |
| `texto-apoio` | grafite-600 | |
| `destaque` | verde-700 | Títulos de seção, seleção |
| `link` | verde-400 | Sempre sublinhado ou com ícone |
| `botao-primario` | verde-700, texto branco | |
| `botao-secundario` | branco, borda grafite-500, texto grafite-900 | |
| `botao-critico` | erro `#B3261E`, texto branco | Excluir, revogar, suspender |
| `borda` | marfim-200 | Bordas de painéis |
| `borda-controle` | grafite-500 | Campos (3,16:1) |
| `foco` | verde-700, 2 px, afastamento 2 px | |
| `selecionado` | fundo `#E7EFEA`, borda esquerda verde-700 | Linhas e itens |
| `sucesso` / `atencao` / `erro` / `informacao` | `#1E6B43` / `#8A5A00` / `#B3261E` / `#1F5F8B` | Texto e ícone; fundos suaves a 10% |

### 3.4 Indicadores financeiros e gráficos

| Token | Valor | Uso |
|---|---|---|
| `financeiro-entrada` | sucesso claro `#1E6B43` | Valores recebidos, com sinal "+" |
| `financeiro-saida` | erro claro `#B3261E` | Tarifas, estornos, saques, com sinal "−" |
| `financeiro-pendente` | atenção claro `#8A5A00` | A receber, pendente |
| `financeiro-neutro` | grafite-900 | Valores brutos e totais |
| `beneficiaria-365` | `#1F6B4F` | Parcela do 365 nos demonstrativos de split |
| `beneficiaria-floxhub` | `#3A6EA5` | Parcela da FloxHub |

Sequência categórica de gráficos (todas com ≥ 3:1 sobre branco): `#1F6B4F` verde, `#A8812F` dourado, `#3A6EA5` azul, `#B4583A` terracota, `#7A4E8C` ameixa, `#6B736E` cinza. Máximo de 6 séries; acima disso, agrupar em "Outros". Sinal e rótulo sempre acompanham a cor.

### 3.5 Contraste ampliado (Ajustar visualização)

| Token | Valor |
|---|---|
| `fundo` | `#03140E` |
| `card` | `#0C2A20` com borda `#E4EAE6` de 1 px |
| `texto` | `#FFFFFF` |
| `texto-secundario` e `texto-apoio` | `#E4EAE6` |
| `destaque` | `#F0D49C` |
| Imagens de fundo | Recebem véu escuro uniforme de 70% (sem degradê) ou são ocultadas atrás de texto |

### 3.6 Contrastes verificados

Calculados com script em 05/12/2026 (48 pares, nenhuma falha). Principais:

| Par | Razão | Mínimo |
|---|---|---|
| Texto marfim sobre fundo verde-900 | 13,43:1 | 4,5 |
| Texto marfim sobre card verde-700 | 10,60:1 | 4,5 |
| Texto secundário sobre card | 7,82:1 | 4,5 |
| Texto de apoio sobre card | 5,83:1 | 4,5 |
| Dourado sobre fundo / sobre card / sobre card selecionado | 8,02 / 6,33 / 5,12:1 | 4,5 |
| Verde-900 sobre botão dourado | 8,02:1 | 4,5 |
| Borda de controle sobre card | 3,83:1 | 3 |
| Foco dourado-400 sobre card | 7,48:1 | 3 |
| Estados sucesso, atenção, erro, informação sobre card | 6,34 a 7,08:1 | 4,5 |
| Texto grafite sobre marfim | 12,41:1 | 4,5 |
| Dourado-700 sobre marfim | 5,59:1 | 4,5 |
| Admin: texto, secundário, apoio | 14,10 / 7,28 / 5,41:1 | 4,5 |
| Admin: branco sobre verde-700; borda de controle | 12,04 / 3,16:1 | 4,5 / 3 |
| Admin: sucesso, atenção, erro, informação sobre branco | 6,48 / 5,93 / 6,54 / 6,84:1 | 4,5 |
| Menu Master: marfim e dourado sobre grafite-900 | 12,41 / 7,42:1 | 4,5 |
| Séries de gráfico sobre branco | 3,59 a 6,41:1 | 3 |
| Contraste ampliado: texto, secundário, dourado | 18,91 / 15,50 / 13,15:1 | 7 (AAA) |

Proibido: dourado-500 como texto ou borda essencial sobre marfim (1,67:1); texto branco sobre dourado.

## 4. Tipografia

### 4.1 Famílias

| Papel | Família | Pacote local | Licença |
|---|---|---|---|
| Títulos editoriais e institucionais | **Lora** (variável, 400 a 700, com itálico) | `@fontsource-variable/lora` 5.3.0 | SIL OFL 1.1 |
| Texto, interface, números, admin | **Source Sans 3** (variável, 200 a 900) | `@fontsource-variable/source-sans-3` 5.3.1 | SIL OFL 1.1 |

Justificativa: Lora tem contraste moderado e desenho caligráfico próximo dos títulos das referências, funcionando bem em tela pequena. Source Sans 3 é humanista, próxima do texto das referências, legível em tamanhos grandes e com algarismos tabulares para valores. Inter foi descartada por ser mais geométrica e técnica; Libre Baskerville por ser larga e pesada para títulos longos em celular.

Estratégia de carregamento (instalação no PROMPT 03):
- Fontes servidas pelo próprio app (sem Google Fonts), incluídas no cache do service worker para uso offline.
- Apenas os subconjuntos `latin` e `latin-ext` (acentos do português).
- Formato WOFF2 variável: um arquivo por família e estilo.
- `font-display: swap` e pré-carregamento só de Source Sans 3 normal.
- Fallbacks: `Georgia, 'Times New Roman', serif` e `system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif`, com `size-adjust` para reduzir o salto de layout.
- Recursos: `font-variant-numeric: tabular-nums` em tabelas, valores e tempos do player.

### 4.2 Escala do app do assinante (corpo de 17 px)

Todas as medidas em `rem` (1 rem = 16 px no tamanho normal). O recurso Ajustar visualização altera o tamanho da raiz (seção 8.2).

| Token | Família e peso | Tamanho / altura de linha | Uso |
|---|---|---|---|
| `texto-saudacao` | Lora 600 | 2 rem (32 px) / 1.15 | "Bom dia!" |
| `titulo-tela` | Lora 600 | 1.875 rem (30 px) / 1.2 | Título de cada tela |
| `titulo-secao` | Lora 600 | 1.375 rem (22 px) / 1.3 | "Como você está hoje?", "Meus registros" |
| `titulo-destaque` | Lora 600 | 1.25 rem (20 px) / 1.3 | Título no card da pausa, pergunta de hoje |
| `titulo-item` | Source Sans 3, 600 | 1.125 rem (18 px) / 1.3 | Título de card de módulo e de lista |
| `sobretitulo` | Source Sans 3, 600, versais, espaçamento 0.06 em | 0.9375 rem (15 px) / 1.3 | Data, "SUA PAUSA DIÁRIA" |
| `corpo` | Source Sans 3, 400 | 1.0625 rem (17 px) / 1.55 | Texto padrão |
| `leitura` | Lora 400 | 1.1875 rem (19 px) / 1.7 | Evangelho, orações, reflexões longas; largura máxima 36 em |
| `apoio` | Source Sans 3, 400 | 1 rem (16 px) / 1.45 | Descrições de cards, metadados |
| `legenda` | Source Sans 3, 400 | 0.9375 rem (15 px) / 1.4 | Mínimo absoluto no app |
| `botao` | Source Sans 3, 600 | 1.0625 rem (17 px) / 1.2 | Botões |
| `menu-inferior` | Source Sans 3, 600 | 0.9375 rem (15 px) / 1.2 | Rótulos da navegação |
| `numero-destaque` | Source Sans 3, 600, tabular | 1.5 rem (24 px) | Progresso, contagens |
| `tempo-player` | Source Sans 3, 500, tabular | 1 rem (16 px) | Tempos do player |

### 4.3 Escala administrativa (corpo de 15 px)

| Token | Família e peso | Tamanho / altura | Uso |
|---|---|---|---|
| `admin-titulo-pagina` | Lora 600 | 1.75 rem (28 px) / 1.25 | Título da página |
| `admin-titulo-secao` | Source Sans 3, 600 | 1.25 rem (20 px) / 1.3 | Seções, painéis |
| `admin-subtitulo` | Source Sans 3, 600 | 1.0625 rem (17 px) / 1.35 | Subgrupos, títulos de card de métrica |
| `admin-corpo` | Source Sans 3, 400 | 0.9375 rem (15 px) / 1.5 | Texto padrão |
| `admin-tabela` | Source Sans 3, 400, tabular | 0.9375 rem (15 px) / 1.4 | Células |
| `admin-cabecalho-tabela` | Source Sans 3, 600 | 0.875 rem (14 px) / 1.3 | Cabeçalhos de tabela |
| `admin-rotulo` | Source Sans 3, 600 | 0.875 rem (14 px) / 1.3 | Rótulos de campo |
| `admin-legenda` | Source Sans 3, 400 | 0.8125 rem (13 px) / 1.4 | Mínimo absoluto no admin |
| `admin-metrica` | Source Sans 3, 600, tabular | 2 rem (32 px) / 1.1 | Valor de indicador |
| `admin-valor-monetario` | Source Sans 3, 500, tabular | herda | Alinhado à direita |

Títulos de tela em Lora apenas no título da página e no nome do ambiente. Todo o resto do admin usa Source Sans 3.

## 5. Espaço, forma e elevação

### 5.1 Espaçamento (base 4 px, em rem)

| Token | Valor | Uso típico |
|---|---|---|
| `esp-1` | 0.25 rem (4) | Ícone e texto colados |
| `esp-2` | 0.5 rem (8) | Entre título e descrição |
| `esp-3` | 0.75 rem (12) | Entre itens de lista no admin; espaço mínimo entre alvos de toque |
| `esp-4` | 1 rem (16) | Padding de card no admin; espaço entre cards na grade do app |
| `esp-5` | 1.25 rem (20) | Margem lateral do app abaixo de 360 px; padding de card no app |
| `esp-6` | 1.5 rem (24) | Margem lateral do app; padding de painel admin |
| `esp-8` | 2 rem (32) | Entre seções do app |
| `esp-10` | 2.5 rem (40) | Entre seções do admin |
| `esp-12` | 3 rem (48) | Topo de tela |
| `esp-16` | 4 rem (64) | Grandes respiros, estados vazios |

### 5.2 Larguras e grades

| Contexto | Regra |
|---|---|
| App do assinante | Coluna única fluida; largura máxima do conteúdo 35 rem (560 px). Acima de 768 px a coluna fica centralizada e a navegação inferior acompanha a largura da coluna |
| Grade de módulos (Hoje) | 2 colunas a partir de 360 px; 1 coluna abaixo de 360 px ou com texto extra grande |
| Texto de leitura | Máximo de 36 em por linha |
| Admin | Menu lateral 16.5 rem (264 px); área de conteúdo até 90 rem (1440 px); grade de 12 colunas, espaço entre colunas 1.5 rem |
| Indicadores do dashboard | 4 por linha em 1440 px, 3 em 1280 px, 2 em 1024 px, 1 abaixo de 768 px |
| Formulários admin | Largura máxima 45 rem (720 px); 2 colunas acima de 1024 px para campos curtos |

### 5.3 Raios

| Token | Valor | Uso |
|---|---|---|
| `raio-pequeno` | 0.5 rem (8) | Campos e botões do admin, selos |
| `raio-medio` | 0.75 rem (12) | Botões do app, tiles de humor |
| `raio-grande` | 1 rem (16) | Cards do app, painéis do admin |
| `raio-destaque` | 1.25 rem (20) | Card da pausa diária, cartão claro, modais no celular |
| `raio-total` | 999 px | Busca, avatares, botão de reprodução, selos de status |

### 5.4 Bordas e divisores

- Cards do app: borda de 1 px `borda` (decorativa, 1,93:1 sobre o fundo). A borda não é necessária para identificar o card porque o fundo do card já difere do fundo da tela.
- Controles (campos, checkbox, rádio, switch): borda de 1.5 px `borda-controle` (≥ 3:1).
- Divisores: 1 px. Preferir divisores e espaço a cards para listas simples.

### 5.5 Elevação

O tema escuro **não usa sombras**: a profundidade vem da sequência de superfícies (fundo, superfície, card, card selecionado). No admin:

| Token | Valor | Uso |
|---|---|---|
| `elevacao-0` | sem sombra, borda marfim-200 | Painéis e tabelas |
| `elevacao-1` | `0 1px 2px rgb(38 45 41 / 0.06), 0 1px 3px rgb(38 45 41 / 0.08)` | Indicadores clicáveis em repouso |
| `elevacao-2` | `0 8px 24px rgb(38 45 41 / 0.12)` | Menus suspensos, popovers |
| `elevacao-3` | `0 16px 40px rgb(38 45 41 / 0.18)` | Modais, painéis laterais |
| `veu` | `rgb(3 20 14 / 0.6)` | Fundo atrás de modais nos dois temas |

## 6. Tokens: estrutura única

Um único arquivo de tokens (`src/styles/tokens.css`, PROMPT 03) declara variáveis CSS; o Tailwind lê essas variáveis no tema. Componentes nunca usam valores literais de cor, tamanho ou espaço.

```
Camada 1: base        --verde-900, --dourado-500, --esp-4, --raio-grande ...
Camada 2: semântica   --cor-fundo, --cor-texto, --cor-destaque, --cor-foco ...
Camada 3: componente  só quando necessário: --player-botao-tamanho ...
```

Os temas trocam apenas a camada 2, por atributos no elemento raiz:

| Atributo | Valores | Efeito |
|---|---|---|
| `data-ambiente` | `assinante`, `admin`, `master` | Tema escuro ou claro, cor do menu lateral |
| `data-texto` | `normal`, `grande`, `extra` | Tamanho da raiz |
| `data-contraste` | `padrao`, `ampliado` | Tokens da seção 3.5 |
| `data-movimento` | `padrao`, `reduzido` | Durações zeradas; também ativado por `prefers-reduced-motion` |

Nomenclatura: prefixos `--cor-`, `--fonte-`, `--texto-`, `--esp-`, `--raio-`, `--elevacao-`, `--altura-`, `--icone-`, `--duracao-`, `--curva-`, `--camada-`. Classes Tailwind correspondentes: `bg-fundo`, `bg-card`, `text-texto`, `text-destaque`, `border-borda-controle`, `p-esp-4` e assim por diante.

### 6.1 Demais tokens

| Grupo | Tokens |
|---|---|
| Alturas de controle | App: `altura-botao` 3.5 rem (56), `altura-botao-compacto` 3 rem (48), `altura-campo` 3.5 rem (56). Admin: `altura-botao-admin` 2.5 rem (40), `altura-campo-admin` 2.5 rem (40), `altura-linha-tabela` 3 rem (48) |
| Áreas de toque | `toque-minimo` 3 rem (48) no app, com no mínimo 0.5 rem entre alvos; 1.5 rem (24) no admin com ponteiro (WCAG 2.5.8) e 2.75 rem (44) no admin em telas de toque |
| Ícones | `icone-pequeno` 1 rem (16), `icone-medio` 1.25 rem (20), `icone-grande` 1.5 rem (24), `icone-modulo` 2 rem (32), `icone-vazio` 3 rem (48). Traço 1.75 px em todos |
| Durações | `duracao-rapida` 120 ms, `duracao-base` 200 ms, `duracao-lenta` 320 ms. Com movimento reduzido: 0 ms (exceto mudança de opacidade de até 120 ms) |
| Curvas | `curva-padrao` cubic-bezier(0.2, 0, 0, 1), `curva-saida` cubic-bezier(0.4, 0, 1, 1) |
| Camadas (z-index) | `camada-base` 0, `camada-fixa` 100, `camada-cabecalho` 200, `camada-mini-player` 250, `camada-navegacao` 300, `camada-suspensa` 400, `camada-veu` 500, `camada-modal` 600, `camada-aviso` 700, `camada-dica` 800 |
| Breakpoints | `compacto` 0 a 359, `celular` 360, `tablet` 768, `notebook` 1024, `desktop` 1280, `amplo` 1440 (seção 15) |
| Foco | `foco-largura` 3 px no app e 2 px no admin, `foco-afastamento` 2 px |

### 6.2 Implementação (PROMPT 03)

- Arquivos: `src/styles/tokens.css` (camadas 1 e 2, temas e preferências) e `src/styles/global.css` (ponte com o Tailwind em `@theme inline`, utilitários e base). DT-021.
- Paleta, fontes, raios, sombras e pontos de quebra padrão do Tailwind foram removidos: só existem as classes dos tokens (`bg-fundo`, `text-destaque`, `rounded-grande`, `shadow-elevacao-2`, `tablet:`, `notebook:`).
- Espaço: a escala `esp-N` corresponde à escala numérica do Tailwind (unidade 0.25 rem). `p-4` equivale a `esp-4`, `gap-6` a `esp-6`.
- Tipografia: `text-saudacao`, `text-titulo-tela`, `text-titulo-secao`, `text-titulo-destaque`, `text-titulo-item`, `text-sobretitulo`, `text-corpo`, `text-leitura`, `text-apoio`, `text-legenda`, `text-numero-destaque` e a série `text-admin-*`. Famílias `font-titulo` (Lora) e `font-texto` (Source Sans 3).
- Utilitários próprios: `altura-botao`, `altura-botao-compacto`, `altura-campo`, `altura-botao-admin`, `altura-campo-admin`, `toque-minimo`, `camada-*`, `transicao-base`, `transicao-rapida`, `pressionavel`, `foco-visivel`, `numeros-tabulares`, `sobretitulo`, `pt-area-segura`, `pb-area-segura`.
- O contraste ampliado vale só no tema do assinante; Admin e Master já usam tema claro de alto contraste.
- Catálogo vivo em `/dev/design-system`, disponível só em desenvolvimento.

## 7. Os três ambientes

### 7.1 Aplicativo do assinante

- Tema escuro verde, mobile-first, sensação de aplicativo instalado: área segura respeitada, cabeçalho fixo discreto, navegação inferior fixa.
- **Cabeçalho:** marca "365 · TODO SANTO DIA" (o "365" em Lora, o restante em Source Sans 3 versal com espaçamento) e botão "Avisos" com ícone de sino, texto e contador. Sem menu oculto.
- **Navegação inferior:** Hoje (`house`), Explorar (`compass`), Diário (`book-open`), Perfil (`user`), sempre com ícone e texto. Item ativo em dourado com ícone preenchido e indicação extra além da cor (barra de 3 px acima do ícone e `aria-current="page"`).
- **Botão voltar:** em toda tela que não está na navegação inferior, no canto superior esquerdo, com ícone e texto ("Voltar" ou "Voltar ao início").
- **Profundidade máxima:** Hoje, módulo, conteúdo. Três toques até qualquer conteúdo principal (RNF-011).

### 7.2 Administração 365

- Tema claro marfim e branco para leitura prolongada; a marca aparece no menu lateral verde-900 com logotipo, nos títulos Lora e no verde dos botões.
- **Estrutura:** menu lateral agrupado (Visão geral, Assinantes, Conteúdos, Editorial, Relacionamento, Financeiro, Suporte), cabeçalho com busca global, nome do ambiente, avisos e conta; área principal com trilha de navegação, título, ações da página e conteúdo.
- Menu lateral mostra só os módulos permitidos ([PERMISSOES.md](PERMISSOES.md)).
- **Densidade:** equilibrada. Tabelas com linhas de 48 px, painéis sem cards aninhados.

### 7.3 ADM Master FloxHub

- Mesmos componentes e tokens do admin. Diferenças:
  - Menu lateral em grafite-900 em vez de verde-900.
  - Faixa de identificação no topo do menu: "ADM Master FloxHub", com selo de escudo (`shield-check`).
  - Seções exclusivas (Governança, Integrações, Split, Auditoria, Infraestrutura) agrupadas sob o título "Controle da plataforma".
  - Ações irreversíveis exigem confirmação digitada (seção 9.3).
- Ao acessar módulos do Admin 365, o Master continua com o menu grafite, para não haver dúvida sobre o perfil em uso.

## 8. Acessibilidade

Requisitos oficiais em [REQUISITOS.md](REQUISITOS.md) (RNF-001 a RNF-013). Aqui, como o Design System os atende.

### 8.1 Regras de projeto

| Tema | Regra |
|---|---|
| Contraste | Seção 3.6. Texto ≥ 4,5:1; texto grande (≥ 24 px, ou ≥ 18,66 px em negrito) e componentes ≥ 3:1 |
| Toque | 48 × 48 px no app; espaçamento mínimo de 8 px entre alvos |
| Foco | Sempre visível (`:focus-visible`), nunca removido; não pode ficar escondido sob cabeçalho ou navegação fixos (WCAG 2.4.11), usar `scroll-padding` |
| Teclado | Ordem lógica; modais prendem o foco e devolvem ao botão de origem; `Esc` fecha; link "Pular para o conteúdo" |
| Leitores de tela | HTML semântico, `landmarks` (`header`, `nav`, `main`), rótulos em todo controle, `aria-live` para confirmações e mudanças de estado do player |
| Cor | Nunca única forma de informação: estado = cor + ícone + texto |
| Zoom | Funcional a 200% e com reflow a 320 px de largura sem rolagem horizontal (WCAG 1.4.10) |
| Espaçamento de texto | Sem quebra com espaçamentos ampliados (WCAG 1.4.12): alturas mínimas, nunca fixas |
| Movimento | Nada pisca mais de 3 vezes por segundo; animações só com finalidade |
| Gestos | Toda ação com toque simples; arrastar sempre com alternativa (ex.: barra do player também por botões) |
| Autenticação | Permitir colar senha e gerenciadores de senha (WCAG 3.3.8) |
| Formulários | Rótulo visível acima do campo, ajuda abaixo, erro com ícone e texto ligado por `aria-describedby`; não apagar o que foi digitado |
| Imagens | `alt` descritivo para imagens com informação; decorativas com `alt=""` |
| Idioma | `lang="pt-BR"` |

### 8.2 Ajustar visualização

Tela A75 (`/perfil/visualizacao`), também acessível pelo tutorial e por "Ajuda com o aplicativo". Prévia ao vivo de um card real enquanto a pessoa escolhe.

| Opção | Efeito |
|---|---|
| Tamanho do texto: Normal | Raiz 100% (corpo 17 px) |
| Tamanho do texto: Grande | Raiz 118,75% (corpo cerca de 20 px) |
| Tamanho do texto: Extra grande | Raiz 137,5% (corpo cerca de 23 px); grade de módulos passa para 1 coluna; rótulos da navegação inferior continuam visíveis em até 2 linhas |
| Contraste ampliado | Tokens da seção 3.5 |
| Reduzir animações | Ativa `data-movimento="reduzido"`. Vem ligado automaticamente se o sistema pedir |

Regras: escolha salva no dispositivo (preferência não sensível) e, na Fase 2, na conta. O tamanho do texto do sistema (zoom do navegador) continua funcionando junto. Tudo em `rem`, nenhum texto em `px`. Testar cada tela nos 3 tamanhos (PROMPT 16).

## 9. Estados de interação

### 9.1 Matriz de estados

| Estado | Como aparece | Comunicação além da cor |
|---|---|---|
| Padrão | Tokens base | |
| Foco | Anel `foco` | Contorno |
| Pressionado | Escala 0,98 por 120 ms e superfície um tom acima | Movimento sutil (desligado com movimento reduzido) |
| Selecionado | `card-selecionado` + borda dourada 2 px | Ícone de marcação e `aria-pressed` ou `aria-selected` |
| Desabilitado | `desabilitado` | Texto explicando quando possível ("Disponível depois do pagamento") |
| Carregando | Indicador no próprio botão e texto ("Salvando...") | `aria-busy`; botão não aceita novo toque |
| Sucesso | Ícone `circle-check` + mensagem | `aria-live="polite"` |
| Erro | Ícone `circle-alert` + mensagem com o que fazer | `aria-live="assertive"` só para erro que bloqueia |
| Vazio | Ícone grande, frase curta, ação sugerida | |
| Offline | Selo "Sem internet" e ações indisponíveis explicadas | Seção 11 |
| Sincronizando | Ícone `refresh-cw` e texto | Nunca dizer "salvo na nuvem" antes da confirmação |

### 9.2 Carregamento

Esqueletos (blocos com a forma do conteúdo, sem brilho animado; com movimento padrão, pulso de opacidade lento) para listas e cards. Indicador circular apenas dentro de botões. Se passar de 10 segundos, mostrar mensagem e opção de tentar de novo.

### 9.3 Confirmações

- Ações reversíveis: executar e oferecer "Desfazer" por 8 segundos no aviso.
- Ações destrutivas do assinante (excluir registro, cancelar assinatura): diálogo com consequência explicada e botões "Excluir registro" e "Manter registro" (verbos específicos, nunca só "Sim" e "Não").
- Ações críticas do Master (revogar permissões, nova regra de split, suspender administrador): diálogo + digitar o nome do item para confirmar.

## 10. Áudio e vídeo

### 10.1 Player de áudio

Três formas do mesmo componente (detalhes em [DESIGN_COMPONENTES.md](DESIGN_COMPONENTES.md)):

| Forma | Onde | Conteúdo |
|---|---|---|
| Card da pausa diária | Tela Hoje | Sobretítulo "SUA PAUSA DIÁRIA", título, duração, autor, botão "Ouvir áudio de hoje" (56 px, dourado, ícone e texto). Depois de iniciado: progresso e "Continuar ouvindo" |
| Player completo | A18 `/ouvir/:id` | Capa, título, autor com foto, botão Reproduzir/Pausar de 72 px, barra de progresso, tempo decorrido e restante, "Voltar 15 s", "Avançar 15 s", velocidade, download, favoritar |
| Mini player | Fixo acima da navegação inferior quando há áudio em andamento e a pessoa sai do player | Título, Reproduzir/Pausar (48 px), progresso fino, toque abre o player completo, botão "Fechar" |

Regras:
- Nunca começar sozinho. A primeira reprodução sempre vem de um toque.
- O botão alterna entre "Ouvir" e "Pausar", com texto visível e `aria-label` atualizado.
- Barra de progresso é um controle deslizante acessível (setas avançam 5 s) e não é a única forma de navegar: há os botões de 15 s.
- Velocidade em botão com texto "Velocidade 1x" que abre opções 0,75x, 1x, 1,25x, 1,5x. Fica em segundo plano visual.
- Download: "Baixar para ouvir sem internet" e, depois, selo "Disponível sem internet" (seção 11).
- Continuidade: o elemento de áudio vive no layout do app, fora das páginas, para continuar tocando na navegação interna. Usar Media Session API para controles na tela bloqueada. Limitação conhecida: em iPhone, áudio em segundo plano pode ser interrompido pelo sistema; não prometer reprodução com a tela apagada.
- Ao terminar: mensagem curta e próxima sugestão, sem tocar automaticamente.
- Posição salva a cada 5 segundos e ao pausar; "Continuar de 2:31" ao voltar.

### 10.2 Player de vídeo gravado

Proporção 16:9, controles nativos do navegador customizados só no visual, legenda (`track`) quando disponível, botão de tela cheia com texto, sem reprodução automática, posição salva como no áudio. Sem transmissão ao vivo (fora do escopo).

## 11. Online e offline

| Situação | Componente | Texto |
|---|---|---|
| Conectado | Nada aparece | |
| Sem internet | Faixa fixa sob o cabeçalho, ícone `wifi-off` | "Você está sem internet. O que foi baixado continua disponível." |
| Conexão voltou | Aviso por 4 s | "Conexão restabelecida." |
| Conteúdo disponível offline | Selo `circle-check` | "Disponível sem internet" |
| Não baixado | Botão `download` | "Baixar para ouvir sem internet" |
| Baixando | Barra com porcentagem e "Cancelar" | "Baixando... 45%" |
| Concluído | Selo + aviso | "Este áudio está disponível para ouvir sem internet." |
| Interrompido | Ícone `circle-alert` | "O download parou. Tentar de novo" |
| Conteúdo não baixado, sem internet | Card esmaecido com texto | "Disponível quando a internet voltar." |
| Salvo no dispositivo, sem sincronizar | Ícone `smartphone` | "Suas anotações foram salvas neste dispositivo." |
| Sincronização pendente | Ícone `refresh-cw` | "Suas informações serão atualizadas quando a conexão voltar." |
| Sincronizado | Ícone `cloud-check` (só após confirmação do servidor, Fase 2) | "Tudo atualizado." |
| Falha de sincronização | Ícone `circle-alert` + ação | "Não conseguimos atualizar suas anotações. Elas continuam salvas neste dispositivo. Tentar de novo" |

Na Fase 1 não existe servidor; portanto o estado "Sincronizado" não deve aparecer nas telas, apenas "salvo neste dispositivo".

## 12. Ícones

- Biblioteca única: Lucide (traço 1.75 px, cantos arredondados), sem misturar outros estilos.
- Cor: `destaque` no app (como nas referências); `texto-secundario` ou `destaque` no admin.
- Tamanhos pelos tokens da seção 6.1; alinhados ao centro óptico do texto.
- Ícone ativo da navegação: versão preenchida (`fill` com a cor do traço).
- Ações essenciais sempre com texto. Ícone sozinho apenas em ações universais secundárias (fechar com `aria-label`, seta de lista), sempre com rótulo acessível.
- Humor: emojis ou rostos ilustrados permitidos somente no seletor e no calendário emocional, sempre com texto.

Mapa de ícones dos módulos:

| Módulo | Ícone Lucide |
|---|---|
| Hoje | `house` |
| Explorar | `compass` |
| Diário / Meu Diário | `book-open` |
| Perfil | `user` |
| Minha Espiritualidade | `sunrise` |
| Minha Mente | `flower-2` (substituiu `brain` pela seção 12.1; aguarda aprovação, PD-099) |
| Meu Planner | `calendar-days` |
| Preciso de uma Pausa | `headphones` |
| Escola da Vida | `graduation-cap` |
| Travessias | `route` |
| Séries e Aulas | `layers` |
| Biblioteca de Áudios | `audio-lines` |
| Leituras e Reflexões | `book-text` |
| Ferramentas Práticas | `wrench` |
| Evangelho do dia | `book-open-text` |
| Oração da manhã / da noite | `sun` / `moon` |
| Exame de consciência | `clipboard-check` |
| Retiros digitais | `feather` |
| Conteúdos espirituais | `book-heart` |
| Minhas práticas | `calendar-check` |
| Ajuda com o aplicativo | `life-buoy` |
| Avisos | `bell` |
| ADM Master | `shield-check` |
| Painel administrativo 365 (atalho na Área administrativa) | `layout-dashboard` |
| Voltar ao aplicativo (cabeçalho dos painéis) | `arrow-left` |

Nomes de ícones confirmados contra a versão instalada no PROMPT 03.

Ícones das categorias são escolhidos pela administração entre chaves permitidas (`src/features/conteudos/icones.ts`). Chave desconhecida usa o ícone do módulo.

### 12.1 Sem estética associada à inteligência artificial

Diretriz permanente de 06/12/2026. Nenhuma interface, componente, ícone, imagem, ilustração ou texto pode remeter a inteligência artificial, automação visual, estética futurista ou aparência típica de produto gerado por IA.

Não usar:
- Ícones de IA, automação ou tecnologia generativa: `sparkles`, `wand-sparkles`, `bot`, `brain-circuit`, `cpu`, `circuit-board`, `atom`, `zap` e semelhantes.
- Brilhos, estrelas mágicas ou efeitos luminosos que sugiram IA.
- Símbolos de assistente inteligente, robô, circuito ou interface futurista; metáforas de aparelho para emoções (`battery-low`, `scan-heart`, `fingerprint`).
- Imagens com aparência genérica de arte gerada, composições com cara de template.
- Textos artificiais, genéricos ou repetitivos (seção 17).

A linguagem visual é premium, humana, sóbria, acolhedora, espiritual, editorial, elegante, natural e profissional. Ícones discretos e coerentes com a função de cada área. Na dúvida entre um ícone moderno e chamativo e um sóbrio, claro e humano, escolher o segundo.

Revisão de 06/12/2026: `sparkles` saiu de "Conteúdos espirituais" (agora `book-heart`) e do botão final do tutorial (agora `check`); `brain` (Minha Mente) virou `flower-2`; `fingerprint` (Identidade) virou `user-round`; `scan-heart` (Exame) virou `clipboard-check`; `battery-low` (Cansaço emocional) virou `bed`.

### 12.2 Sem efeitos decorativos

Diretriz permanente de 06/12/2026, complemento da 12.1. Vale para todas as telas e componentes, para os próximos prompts e para a auditoria final.

Proibido usar como decoração:
- desfoque (`blur`, `backdrop-filter`) e efeito de vidro (glassmorphism);
- pontos luminosos, círculos luminosos desfocados, halos e glow;
- degradês decorativos (`linear-gradient`, `radial-gradient`, `conic-gradient`) em fundos, capas, botões, ícones ou textos;
- efeitos de luz sobre ícones e sombras luminosas ou coloridas;
- fundos abstratos com aparência artificial e composições genéricas típicas de interfaces geradas por IA;
- ícones associados à inteligência artificial (12.1).

Priorizar cores sólidas, dourado fosco (`#D8B878` chapado), fotografias naturais e autorizadas, composições editoriais, bordas discretas, tipografia elegante, iconografia vetorial limpa, hierarquia visual e contraste adequado.

Exceções só com finalidade funcional: véu uniforme sobre fotografia para garantir o contraste do texto (13.2); contorno de foco e de destaque sólidos; sombra neutra de elevação em sobreposições do tema claro (seção 7). O tema escuro segue sem sombras.

Sem fotografia oficial: superfície sólida com iconografia discreta (13.3), nunca fundo luminoso artificial. Mídias de demonstração seguem a mesma regra (o vídeo do PROMPT 06 usa fundo sólido, filete dourado e barra de tempo).

Revisão de 06/12/2026: as capas `capa-editorial` e `capa-editorial-noite` perderam o degradê, o sol e a lua luminosos e passaram a superfície sólida com borda; o véu em degradê do cartão da pausa diária (`vinheta-capa`) foi removido; botões de reproduzir e o mini player perderam a sombra; o halo translúcido do tutorial virou contorno sólido; o vídeo de demonstração foi refeito sem céu em degradê nem sol. Correções feitas nos componentes reutilizáveis (`CapaConteudo`, `CardPausaDiaria`, `ControlesPlayer`, `PlayerVideo`, `MiniPlayer`, utilitários em `global.css`), o que cobre capas de áudios, vídeos, cursos, séries, jornadas, retiros, materiais e as áreas do Explorar. O logotipo oficial mantém o arquivo original (PD-112).

## 13. Imagens

### 13.1 Critérios

Priorizar fotografias reais e autorizadas: paisagens, luz natural, natureza, objetos simples (livro, xícara, caderno). Fotos do Padre Alex somente reais e autorizadas, só em autoria e apresentação. Fotos do assinante enviadas por ele.

Evitar: aparência gerada artificialmente, brilho solar exagerado, símbolos religiosos em excesso, texto dentro da imagem, imagens sem licença.

### 13.2 Proporções

| Uso | Proporção | Tratamento |
|---|---|---|
| Card da pausa diária | 16:9 (recorte à direita no celular) | Com fotografia autorizada: véu verde-900 uniforme sob o texto, sem degradê. Sem fotografia: faixa em `card-selecionado` sólido com divisor inferior |
| Capa de áudio | 1:1 | Sem texto na imagem |
| Miniatura de lista (Explorar) | 4:3 | Raio igual ao do card no lado esquerdo |
| Série e aula | 16:9 | |
| Travessia e retiro | 4:5 na página de detalhe, 4:3 em listas | |
| E-book e PDF | 3:4 (capa) | Sombra leve no claro, borda no escuro |
| Avatar | 1:1 circular | |

### 13.3 Sem imagem

Placeholder: superfície sólida `card-selecionado` (na oração da noite, `fundo-secundario`), borda `borda` de 1 px e o ícone do formato ou do módulo centralizado em `destaque`. Sem degradê, brilho, ponto luminoso ou textura (12.2). Avatar sem foto: iniciais (até 2 letras) em Lora sobre verde-600 com texto dourado. Autor sem foto: ícone `user` neutro. Nunca gerar ou inventar fotografia do Padre Alex.

### 13.4 Otimização

AVIF ou WebP com JPEG de reserva; `srcset` e `sizes`; `width` e `height` sempre declarados; `loading="lazy"` fora da primeira dobra e `fetchpriority="high"` na imagem da pausa diária; cor dominante como fundo enquanto carrega; tamanho máximo de 200 KB por imagem de card.

## 14. Dados, tabelas, gráficos e finanças

Regras de negócio dos indicadores em RN-06 ([REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md)).

### 14.1 Indicador clicável

Título, valor (`admin-metrica`), unidade, período ("Últimos 30 dias"), variação opcional com sinal e texto ("+12 em relação ao mês anterior"), rodapé "Ver lista" com seta. O card inteiro é um link com nome acessível completo ("Assinaturas ativas: 1.284. Ver lista"). Estados: carregando (esqueleto), sem dados ("Nenhum dado no período"), erro ("Não foi possível carregar. Tentar de novo").

### 14.2 Tabelas

Cabeçalho fixo ao rolar; texto alinhado à esquerda; números e valores à direita com algarismos tabulares; datas `dd/mm/aaaa` e `dd/mm/aaaa hh:mm`; ordenação pelo cabeçalho com `aria-sort` e ícone; busca e filtros acima; paginação abaixo com "Mostrando 1 a 25 de 1.284"; ações da linha em botão "Ações" com menu e as principais visíveis; seleção com checkbox; estado vazio com orientação; exportação visível só com permissão. Abaixo de 1024 px: colunas secundárias ocultáveis pelo usuário e rolagem horizontal permitida apenas dentro da tabela, com a primeira coluna fixa.

### 14.3 Gráficos

Título explícito, legenda, eixos com rótulo e unidade, valores legíveis (≥ 13 px), cores da seção 3.4, linhas de grade discretas, dica ao passar o mouse e ao focar pelo teclado, clique na série abre a lista filtrada, botão "Ver como tabela" com os mesmos dados. Tipos permitidos: barras, linhas, barras empilhadas (split), rosca só para até 4 partes. Nada de 3D, gráficos decorativos ou animação de entrada longa. Biblioteca escolhida no PROMPT 09.

### 14.4 Formatação brasileira

| Dado | Formato |
|---|---|
| Moeda | `R$ 1.440,00` (`Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`) |
| Negativos | `−R$ 45,00` em `financeiro-saida`, com sinal, nunca só pela cor |
| Números | `1.284` |
| Percentual | `12,5%` |
| Data | `05/12/2026`; por extenso no app: "Sábado, 5 de dezembro" |
| Hora | `21:37` (America/Recife) |
| Duração | "4 min" em cards; `3:42` no player |
| Telefone | `(81) 99999-9999` |
| Número do assinante | `365-48213907`, fonte tabular, com botão "Copiar" |

### 14.5 Padrões financeiros

- Separar visualmente os tipos de valor de RN-10.1 com rótulos explícitos ("Valor bruto", "Tarifas", "Valor líquido", "A receber", "Disponível para saque").
- Demonstrativo de split: barra empilhada horizontal com as duas beneficiárias + tabela com valores e a versão da regra aplicada.
- Saldos da própria conta em destaque; valores da outra empresa nunca aparecem como saldo, apenas como parcela de cada venda (RN-12).
- Todo valor monetário em fonte tabular e alinhado à direita.

## 15. Responsividade

| Faixa | Larguras de teste | App do assinante | Admin e Master |
|---|---|---|---|
| Compacto | 320 | Margem 20 px; grade de módulos em 1 coluna; rótulos da navegação em 2 linhas se preciso | Não é alvo; conteúdo acessível com menu em gaveta |
| Celular | 360, 390, 430 | Layout de referência; grade 2 colunas | Menu em gaveta com botão "Menu" (ícone e texto) |
| Tablet | 768 | Coluna central de 560 px | Menu em gaveta; tabelas com colunas ocultáveis |
| Notebook | 1024 | Coluna central | Menu lateral recolhido em trilho de 72 px com dicas, expansível |
| Desktop | 1280, 1440 | Coluna central | Menu lateral completo |
| Amplo | 1920 | Coluna central | Conteúdo limitado a 1440 px e centralizado |

Celular: respeitar `env(safe-area-inset-*)`; navegação inferior acima da área do gesto; com teclado virtual aberto, esconder a navegação inferior e manter o botão de salvar visível; funcionar em retrato e paisagem sem bloquear orientação. O app do assinante nunca tem rolagem horizontal de página.

## 16. Desempenho visual

- Tokens e estilos centralizados; um único conjunto de componentes para os três ambientes.
- Duas famílias variáveis, subconjunto latino, auto-hospedadas.
- Ícones Lucide importados individualmente (sem pacote inteiro).
- Sem sombras no tema escuro, sem desfoque de fundo (`backdrop-filter`) em listas, sem animações em laço.
- Animar só `opacity` e `transform`.
- Imagens conforme seção 13.4.
- Sem bibliotecas de componentes visuais prontas (evita peso e aparência genérica); componentes acessíveis próprios, com exceção avaliada no PROMPT 03 para primitivas complexas (diálogo, menu), registrada em DECISOES_TECNICAS.

## 17. UX writing

Requisito permanente de qualidade.

### 17.1 Regras

- Linguagem natural, humana e profissional, em português brasileiro correto e acessível.
- **Proibido o travessão (—)** como pontuação, separador de frases ou em títulos.
- Sem emojis decorativos. Exceção: registro de humor.
- Sem frases genéricas, repetitivas ou rebuscadas. Sem clichês, tom excessivamente motivacional ou expressões artificiais.
- Instrução curta quando ela basta. Títulos objetivos.
- Botões dizem a ação com verbo: "Ouvir áudio de hoje", "Escrever no meu diário", "Salvar minhas anotações", "Baixar para ouvir sem internet", "Continuar minha jornada", "Renovar minha assinatura", "Ver meus pagamentos", "Voltar ao início".
- Erros dizem o que aconteceu e o que fazer, sem termos técnicos.
- App do assinante: acolhedor, tratamento por "você", sem infantilizar. Administração: profissional e objetivo.
- "Ajuda com o aplicativo" é suporte técnico. "Preciso de uma pausa" é acolhimento. Nunca prometer atendimento psicológico.
- Datas e números no formato da seção 14.4.

### 17.2 Nomenclatura oficial

| Contexto | Nome |
|---|---|
| Navegação inferior | Hoje, Explorar, Diário, Perfil |
| Módulos | Minha Espiritualidade, Minha Mente, Meu Diário, Meu Planner, Preciso de uma Pausa, Escola da Vida |
| Subtítulos de módulo | Meu Diário: "Diário da Vida Real". Meu Planner: "Planner 365" |
| Áreas do Explorar | Travessias, Séries e Aulas, Biblioteca de Áudios, Biblioteca de Vídeos, Leituras e Reflexões, Ferramentas Práticas, E-books (cadastráveis na vitrine; PROMPT 06, PD-111) |
| Diário | Pergunta de hoje, Minhas anotações, Como me sinto, Minhas reflexões, Favoritos |
| Perfil | Minha Jornada 365, Meus favoritos, Meus downloads, Minha assinatura, Meus pagamentos, Notificações, Ajustar visualização, Configurações, Privacidade, Ajuda com o aplicativo, Sair |
| Áudio do dia | Card "Sua pausa diária", botão "Ouvir áudio de hoje" |
| Humor | "Como você está hoje?" |
| Notificações | Botão "Avisos" |

Capitalização: nomes de módulo com iniciais maiúsculas; botões e frases só com a primeira letra maiúscula.

### 17.3 Exemplos

| Evitar | Preferir |
|---|---|
| "Erro 401: sessão inválida" | "Sua sessão terminou. Entre de novo para continuar." |
| "Ops! Algo deu errado 😢" | "Não conseguimos abrir este conteúdo agora. Tente de novo em alguns minutos." |
| "Sua jornada transformadora começa agora!" | "Tudo pronto. Vamos começar?" |
| "Sincronização pendente" | "Suas informações serão atualizadas quando a conexão voltar." |
| "Campo obrigatório" | "Escreva seu nome para continuar." |
| "Tem certeza?" | "Excluir este registro? Ele não poderá ser recuperado." |
| Admin: "Ops, nada aqui!" | Admin: "Nenhum assinante encontrado com esses filtros." |

A auditoria final (PROMPT 16) revisa todos os textos visíveis.

## 18. Especificações conceituais das telas

Orientação para os prompts de construção. Não são telas implementadas.

### 18.1 Hoje (A16, PROMPT 05)

De cima para baixo:
1. Cabeçalho: marca, "Avisos" com contador ligado aos dados e avatar do próprio assinante (foto ou iniciais, nunca a foto do Padre Alex), que abre Meu Perfil.
2. Sobretítulo com a data por extenso ("SÁBADO, 5 DE DEZEMBRO").
3. Saudação "Bom dia, Maria!" (PROMPT 05) conforme o horário (bom dia até 11h59, boa tarde até 17h59, boa noite depois), em `texto-saudacao`.
4. Mensagem de acolhimento do dia em `corpo` e `texto-secundario` (ex.: "Você não precisa resolver a vida inteira hoje.").
5. Card "Sua pausa diária" com imagem, título, autor, duração e "Ouvir áudio de hoje".
6. "Como você está hoje?" com 5 opções rotuladas: Muito triste, Triste, Regular, Bem, Muito bem (rótulos do PROMPT 05). Opcional; escolher e tocar em "Salvar". Depois: "Registrado. Obrigado por compartilhar." e opção de mudar.
7. Grade 2 × 3 dos módulos: ícone dourado acima, título, descrição curta. Uma coluna abaixo de 360 px ou com texto ampliado.
8. "Continuar de onde parou", quando houver um áudio começado.
9. Navegação inferior. O mini player fica logo acima dela, sem cobri-la.

A frase de acolhimento e a mensagem do humor são cadastráveis pela administração.

### 18.2 Explorar (A54, PROMPT 06)

1. Título "Explorar" e descrição "Conteúdos, jornadas e recursos para cada momento."
2. Campo de busca em pílula com rótulo visível ("Buscar conteúdo, tema ou série").
3. "Continuar de onde parei", só quando há algo começado (PROMPT 06).
4. Lista das áreas, vindas da vitrine cadastrável. No PROMPT 06 são 7: Travessias, Séries e Aulas, Biblioteca de Áudios, Biblioteca de Vídeos, Leituras e Reflexões, Ferramentas Práticas, E-books. Ícone em moldura 4:3 à esquerda (sem imagem cadastrada), título em `titulo-item`, descrição em `apoio`, seta.
5. Seção "Em destaque" (rolagem horizontal com botões "Anterior" e "Próximo" visíveis, que quebram linha com texto ampliado; nunca só por arrasto).
6. Seções "Recomendados para você" e "Novidades".
7. "Temas": categorias do Explorar e da Escola da Vida em pílulas.

Ícones das áreas (PROMPT 06, dentro da regra 12.1): `route` (Travessias), `layers` (séries), `audio-lines` (áudios), `clapperboard` (vídeos), `book-text` (leituras), `wrench` (ferramentas), `library` (e-books). Coleções: `layers` série, `graduation-cap` curso, `flower-2` treinamento, `route` Travessia, `feather` retiro.

### 18.3 Diário (A33, PROMPT 07)

1. Título "Diário" com ícone e descrição "Um espaço para pensar, sentir e escrever."
2. Cartão claro "PERGUNTA DE HOJE" com a pergunta em `titulo-destaque` e botão "Escrever no meu diário" (verde-700, texto marfim).
3. Selo de privacidade discreto: "Só você vê o que escreve aqui." (texto provisório, PD-009).
4. "Meus registros": Minhas anotações (com contagem), Como me sinto, Minhas reflexões, Favoritos.
5. Acesso ao calendário emocional.

### 18.4 Perfil (A60, PROMPT 08)

1. Título "Meu Perfil".
2. Identificação do assinante: foto (ou iniciais), nome completo, número `365-XXXXXXXX` com "Copiar", "Assinante desde dezembro de 2026", plano e situação em selo com texto ("Plano Anual · Ativa"), "Válida até 05/12/2027". Botão "Editar meus dados".
3. "Minha Jornada 365": dados de participação com significado definido (ex.: "Dias com prática este mês", "Travessias concluídas"). Métricas finais em PD-008.
4. Lista: Meus favoritos, Meus downloads, Minha assinatura, Meus pagamentos, Notificações, Ajustar visualização, Configurações, Privacidade, Ajuda com o aplicativo.
5. "Sair" separado, ao final, em estilo secundário.

### 18.5 Dashboard administrativo (B04, PROMPT 09)

1. Trilha "Visão geral" e título "Painel".
2. Filtro de período (padrão: últimos 30 dias) que vale para toda a página.
3. Linha de indicadores clicáveis: Total de assinantes, Assinaturas ativas, Vencem em 7 dias, Expiradas, Conteúdos publicados, Falhas de automação. Cada um abre a lista filtrada.
4. Gráficos: novas assinaturas por semana (barras), vendas por plano (barras), com "Ver como tabela".
5. Painel "Precisa de atenção": vencimentos próximos e pendências editoriais (ex.: dias sem áudio programado), em lista com links.
6. Só aparecem blocos de módulos permitidos ao administrador.

### 18.6 Dashboard ADM Master (C02, PROMPT 14)

1. Menu grafite com "ADM Master FloxHub".
2. Indicadores consolidados: assinantes ativos, receita bruta do período, parcela FloxHub, parcela 365, transações com problema, integrações com falha, eventos de segurança.
3. Demonstrativo de split do período (barra empilhada e tabela).
4. Situação das integrações (lista com estado em texto e ícone).
5. Últimos eventos de auditoria relevantes, com link para a Central de Logs.
6. Atalhos de governança: administradores, funções, regras de split.
