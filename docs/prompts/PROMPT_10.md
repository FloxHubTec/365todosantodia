# PROMPT 10/16 | CENTRAL DE GESTÃO EDITORIAL E ALIMENTAÇÃO INTEGRAL DO APLICATIVO

Texto integral recebido da responsável em 07/12/2026. Registro de execução em [INDICE_EXECUCAO.md](INDICE_EXECUCAO.md). Complementado pela [diretriz de gestão integral e compartilhada dos conteúdos](DIRETRIZ_GESTAO_CONTEUDOS.md).

## 1. OBJETIVO

Implementar a central administrativa responsável por toda a alimentação editorial do 365 Todo Santo Dia.

Consultar CLAUDE.md, STATUS_DO_PROJETO.md, TOKEN_EFFICIENCY.md, DESIGN_SYSTEM.md, MATRIZ_DE_CONTEUDOS.md e somente as seções pertinentes dos requisitos, permissões e regras de negócio.

Aplicar integralmente as diretrizes permanentes, incluindo acessibilidade, UX Writing, proibição de estética associada à inteligência artificial, gestão integral, visão global ADM Master e economia de tokens.

Reutilizar os layouts administrativos, componentes e serviços existentes.

Toda a implementação deverá funcionar com dados simulados e persistência local compartilhada.

## 2. CENTRAL DE GESTÃO EDITORIAL

Implementar uma visão consolidada de todos os conteúdos do aplicativo.

Apresentar indicadores de:

- Conteúdos cadastrados.
- Conteúdos publicados.
- Conteúdos programados.
- Rascunhos.
- Conteúdos incompletos.
- Conteúdos despublicados.
- Conteúdos arquivados.
- Áudios disponíveis.
- Vídeos disponíveis.
- E-books disponíveis.
- Aulas disponíveis.
- Jornadas disponíveis.
- Perguntas do diário.
- Materiais complementares.
- Datas sem programação.
- Categorias sem conteúdo.

Todos os indicadores deverão corresponder aos registros existentes e permitir detalhamento.

Não utilizar números meramente decorativos.

## 3. MATRIZ DE ALIMENTAÇÃO DO APLICATIVO

Utilizar MATRIZ_DE_CONTEUDOS.md como referência oficial.

Revisar todas as telas implementadas nos PROMPTS 04 a 08.

Identificar cada elemento editorial que dependa de atualização administrativa.

Implementar sua funcionalidade correspondente de gerenciamento.

Nenhum conteúdo editorial recorrente deverá depender de alteração do código-fonte.

Criar uma visão administrativa denominada “Alimentação do aplicativo”, organizada pelas áreas que o assinante visualiza.

Permitir consultar:

- Nome da área.
- Conteúdos associados.
- Quantidade publicada.
- Quantidade programada.
- Quantidade incompleta.
- Última atualização.
- Necessidade de alimentação.
- Acesso ao gerenciamento correspondente.
- Pré-visualização da área.

Essa funcionalidade deverá facilitar a operação por pessoas sem conhecimentos técnicos.

## 4. GESTÃO DA TELA HOJE

Permitir gerenciar:

- Mensagens diárias.
- Mensagens de acolhimento.
- Pausa diária.
- Áudios diários.
- Títulos.
- Descrições.
- Capas.
- Autores.
- Destaques.
- Programação.
- Conteúdos recomendados.
- Textos institucionais autorizados.

As alterações editoriais deverão refletir na interface real do assinante, respeitando os critérios de publicação e elegibilidade.

Não duplicar os conteúdos em bases independentes.

## 5. GESTÃO DE ÁUDIOS DIÁRIOS

Implementar cadastro e gerenciamento de áudios.

Cada conteúdo deverá possuir, conforme aplicável:

- Identificador único.
- Título.
- Descrição.
- Arquivo de áudio.
- Autor.
- Capa.
- Duração.
- Categoria.
- Subcategoria.
- Palavras-chave.
- Data de produção.
- Data de publicação.
- Permissão de reutilização.
- Tipo de conteúdo.
- Sazonalidade.
- Planos autorizados.
- Permissão de download.
- Status editorial.
- Histórico de alterações.

Permitir:

- Cadastrar.
- Editar.
- Ouvir prévia.
- Substituir arquivo.
- Vincular a categorias.
- Programar.
- Publicar.
- Despublicar.
- Arquivar.

Ao substituir material substancialmente diferente, preservar a identidade e o histórico das versões anteriores conforme as regras documentadas.

Não permitir que uma alteração de arquivo invalide silenciosamente o histórico de distribuição.

## 6. BIBLIOTECA CENTRALIZADA DE MÍDIAS

Implementar uma biblioteca única para gerenciamento de:

- Áudios.
- Vídeos gravados.
- Fotografias.
- Capas.
- PDFs.
- E-books.
- Imagens institucionais.
- Materiais complementares.

Permitir selecionar arquivos locais demonstrativos, visualizar informações e associar uma mídia a diferentes conteúdos.

Preparar:

- Identificador.
- Nome.
- Formato.
- Tamanho.
- Duração.
- Origem.
- Direitos de utilização.
- Autor.
- Data de cadastro.
- Versão.
- Status.
- Permissão de download.
- Conteúdos vinculados.

Utilizar armazenamento local apropriado aos arquivos demonstrativos.

Não conectar armazenamento externo.

Não duplicar arquivos utilizados em diferentes áreas.

Impedir exclusão indevida de mídias vinculadas a conteúdos ativos.

Apresentar as referências existentes antes de remover um arquivo.

## 7. GESTÃO DE MINHA ESPIRITUALIDADE

Implementar administração de:

- Evangelho do dia.
- Oração da manhã.
- Oração da noite.
- Leituras.
- Reflexões.
- Exame de consciência.
- Conteúdos espirituais.
- Retiros digitais.
- Retiro Quaresmal.

Permitir configuração de textos, áudios, categorias, autores, fontes, referências religiosas e materiais complementares.

O Evangelho deverá possuir data de referência específica.

Não permitir que conteúdo atemporal seja identificado incorretamente como Evangelho de uma determinada data.

Preparar identificação das fontes e dos direitos de utilização.

## 8. GESTÃO DE MINHA MENTE

Implementar administração de:

- Categorias.
- Subcategorias.
- Áudios.
- Reflexões.
- Textos.
- Exercícios.
- Treinamentos.
- Materiais complementares.
- Fortemente.

Permitir alterar a organização e a ordem de apresentação.

Não fixar categorias permanentemente no código.

Não criar mecanismos de diagnóstico psicológico.

Não disponibilizar respostas privadas dos assinantes.

## 9. GESTÃO DE PRECISO DE UMA PAUSA

Permitir cadastrar e gerenciar:

- Categorias de acolhimento.
- Ícones funcionais aprovados.
- Descrições.
- Áudios associados.
- Reflexões relacionadas.
- Ordem de apresentação.
- Elegibilidade.
- Status.

Permitir vincular conteúdos existentes na biblioteca centralizada.

Não exigir duplicação de arquivos.

Não confundir a área com atendimento individual ou suporte técnico.

## 10. GESTÃO DA ESCOLA DA VIDA

Implementar gestão completa de:

- Cursos.
- Treinamentos.
- Séries.
- Módulos.
- Aulas.
- Autores.
- Professores.
- Materiais.
- Exercícios.
- Capas.
- Benefícios.
- Elegibilidade.
- Critérios de conclusão.
- Ordem de apresentação.
- Regras de liberação.

Permitir criação de estruturas com quantidades configuráveis de módulos e aulas.

Permitir reorganização por controles acessíveis, sem depender exclusivamente de arrastar elementos.

Reutilizar a arquitetura implementada no PROMPT 06.

## 11. GESTÃO DE TRAVESSIAS E RETIROS

Implementar administração de:

- Nome.
- Capa.
- Descrição.
- Autor.
- Categoria.
- Objetivo.
- Duração.
- Etapas.
- Calendário.
- Áudios.
- Vídeos.
- Textos.
- Exercícios.
- Materiais.
- Regras de liberação.
- Planos autorizados.
- Status.

Permitir jornadas individuais ou coletivas, conforme as modalidades documentadas.

Não fixar duração ou benefícios comerciais.

Utilizar estrutura compartilhada para Travessias, retiros e Retiro Quaresmal.

## 12. GESTÃO DAS BIBLIOTECAS

Implementar gerenciamento de:

- Biblioteca de áudios.
- Biblioteca de vídeos.
- Leituras e reflexões.
- E-books.
- Ferramentas práticas.
- Guias.
- Checklists.
- Exercícios.
- Materiais complementares.

Permitir classificação, vinculação, publicação e organização dos materiais.

Reutilizar os ativos da biblioteca de mídias.

Não criar mecanismos independentes de upload para cada módulo quando um serviço compartilhado for suficiente.

## 13. GESTÃO DO DIÁRIO E PLANNER

Implementar gerenciamento editorial de:

- Perguntas diárias.
- Perguntas temáticas.
- Exercícios de reflexão.
- Orientações.
- Modelos de planejamento.
- Sugestões de hábitos.
- Guias.
- Checklists.
- Categorias de metas.
- Materiais complementares.

Permitir programação antecipada de perguntas e conteúdos.

Preservar a versão da pergunta associada a respostas já registradas.

Não disponibilizar respostas, anotações, sentimentos, tarefas ou metas privadas dos assinantes.

## 14. GESTÃO DA ÁREA EXPLORAR

Permitir administrar:

- Categorias.
- Ordem de apresentação.
- Destaques.
- Conteúdos recomendados editorialmente.
- Novidades.
- Bibliotecas.
- Séries.
- Jornadas.
- Capas.

Diferenciar recomendações editoriais de recomendações individualizadas.

A lógica individualizada será consolidada no PROMPT 11.

## 15. GESTÃO INSTITUCIONAL

Preparar administração de conteúdos que precisam ser atualizados sem programação:

- Boas-vindas.
- Tutorial.
- Instruções de instalação.
- Perguntas frequentes.
- Orientações de utilização.
- Canais oficiais de suporte.
- Textos institucionais.
- Termos de uso.
- Política de privacidade.

Não permitir publicação de documentos jurídicos fictícios como definitivos.

Não modificar a identidade visual ou as regras estruturais da aplicação por meio de campos editoriais genéricos.

Respeitar permissões específicas.

## 16. CATEGORIAS, AUTORES E TAXONOMIA

Implementar gestão centralizada de:

- Categorias.
- Subcategorias.
- Palavras-chave.
- Autores.
- Colaboradores.
- Apresentadores.
- Tipos de conteúdo.

Permitir criação, edição, ordenação, ativação, desativação e arquivamento.

Identificar vínculos existentes antes de excluir registros.

A marca 365 Todo Santo Dia deverá permanecer independente da imagem individual do Padre Alex.

## 17. EDITOR DE CONTEÚDOS

Criar formulários reutilizáveis conforme o tipo de conteúdo.

Prever:

- Campos obrigatórios.
- Campos opcionais.
- Validação.
- Seleção de mídia.
- Seleção de autor.
- Seleção de categorias.
- Elegibilidade.
- Programação.
- Salvamento de rascunho.
- Pré-visualização.
- Publicação.

Evitar formulários excessivamente extensos.

Agrupar informações por finalidade.

Sanitizar conteúdos formatados para evitar inserção de código indevido.

Não permitir publicação quando faltarem informações essenciais definidas pelas regras do conteúdo.

## 18. FLUXO EDITORIAL

Prever estados:

- Rascunho.
- Incompleto.
- Aguardando publicação.
- Programado.
- Publicado.
- Despublicado.
- Arquivado.

Diferenciar estado editorial de elegibilidade comercial.

Permitir ações conforme permissões.

Registrar responsável, data e alterações relevantes.

Preparar versionamento de conteúdos.

Não permitir que uma publicação futura apareça antecipadamente na experiência normal do assinante.

## 19. CALENDÁRIO EDITORIAL

Implementar visualizações:

- Diária.
- Semanal.
- Mensal.
- Lista de publicações.

Permitir:

- Programar conteúdos.
- Alterar programação.
- Consultar datas.
- Identificar conflitos.
- Filtrar por módulo.
- Filtrar por tipo de conteúdo.
- Filtrar por status.
- Identificar datas sem conteúdo.
- Consultar sazonalidade religiosa.
- Preparar programação antecipada.

Utilizar America/Recife como fuso horário padrão.

Não confundir programação editorial com distribuição individualizada.

O motor de distribuição será desenvolvido no PROMPT 11.

## 20. NECESSIDADES DE ALIMENTAÇÃO

Criar uma central de pendências editoriais.

Identificar, quando calculável:

- Datas sem Evangelho programado.
- Datas sem pergunta do diário.
- Falta de áudios elegíveis.
- Categorias vazias.
- Aulas sem materiais obrigatórios.
- Jornadas incompletas.
- E-books sem arquivo.
- Conteúdos sem informações essenciais.
- Publicações com mídia indisponível.
- Programações conflitantes.

Cada alerta deverá permitir abrir o registro correspondente e realizar a correção autorizada.

Não apresentar alertas genéricos desconectados da base de dados.

## 21. PRÉ-VISUALIZAÇÃO DO APLICATIVO

Permitir visualizar conteúdos e áreas utilizando os componentes reais do assinante.

Prever:

- Prévia de conteúdo.
- Prévia mobile.
- Prévia desktop, quando aplicável.
- Prévia de conteúdos ainda não publicados.
- Visualização conforme plano demonstrativo.
- Visualização com textos ampliados.

Não duplicar as telas do aplicativo.

Diferenciar claramente a pré-visualização da experiência publicada.

Não registrar consumo ou progresso de assinantes durante a prévia.

Preparar integração com a visão global ADM Master do PROMPT 14.

## 22. PERMISSÕES EDITORIAIS

Aplicar permissões granulares para:

- Visualizar.
- Criar.
- Editar.
- Aprovar.
- Programar.
- Publicar.
- Despublicar.
- Arquivar.
- Excluir.
- Gerenciar mídias.
- Gerenciar autores.
- Gerenciar categorias.
- Pré-visualizar.
- Exportar relatórios.

A FloxHub continuará responsável pela concessão de permissões.

Nenhum administrador poderá elevar suas próprias atribuições.

Preparar eventos para futura auditoria.

## 23. CORRESPONDÊNCIA ENTRE ADMINISTRAÇÃO E ASSINANTE

Utilizar obrigatoriamente os mesmos serviços e registros demonstrativos.

Validar que:

- Um áudio publicado aparece nas áreas autorizadas.
- Uma pergunta programada aparece na data correspondente.
- Uma aula cadastrada aparece na série vinculada.
- Um e-book publicado aparece na biblioteca.
- Uma jornada atualizada respeita sua estrutura.
- Um conteúdo despublicado deixa de aparecer conforme as regras aplicáveis.
- Uma categoria reorganizada modifica a apresentação correspondente.
- Um material inelegível não aparece como acessível.

Documentar limitações da persistência local entre dispositivos.

## 24. PRIVACIDADE E SEGURANÇA

Não permitir acesso a registros íntimos dos assinantes.

Não utilizar arquivos pessoais reais.

Não expor credenciais.

Validar formatos e tamanhos de arquivos.

Não executar arquivos enviados como código.

Preparar a futura validação de uploads no backend.

Não utilizar mídias protegidas sem autorização.

Não atribuir materiais fictícios ao Padre Alex como se fossem autênticos.

## 25. QUALIDADE VISUAL E ECONOMIA DE TOKENS

Aplicar integralmente o Design System e as diretrizes permanentes.

Não utilizar blur decorativo, glow, degradês artificiais, pontos luminosos, sparkles, varinhas mágicas ou elementos associados à inteligência artificial.

Não utilizar travessões ou linguagem artificial nas interfaces.

Reutilizar formulários, tabelas, filtros, componentes de mídia, páginas de detalhamento e serviços existentes.

Não criar um sistema administrativo independente para cada tipo de conteúdo.

## 26. TESTES E ACEITAÇÃO

Executar testes direcionados de:

- Cadastro e edição.
- Mídias.
- Vínculos.
- Categorias.
- Programação.
- Publicação.
- Despublicação.
- Arquivamento.
- Permissões.
- Pré-visualização.
- Correspondência com o aplicativo.
- Alertas editoriais.
- Privacidade.
- Persistência.
- Responsividade.
- Acessibilidade.
- Tipagem.
- Build.
- Análise estática.
- Regressão dos módulos afetados.

A etapa somente estará concluída quando todas as áreas editoriais implementadas no aplicativo possuírem gerenciamento correspondente ou pendência específica devidamente documentada.

Corrigir falhas impeditivas.

Não inventar resultados.

## 27. DOCUMENTAÇÃO E CONTINUIDADE

Atualizar MATRIZ_DE_CONTEUDOS.md, STATUS_DO_PROJETO.md, CHANGELOG.md, PERMISSOES.md e demais documentos diretamente afetados.

Registrar telas, rotas, funcionalidades, testes, limitações e pendências.

Não duplicar documentação.

Não conectar serviços reais.

Não realizar deploy.

Apresentar relatório conciso e registrar checkpoint.

Após aprovação técnica dos critérios desta etapa, avançar automaticamente para o PROMPT 11, conforme autorização de execução contínua.

FIM DO PROMPT 10/16.
