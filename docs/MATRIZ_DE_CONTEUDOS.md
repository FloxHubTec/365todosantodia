# Matriz de conteúdos

Criada no PROMPT 06 e ampliada no PROMPT 07 (06/12/2026). Fonte oficial sobre **formatos, coleções, onde cada coisa aparece, como abre, o que conta como concluído e qual módulo administrativo cuida dela**. Regras de negócio em [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md); entidades em [MODELO_DE_DADOS.md](MODELO_DE_DADOS.md); telas em [MAPA_DE_TELAS.md](MAPA_DE_TELAS.md).

## 1. Princípio

Um item é cadastrado **uma vez** e aparece em vários lugares por referência, sem cópia:

- o **arquivo** fica na biblioteca de mídias (`ArquivoMidia`); o conteúdo aponta para ele por `midiaId`;
- o **conteúdo** tem uma categoria principal e categorias secundárias, e pode estar em várias bibliotecas do Explorar;
- a **coleção** (série, curso, treinamento, Travessia, retiro) aponta para conteúdos nas etapas.

Exemplo da demonstração: o áudio "O perdão como caminho" (`cont-perdao`) aparece em Minha Espiritualidade (categoria principal), em Minha Mente (categoria secundária Perdão), na Biblioteca de Áudios, na série "Fé no meio da rotina" (aula 3) e na "Travessia do perdão" (etapa 1). É um registro só, e o arquivo `midia-amanhecer` também serve a outros conteúdos.

## 2. Formatos

| Formato (`tipoMidia`) | Abre com | Download | Progresso guardado | Conta como concluído | Biblioteca padrão |
|---|---|---|---|---|---|
| Áudio | Player de áudio (A18) e mini player | Sim, com tamanho | Posição em segundos | 90% ouvido (DT-043, PD-094) | Áudios |
| Vídeo | Player de vídeo (`PlayerVideo`) dentro do detalhe ou da aula | Sim, com tamanho | Posição em segundos, a cada 5 s, ao pausar e ao terminar | Fim do vídeo (PD-108) | Vídeos |
| Texto | Detalhe (A30) e leitor com letra ajustável (A31) | Não se aplica | Fração lida | Toque em "Marcar como lido" | Leituras |
| PDF e e-book | Leitor de PDF do navegador (A31) ou leitor do aparelho | Sim, com tamanho | Página atual | Toque em "Marcar como lido" | E-books |
| Exercício (roteiro) | Roteiro guiado no detalhe | Não | Etapa do roteiro | Toque em "Concluir exercício" | Ferramentas |
| Exercício (checklist) | Checklist interativo no detalhe | Não | Itens marcados, neste aparelho | Todos os itens marcados | Ferramentas |

Áudio e vídeo nunca tocam juntos: começar um pausa o outro (DT-051).

## 3. Coleções

Todas usam a mesma estrutura `Jornada` e a mesma página (`DetalheJornada`, `PaginaEtapa`), com vocabulário próprio (DT-049).

| Tipo | Onde aparece | Etapa se chama | Rota da coleção | Rota da etapa |
|---|---|---|---|---|
| Série | Escola da Vida, Explorar, busca | Aula | `/app/escola/series/:slug` | `/app/escola/aulas/:etapaId` |
| Curso | Escola da Vida, busca | Aula | `/app/escola/series/:slug` | `/app/escola/aulas/:etapaId` |
| Treinamento | Minha Mente e Escola da Vida (o mesmo registro) | Aula | `/app/mente/treinamentos/:slug` ou `/app/escola/series/:slug` | `/app/escola/aulas/:etapaId` |
| Travessia | Travessias, Explorar, busca | Etapa | `/app/travessias/:slug` | `/app/travessias/:slug/etapa/:numero` |
| Retiro | Minha Espiritualidade, Travessias (atalho), busca | Etapa | `/app/espiritualidade/retiros/:slug` | `/app/espiritualidade/retiros/:slug/etapa/:numero` |

Uma coleção pode ter módulos (agrupamento de aulas), materiais complementares, plano próprio, período (`janela`) e edição.

### 3.1 Liberação de etapas

| Modo | Regra | Demonstração |
|---|---|---|
| `imediata` | Tudo aberto | "Conversar melhor em família" |
| `sequencial` | A próxima abre quando a anterior é concluída | "Fé no meio da rotina", "Travessia do perdão", Fortemente |
| `diaria` | Uma por dia, contando do dia em que **a pessoa** começou | "7 dias de gratidão" |
| `datas` | Cada etapa abre na data cadastrada | "Caminho do Advento" |
| `calendario_coletivo` | Todos começam juntos numa data; uma etapa por dia | Retiro de Advento, Retiro Quaresmal |

Etapa fechada nunca é erro: a tela diz quando abre ("Esta etapa fica disponível em 13 de dezembro.").

### 3.2 Conclusão da coleção

Conta só as etapas incluídas no plano da pessoa. Concluir uma etapa vale para aquela coleção: concluir a aula 3 da série não marca a etapa 1 da Travessia, mesmo que usem o mesmo áudio. Na Fase 2 o servidor confirma (PD-109).

## 4. Acesso

Calculado por `services/elegibilidade.ts`, igual em cartão, detalhe e etapa:

| Situação | O que a pessoa vê |
|---|---|
| Liberado | O conteúdo |
| Outro plano | "Disponível em outro plano", "Conhecer os planos" (A66, comparação sem venda agressiva) e "Ver minha assinatura" |
| Indisponível (marcado pela equipe ou licença vencida) | "Temporariamente indisponível" |
| Antes do período | "Começa em 10 de fevereiro" |
| Período encerrado | "Esta edição foi encerrada" (ou aberto, se `acessoAposPeriodo`) |
| Sem internet e sem download | "Disponível quando a internet voltar" |

Ocultar na interface não é segurança: na Fase 2 o servidor nega o arquivo (SEGURANCA_E_PRIVACIDADE).

## 5. Estados editoriais

`rascunho`, `incompleto`, `aguardando_publicacao`, `programado`, `publicado`, `despublicado`, `arquivado` (RN-03.3). O assinante vê só `publicado` e `programado` com data alcançada, em lista, busca, vitrine e endereço direto. A pré-visualização da administração (B15P, PROMPT 10) usa as mesmas telas num quadro com `incluirNaoPublicados`, sem gravar uso (RN-15.13, DT-076); a sessão de suporte do PROMPT 14 reutiliza o modo. Fluxo e essenciais para publicar: RN-15.1 a RN-15.3.

## 6. Explorar

| Área | Origem | Rota |
|---|---|---|
| Destaques, recomendados, novidades | `VitrineExplorar` (referências editoriais; item não publicado é descartado) | `/app/explorar` |
| 7 áreas | `VitrineExplorar.areas` (título, descrição, ícone, destino, ordem, ativa) | `/app/explorar` |
| Busca | Título, palavras-chave, categoria e subcategoria, coleção, autor, descrição; sem acento e sem diferença de maiúsculas | `/app/explorar/busca?q=&tipo=&ordem=` |
| Bibliotecas | `Conteudo.bibliotecas` | `/app/explorar/biblioteca/:tipo` |
| Temas | Categorias `explorar` e `escola` com subcategorias | `/app/explorar/tema/:slug`, `/app/escola/tema/:slug` |
| Continuar de onde parei | Progresso e participações da própria pessoa | Explorar e Escola |
| A partir do que você salvou e ouviu | Sugestões pessoais por tema dos favoritos e do que a pessoa acompanha, no plano dela, sem repetir o que já tocou, cada uma com o motivo (RN-16.12). Diário, humor e planner não entram | `/app/explorar`, abaixo de "Recomendados para você" |

A Biblioteca de Áudios mostra também os áudios do dia já recebidos, para ouvir de novo. Isso não altera a distribuição: o áudio do dia continua sem repetir (RN-04).

## 7. Correspondência administrativa

Todo item acima tem módulo de gestão (diretriz de gestão integral; MAPA_DE_TELAS, correspondência editorial). Implementados no PROMPT 10, sobre a base editorial única (DT-074):

| Item | Gestão | Tela | Prompt |
|---|---|---|---|
| Conteúdos, formatos, arquivos, legendas, bibliotecas, categorias secundárias | Biblioteca de conteúdos e editor; Biblioteca de mídias | B14L, B15, B16M | 10 |
| Séries, cursos, treinamentos, módulos e aulas | Séries e aulas; editor de coleção | B19, B20 | 10 |
| Travessias e retiros, modos de liberação, edições e períodos | Travessias e retiros; editor de coleção | B21, B20 | 10 |
| Vitrine do Explorar (áreas, destaques, recomendados, novidades) | Explorar | B18X | 10 |
| Áudio do dia, mensagens, Evangelho | Áudios diários, Tela Hoje, Evangelho do dia | B13, B13H, B16E | 10 |
| Categorias de Espiritualidade, Mente, Pausa e Escola | Categorias; páginas de cada módulo | B25, B16, B17, B17P, B18 | 10 |
| Perguntas do diário, programação e modelos do planner | Perguntas do diário; Modelos do planner | B26, B27 | 10 |
| Canais de suporte | Institucional | B27I | 10 |
| Estados editoriais, programação, calendário e pendências | Painel de publicação em cada editor; Calendário; Central | B15, B28, B14, B14N | 10 |
| Distribuição por pessoa: cobertura, simulador, histórico, processamento diário | Central de distribuição, Simular distribuição, Histórico | B29, B30, B31 | 11 |
| Configuração do motor (modo, ordem, alerta, horizonte) e diagnóstico por assinante | Motor de distribuição (ADM Master) | C22 | 11 |
| Sugestões pessoais do Explorar | Calculadas do acervo e da matriz de Planos; sem cadastro próprio (pesos em PD-147) | B09, B14L | 11 |
| Conteúdo novo a partir de material existente | "Cadastrar como conteúdo novo" no editor, com motivo (RN-16.3) | B15 | 11 |
| Avisos do aplicativo (novo áudio, aula, e-book, retiro, conteúdo programado, assinatura e pagamento) | Automações, Modelos de mensagem, Fila, Notificações, Comunicações | B32 a B36 | 11 |
| Ocorrências técnicas e diagnóstico ("por que não abre") | Central de suporte do ADM Master | C | 14 |

Planos que acessam cada conteúdo: só pela matriz de Planos (B09), RN-15.11. Persistência local da Fase 1: alterações ficam no navegador de quem editou (PD-142).

## 8. Privacidade

Anotações das aulas ficam só no aparelho, fora da sincronização, e nunca entram em diagnóstico, relatório ou log. O diagnóstico registra apenas tipo, código, identificadores, plano e se havia internet.

## 9. Acervo de demonstração

Todo o material é fictício, feito pela equipe do aplicativo, sem voz e sem atribuição ao Padre Alex. Áudios: sons ambientes (PROMPT 05). Vídeo: `video-escola-demo.webm` (36 s, sem narração) com legenda `pt-BR`. PDFs: `ebook-oracao-pessoal-demo.pdf` (6 páginas) e `ficha-planejar-semana-demo.pdf` (2 páginas). Gerados por `scripts/gerar-video-demo.mjs` e `scripts/gerar-materiais-demo.mjs`.

## 10. Meu Diário e Meu Planner (PROMPT 07)

Quatro classes, nunca misturadas. Só a primeira é conteúdo editorial: a administração alimenta o que precisa sem acessar nada íntimo.

| Classe | O que é | Quem vê | Exemplos |
|---|---|---|---|
| 1. Conteúdo administrável | Editorial, gerido no PROMPT 10 | Assinante (publicado) e administração | Perguntas do dia, categorias de pergunta, calendário das perguntas, modelos de planejamento, sugestões de hábitos, categorias de metas |
| 2. Informação pessoal privada | Do titular (RN-05) | Só o titular. Nenhum perfil administrativo, nem o ADM Master | Respostas, escrita livre, reflexões, anotações de aula, gratidão, humor, tarefas, metas, hábitos, lembretes, observações |
| 3. Configuração operacional | Regras do sistema | Administração e Master | Prioridade do motor de perguntas, tolerância dos lembretes, formatos de exportação |
| 4. Informação técnica de diagnóstico | Sem conteúdo | ADM Master (PROMPT 14) | Falha de salvamento (código), armazenamento disponível, operações pendentes, conexão, versão do aplicativo |

### 10.1 Correspondência por tela

| Tela | Rota (`/app`) | Conteúdo editorial | Campos necessários | Fonte | Gestão (prompt) | Permissão | Publicação | Dependências | Estado |
|---|---|---|---|---|---|---|---|---|---|
| A33 Meu Diário | `/diario` | Pergunta do dia | id, título, texto, descrição, categoria, modo, data, janela, jornada, autor, estado, planos, materiais | `perguntas_diario`, `programacao_perguntas` | Perguntas do dia (10) | `conteudos` | RN-03.3; programado só na data | Motor de perguntas (DT-057), PROMPT 11 | Implementada |
| A34 Escrever | `/diario/escrever`, `/diario/:id/editar` | Pergunta, pergunta da etapa, modelo de reflexão | os da pergunta; etapa e modelo | Perguntas, jornadas, modelos | 10 | `conteudos` | RN-03.3 | Jornadas (PROMPT 06) | Implementada |
| A35 Registro e Minhas reflexões | `/diario/:id`, `/diario/reflexoes` | Nenhum | | Pessoal | Nenhuma: privado | Titular | | | Implementada |
| A36 Calendário emocional | `/diario/calendario` | Nenhum (opções de humor são fixas do Design System) | | Pessoal (`humores`, PROMPT 05) | Nenhuma | Titular | | Registro emocional | Implementada |
| A37 Exportar | `/diario/exportar` | Nenhum | | Pessoal | Nenhuma | Titular | | | Implementada |
| Privacidade e Favoritos do diário | `/diario/privacidade`, `/diario/favoritos` | Texto de orientação; favoritos apontam para conteúdos e modelos | | Editorial e favoritos | Textos de orientação (10) | `conteudos` | | PD-121 | Implementadas |
| A38 a A40 Dia, semana, mês | `/planner`, `/planner/semana`, `/planner/mes` | Nenhum | | Pessoal | Nenhuma | Titular | | | Implementadas |
| A41 Tarefas | `/planner/tarefas`, `/planner/tarefas/:id` | Modelos de tarefas | título, itens, tipo, versão | `modelos_planner` | Modelos (10) | `conteudos` | RN-03.3 | | Implementada |
| A42, A43 Metas | `/planner/metas`, `/planner/metas/:id` | Categorias de metas, modelo de metas | nome, ordem; itens | `categorias_meta`, `modelos_planner` | 10 | `conteudos` | RN-03.3 | | Implementadas |
| A44 Hábitos | `/planner/habitos` | Sugestões de hábitos | itens | `modelos_planner` (tipo hábitos) | 10 | `conteudos` | RN-03.3 | | Implementada |
| A45 Gratidão | `/planner/gratidao` | Nenhum | | Pessoal (registro do diário) | Nenhuma | Titular | | DT-058 | Implementada |
| A46 Lembretes | `/planner/lembretes` | Nenhum | | Pessoal | Nenhuma | Titular | | Notificação real (PD-117) | Implementada |
| A47 Histórico | `/planner/historico` | Nenhum | | Calculado dos registros pessoais | Nenhuma | Titular | | | Implementada |
| Modelos | `/planner/modelos` | Modelos de planejamento, exercícios, checklists, guias, orientações | id, tipo, título, descrição, itens, categoria, estado, versão | `modelos_planner` | Modelos (10) | `conteudos` | RN-03.3 | Usar cria cópia pessoal | Implementada |

### 10.2 Regras de correspondência

- A administração cadastra, edita, programa, publica e arquiva perguntas e modelos, sem acesso às respostas nem ao planejamento das pessoas.
- Usar um modelo cria uma cópia pessoal com a origem guardada (`origem`); mudar o modelo depois não altera a cópia.
- A resposta guarda o texto da pergunta exibida; editar a pergunta depois não muda o contexto da resposta.
- Conteúdos da Escola e das Travessias levam ao diário (reflexão da etapa) e ao planner (checklist vira tarefas), sempre na infraestrutura compartilhada e com o vínculo de origem.

## 11. Perfil, Minha Jornada 365, favoritos e downloads (PROMPT 08)

| Tela | Fonte | Regra |
|---|---|---|
| Minha Jornada 365 (A62) e Meu histórico (A62H) | Progresso, práticas e participações do titular (`services/jornada365.ts`) | Um indicador é a contagem do mesmo filtro usado no histórico (RN-06.5). Diário e registros emocionais não entram na contagem. Conteúdo que saiu do acervo não vira registro |
| Meu progresso (A62P) | Progresso e participações | Fração só com base objetiva (tempo, página ou parte lida). Sem base, sem percentual |
| Meus favoritos (A63) | Lista única de favoritos (DT-045) | Item que saiu do acervo aparece como "Conteúdo que não está mais disponível", com remoção; item de outro plano ou indisponível mostra o aviso |
| Meus downloads (A64) | Downloads deste aparelho | Arquivo que sumiu do aparelho aparece como removido, com "Baixar de novo". Preferências de download ficam no aparelho |
| Planos (A66) | `planosAutorizados` de jornadas e conteúdos | O que cada plano inclui é lido do acervo; Fortemente ou um retiro só aparecem no plano que os libera |

