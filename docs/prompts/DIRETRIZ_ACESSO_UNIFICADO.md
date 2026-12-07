# DIRETRIZ PERMANENTE COMPLEMENTAR | ACESSO UNIFICADO E NAVEGAÇÃO ENTRE AMBIENTES

Texto integral recebido da responsável em 07/12/2026. Prevalece sobre qualquer instrução anterior que determine acesso exclusivo dos administradores aos respectivos painéis. Implementação registrada em [INDICE_EXECUCAO.md](INDICE_EXECUCAO.md) e incorporada a PERMISSOES seção 7.

## 1. CORREÇÃO OBRIGATÓRIA DE ARQUITETURA E EXPERIÊNCIA

Revisar a arquitetura de autenticação, autorização, sessão, navegação e redirecionamento do projeto 365 Todo Santo Dia.

Foi identificado que, ao realizar login com o perfil ADM Master, o usuário é direcionado exclusivamente ao painel administrativo.

Esse comportamento não corresponde à experiência desejada e deverá ser corrigido.

O aplicativo do assinante e os ambientes administrativos não deverão funcionar como experiências mutuamente exclusivas.

Os administradores também são usuários do aplicativo.

O painel administrativo deverá ser uma funcionalidade adicional disponibilizada conforme as permissões da conta conectada.

## 2. LOGIN UNIFICADO

Estabelecer uma única experiência de autenticação para os três perfis:

- Assinante.
- Administrador 365 Todo Santo Dia.
- ADM Master.

Após realizar login, o sistema deverá identificar automaticamente as permissões vinculadas à conta.

Independentemente do perfil, o usuário deverá possuir acesso ao aplicativo normal, respeitando suas autorizações.

O destino padrão após o login deverá ser a tela Hoje do aplicativo.

Não redirecionar obrigatoriamente administradores para o painel administrativo.

Não exigir novos logins para alternar entre ambientes.

Não solicitar credenciais adicionais simplesmente para navegar entre ambientes autorizados.

Reutilizar a mesma identidade e sessão autenticada.

## 3. ACESSO DO ASSINANTE

O assinante deverá possuir acesso às funcionalidades normais do aplicativo, conforme seu plano e suas autorizações.

Não apresentar opções administrativas.

Não permitir acesso às rotas administrativas.

## 4. ACESSO DO ADMINISTRADOR 365

O administrador autorizado deverá possuir acesso ao aplicativo normal, incluindo:

- Hoje.
- Explorar.
- Minha Espiritualidade.
- Minha Mente.
- Diário.
- Planner.
- Escola da Vida.
- Travessias.
- Retiros.
- Áudios.
- Vídeos.
- E-books.
- Materiais.
- Favoritos.
- Downloads.
- Perfil.

Além dessas funcionalidades, deverá possuir acesso ao painel administrativo do 365 Todo Santo Dia, conforme as permissões concedidas pelo ADM Master.

O administrador deverá poder utilizar o aplicativo normalmente e acessar a administração quando desejar.

Não exigir contratação de assinatura comercial para que administradores autorizados possam acessar os conteúdos necessários às suas atribuições.

Diferenciar acesso administrativo autorizado de assinatura comercial efetivamente contratada.

Não contabilizar contas administrativas como assinaturas pagantes sem contratação efetiva.

## 5. ACESSO DO ADM MASTER

Utilizar a nomenclatura oficial ADM Master.

Não utilizar as nomenclaturas ADM Geral, Super Admin ou outras denominações alternativas nas interfaces.

A FloxHub será a responsável pelo perfil ADM Master.

O ADM Master deverá possuir acesso integral aos três ambientes:

1. Aplicativo normal.
2. Painel administrativo 365 Todo Santo Dia.
3. Painel ADM Master.

O ADM Master deverá conseguir acessar todas as telas, módulos, conteúdos e funcionalidades administrativas da plataforma.

Não limitar sua experiência ao painel ADM Master.

Não exigir utilização do modo de suporte para acessar normalmente o aplicativo com sua própria conta.

Não criar contas independentes para cada ambiente quando uma única identidade autorizada for suficiente.

## 6. DIFERENÇA ENTRE ACESSO NORMAL E MODO DE SUPORTE

Diferenciar obrigatoriamente duas funcionalidades.

### Acesso normal ao aplicativo

O administrador utiliza o aplicativo com sua própria conta.

Poderá:

- Navegar.
- Ouvir conteúdos.
- Assistir às aulas.
- Ler materiais.
- Favoritar.
- Utilizar seu próprio diário.
- Utilizar seu próprio planner.
- Consultar seu perfil.
- Testar funcionalidades autorizadas.

Os registros pessoais deverão pertencer exclusivamente à sua própria conta.

### Visualização como outro usuário

Funcionalidade exclusiva do ADM Master, destinada ao diagnóstico e suporte.

Permitir visualizar a experiência de um assinante ou administrador específico.

Esse modo deverá respeitar as restrições de privacidade e permanecer somente para leitura, sem produzir registros ou alterações indevidas em nome da pessoa visualizada.

Não confundir o acesso normal do administrador ao aplicativo com a visualização de suporte.

## 7. NAVEGAÇÃO ENTRE AMBIENTES

Manter a navegação principal do aplicativo:

- Hoje.
- Explorar.
- Diário.
- Perfil.

No perfil de administradores autorizados, disponibilizar uma seção denominada Área administrativa.

Para o administrador 365, apresentar:

- Acessar painel administrativo 365.

Para o ADM Master, apresentar:

- Acessar painel administrativo 365.
- Acessar ADM Master.

Nos painéis administrativos, disponibilizar uma opção permanente e facilmente identificável:

- Voltar ao aplicativo.

No painel ADM Master, disponibilizar também:

- Acessar painel administrativo 365.

No painel administrativo 365, quando utilizado pelo ADM Master, disponibilizar:

- Acessar ADM Master.

Preservar a sessão durante todas as transições.

Não exigir logout ou alteração de perfil para navegar entre ambientes autorizados.

## 8. PERMISSÕES E SEGURANÇA

A navegação unificada não deverá reduzir os requisitos de autorização.

O assinante comum não poderá acessar áreas administrativas.

O administrador 365 não poderá acessar funcionalidades exclusivas do ADM Master.

O ADM Master deverá manter sua autoridade administrativa durante a navegação pelos diferentes ambientes.

Não substituir as permissões originais da conta apenas porque o usuário acessou outra interface.

Diferenciar:

- Identidade autenticada.
- Função administrativa.
- Ambiente atualmente visualizado.
- Permissões efetivas.
- Contexto de suporte.

Preservar todas as restrições não delegáveis.

Preservar a privacidade dos registros pessoais de terceiros.

Aplicar verificações demonstrativas nas rotas, serviços e ações.

A autorização efetiva será consolidada no backend durante a segunda fase.

## 9. GESTÃO FINANCEIRA E INDICADORES

Não contabilizar automaticamente contas administrativas como:

- Novos assinantes pagantes.
- Receita contratada.
- Assinaturas comerciais ativas.
- Vendas realizadas.
- Renovações.
- Remuneração FloxHub.
- Distribuições financeiras.

Separar:

- Usuários cadastrados.
- Assinantes pagantes.
- Administradores.
- Contas com acesso institucional autorizado.

Os registros financeiros deverão corresponder exclusivamente a contratações e transações efetivamente registradas.

## 10. REUTILIZAÇÃO DA ARQUITETURA

Reutilizar as interfaces reais já implementadas.

Não criar uma versão separada do aplicativo para administradores.

Não duplicar:

- Telas.
- Componentes.
- Serviços.
- Dados.
- Rotas desnecessárias.
- Players.
- Bibliotecas.
- Diário.
- Planner.
- Regras de negócio.

Utilizar a mesma aplicação com navegação e permissões contextuais.

Preservar as funcionalidades existentes.

## 11. IDENTIDADE VISUAL

Aplicar integralmente o Design System aprovado e as diretrizes permanentes.

Não utilizar:

- Ícones associados à inteligência artificial.
- Sparkles.
- Varinhas mágicas.
- Blur decorativo.
- Glow.
- Pontos luminosos artificiais.
- Degradês decorativos.
- Linguagem artificial.
- Travessões inadequados.

As opções administrativas deverão ser apresentadas de forma profissional e discreta.

Não comprometer a simplicidade da experiência normal do aplicativo.

## 12. TESTES OBRIGATÓRIOS

Validar os seguintes cenários:

### Assinante

- Realiza login.
- Acessa a tela Hoje.
- Navega normalmente.
- Não visualiza opções administrativas.
- Não consegue acessar rotas administrativas diretamente.

### Administrador 365

- Realiza login.
- Acessa a tela Hoje.
- Utiliza o aplicativo normalmente.
- Acessa o painel administrativo.
- Retorna ao aplicativo.
- Mantém a mesma sessão.
- Respeita as permissões concedidas.
- Não acessa o ADM Master.

### ADM Master

- Realiza login.
- Acessa a tela Hoje.
- Utiliza o aplicativo normalmente.
- Acessa o painel administrativo 365.
- Acessa o painel ADM Master.
- Alterna entre os três ambientes.
- Retorna ao aplicativo.
- Mantém a mesma sessão.
- Preserva suas permissões.
- Utiliza separadamente o modo de visualização de suporte.

### Segurança e consistência

- Ausência de elevação indevida de privilégios.
- Isolamento dos registros pessoais.
- Ausência de duplicação de contas.
- Ausência de receitas fictícias associadas a acessos administrativos.
- Preservação da sessão.
- Consistência dos redirecionamentos.
- Funcionamento após atualização da página.
- Responsividade.
- Acessibilidade.
- Tipagem.
- Build.
- Testes de regressão.

## 13. ATUALIZAÇÃO DOS PROMPTS E DOCUMENTAÇÃO

Incorporar esta diretriz aos requisitos dos PROMPTS:

- 03: Arquitetura e rotas.
- 04: Login e autenticação.
- 08: Perfil.
- 09: Administração.
- 14: ADM Master.
- 15: Sessão e funcionamento offline.
- 16: Auditoria e homologação.

Atualizar exclusivamente as seções pertinentes de:

- CLAUDE.md.
- ARQUITETURA.md.
- REQUISITOS.md.
- REGRAS_DE_NEGOCIO.md.
- MAPA_DE_TELAS.md.
- PERMISSOES.md.
- STATUS_DO_PROJETO.md.
- CHANGELOG.md.
- TESTES.md.

Não duplicar documentação.

## 14. EXECUÇÃO E CONTINUIDADE

Aplicar imediatamente esta correção antes de continuar as etapas dependentes.

Caso exista uma etapa em execução, preservar as alterações realizadas e incorporar a correção em um checkpoint seguro.

Aplicar rigorosamente TOKEN_EFFICIENCY.md.

Realizar alterações direcionadas.

Não reconstruir o aplicativo.

Não conectar serviços externos.

Não iniciar a segunda fase.

Não alterar a quantidade de 16 prompts.

Após implementar e testar esta correção, retomar automaticamente a execução sequencial dos prompts restantes, conforme autorização anteriormente concedida.

Esta diretriz prevalece sobre qualquer instrução anterior que determine acesso exclusivo dos administradores aos respectivos painéis.

FIM DA DIRETRIZ COMPLEMENTAR.
