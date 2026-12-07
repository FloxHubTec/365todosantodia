# DIRETRIZ PERMANENTE COMPLEMENTAR | GESTÃO INTEGRAL E COMPARTILHADA DOS CONTEÚDOS

Texto integral recebido da responsável em 07/12/2026. Incorporada principalmente aos PROMPTS 10, 14 e 16 (ver [INDICE_EXECUCAO.md](INDICE_EXECUCAO.md)).

Complementar a diretriz de acesso unificado e navegação entre ambientes.

## 1. CENTRAL DE GESTÃO DE CONTEÚDOS

O ADM Master FloxHub e os administradores autorizados do 365 Todo Santo Dia deverão possuir acesso a uma Central de Gestão de Conteúdos.

Essa central será responsável por toda a alimentação editorial do aplicativo.

Permitir o cadastro, envio de arquivos, edição, organização, programação, publicação, despublicação e arquivamento de:

- Áudios diários.
- Áudios gerais.
- Vídeos.
- Fotografias.
- Capas.
- Textos.
- Orações.
- Evangelhos.
- Reflexões.
- E-books.
- PDFs.
- Cursos.
- Séries.
- Módulos.
- Aulas.
- Travessias.
- Retiros.
- Treinamentos.
- Perguntas diárias.
- Exercícios.
- Modelos de planejamento.
- Guias.
- Checklists.
- Materiais complementares.
- Conteúdos institucionais.
- Tutoriais.
- Orientações de utilização.

Todos os demais conteúdos dinâmicos identificados na MATRIZ_DE_CONTEUDOS.md também deverão possuir gerenciamento administrativo correspondente.

## 2. AUTORIDADE DO ADM MASTER

O ADM Master deverá possuir acesso integral à Central de Gestão de Conteúdos e a todas as funcionalidades editoriais.

Não limitar o ADM Master a indicadores, monitoramento ou configurações.

O ADM Master deverá conseguir executar diretamente todas as operações editoriais autorizadas, incluindo cadastro e publicação de conteúdos.

## 3. ADMINISTRADORES DO 365 TODO SANTO DIA

Os administradores do 365 Todo Santo Dia deverão conseguir alimentar o aplicativo conforme as permissões concedidas pelo ADM Master.

Permitir definir permissões por módulo e ação, incluindo cadastro, edição, aprovação, publicação, programação e gerenciamento de mídias.

## 4. CENTRAL COMPARTILHADA

Não criar duas bases editoriais independentes.

A Central de Gestão de Conteúdos deverá utilizar os mesmos componentes, serviços, arquivos, identificadores e registros nos ambientes ADM Master e Administração 365.

Um conteúdo cadastrado pelo ADM Master deverá estar disponível para gerenciamento pelos administradores autorizados do 365, e vice-versa.

## 5. ALIMENTAÇÃO POR ÁREA DO APLICATIVO

Disponibilizar uma visão organizada por todas as telas e módulos do assinante.

O administrador deverá conseguir identificar:

- O que precisa alimentar.
- Onde cadastrar.
- Quais arquivos são necessários.
- Quais conteúdos estão publicados.
- Quais estão programados.
- Quais estão incompletos.
- Quais áreas precisam de novos materiais.
- Como o conteúdo aparecerá ao assinante.

Cada área deverá possuir acesso direto ao formulário ou módulo correspondente.

## 6. CADASTRO E UPLOAD

Implementar interfaces funcionais de cadastro e seleção de arquivos.

Na primeira fase, utilizar armazenamento local demonstrativo adequado, permitindo testar o fluxo de inclusão, edição, publicação e visualização.

Na segunda fase, substituir os adaptadores locais pela infraestrutura de armazenamento definitiva.

Não apresentar botões de upload meramente decorativos.

Não depender de alteração do código-fonte para alimentação editorial.

## 7. PRÉ-VISUALIZAÇÃO

Permitir que os administradores autorizados visualizem o conteúdo antes da publicação, utilizando as interfaces reais do aplicativo.

Após a publicação demonstrativa, o conteúdo deverá aparecer nas áreas selecionadas, respeitando elegibilidade, programação e permissões.

## 8. PRIVACIDADE

A gestão integral dos conteúdos editoriais não concede acesso aos registros pessoais privados dos assinantes.

Preservar a separação entre conteúdo administrável e informações íntimas do diário, planner e registros emocionais.

## 9. VALIDAÇÃO OBRIGATÓRIA

Testar os seguintes cenários:

- ADM Master cadastra um áudio e publica no aplicativo.
- Administrador 365 autorizado cadastra um vídeo.
- ADM Master cadastra um e-book.
- Administrador autorizado cria uma série e suas aulas.
- Administrador programa uma pergunta diária.
- Conteúdos publicados aparecem nas áreas correspondentes.
- Os dois ambientes administrativos compartilham a mesma base editorial.
- Administradores sem permissão não conseguem executar operações restritas.
- Conteúdos despublicados respeitam as regras de disponibilidade.
- A pré-visualização reutiliza as interfaces reais.
- Nenhum conteúdo editorial depende de alteração manual do código-fonte.

## 10. CONTINUIDADE

Incorporar esta diretriz principalmente aos PROMPTS 10, 14 e 16.

Atualizar os documentos pertinentes sem duplicação.

Caso essas etapas ainda não tenham sido executadas, incorporar os requisitos à implementação planejada.

Caso já tenham sido executadas, revisar e corrigir exclusivamente as funcionalidades ausentes ou inconsistentes.

Respeitar TOKEN_EFFICIENCY.md e todas as diretrizes permanentes de identidade visual, acessibilidade, privacidade e UX Writing.

Não conectar serviços externos.

Não iniciar a segunda fase.

Após a validação, continuar automaticamente a execução sequencial previamente autorizada.

FIM DA DIRETRIZ COMPLEMENTAR.
