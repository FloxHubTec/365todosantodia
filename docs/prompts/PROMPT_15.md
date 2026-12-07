# PROMPT 15/16 | PWA, INSTALAÇÃO, ARMAZENAMENTO LOCAL E FUNCIONAMENTO OFFLINE

Texto integral recebido da responsável em 07/12/2026. Registro de execução em [INDICE_EXECUCAO.md](INDICE_EXECUCAO.md).

## 1. OBJETIVO

Consolidar o 365 Todo Santo Dia como Progressive Web App, implementando instalação, armazenamento local, gerenciamento de mídias, abertura sem conexão, funcionalidades offline e preparação para sincronização futura.

Consultar seletivamente as documentações pertinentes e verificar a infraestrutura existente antes de realizar alterações.

Reutilizar os serviços de armazenamento, sessão, conteúdos, downloads, diário, planner e progresso.

Aplicar todas as diretrizes permanentes de acessibilidade, privacidade, design e economia de tokens.

Não conectar backend real.

## 2. CONFIGURAÇÃO PWA

Implementar ou consolidar:

- Web App Manifest.
- Service Worker.
- Identidade da aplicação.
- Nome completo.
- Nome abreviado.
- Ícones.
- Cor de tema.
- Cor de fundo.
- Configuração de abertura.
- Escopo.
- Rota inicial.
- Comportamento em modo instalado.

Utilizar exclusivamente a identidade visual aprovada.

Não criar ícones com estética associada à inteligência artificial.

Validar a configuração efetivamente utilizada pelo projeto.

## 3. ÍCONE E IDENTIDADE DE INSTALAÇÃO

Preparar os formatos e dimensões necessários aos dispositivos compatíveis.

Utilizar o logotipo oficial.

Prever ícones adequados às máscaras utilizadas pelos sistemas operacionais.

Não deformar o logotipo.

Não adicionar elementos luminosos, blur decorativo ou outros efeitos artificiais.

Caso algum arquivo oficial esteja ausente, registrar a pendência e utilizar somente representação provisória autorizada.

## 4. INSTALAÇÃO NO ANDROID

Implementar a experiência de instalação conforme os recursos disponibilizados pelo navegador.

Prever:

- Identificação de possibilidade de instalação.
- Botão de instalação.
- Orientações alternativas.
- Confirmação quando efetivamente detectável.
- Opção de instalar posteriormente.

Não utilizar solicitações repetitivas.

Não declarar instalação concluída sem confirmação técnica.

## 5. INSTALAÇÃO NO IPHONE

Implementar orientações específicas para instalação no iOS.

Utilizar linguagem simples e instruções compatíveis com o navegador e a versão do sistema.

Preparar orientação para adicionar à tela inicial quando essa modalidade estiver disponível.

Não assumir que todos os navegadores possuem os mesmos mecanismos de instalação.

Validar as capacidades efetivas antes de apresentar ações automáticas.

## 6. ABERTURA EM MODO INSTALADO

Verificar:

- Abertura pelo ícone.
- Rota inicial.
- Identidade visual.
- Áreas seguras do dispositivo.
- Navegação inferior.
- Cabeçalhos.
- Comportamento do teclado.
- Orientação de tela.
- Modo independente, quando suportado.

Evitar sobreposição de botões com áreas do sistema operacional.

Não comprometer a legibilidade em dispositivos pequenos.

## 7. SERVICE WORKER

Implementar uma estratégia de cache adequada à aplicação.

Diferenciar:

- Arquivos essenciais da aplicação.
- Recursos estáticos.
- Fontes.
- Imagens.
- Conteúdos editoriais.
- Arquivos de mídia.
- Informações privadas.
- Informações financeiras.

Não aplicar indiscriminadamente a mesma estratégia de cache a todos os recursos.

Não armazenar credenciais ou respostas sensíveis em caches compartilhados.

Preparar versionamento e atualização segura dos caches.

## 8. ABERTURA SEM INTERNET

Garantir, dentro das capacidades do navegador, que a aplicação possa ser aberta sem conexão após carregamento e preparação adequados.

Testar:

- Abertura com internet.
- Preparação dos recursos offline.
- Encerramento.
- Desconexão.
- Reabertura.
- Navegação pelos recursos locais disponíveis.

Não confundir aplicação já aberta com capacidade de reabertura offline.

Não prometer primeiro acesso completo sem conexão.

Documentar as condições necessárias.

## 9. ARMAZENAMENTO LOCAL

Consolidar a infraestrutura de IndexedDB ou solução equivalente aprovada.

Centralizar:

- Preferências.
- Metadados locais.
- Conteúdos autorizados.
- Registros demonstrativos.
- Progresso.
- Favoritos.
- Diário.
- Planner.
- Hábitos.
- Metas.
- Registros emocionais.
- Downloads.
- Operações pendentes.

Isolar dados por usuário.

Preparar versionamento e migração local.

Tratar erros de armazenamento.

Não armazenar dados financeiros sensíveis.

## 10. DIÁRIO E PLANNER OFFLINE

Garantir funcionamento local das operações demonstrativas autorizadas:

- Criar anotação.
- Salvar.
- Editar.
- Consultar.
- Excluir.
- Criar tarefa.
- Concluir tarefa.
- Reprogramar.
- Atualizar meta.
- Registrar hábito.
- Registrar gratidão.
- Registrar humor.

Validar persistência após fechar e reabrir a aplicação.

Não depender de chamadas externas para operações que devam funcionar localmente.

Não apresentar salvamento local como sincronização com servidor.

## 11. DOWNLOAD DE ÁUDIOS

Implementar downloads efetivos de arquivos demonstrativos autorizados.

Permitir:

- Iniciar download.
- Consultar progresso.
- Cancelar.
- Repetir.
- Validar conclusão.
- Reproduzir sem internet.
- Remover.

Verificar a existência do arquivo antes de indicar disponibilidade offline.

Não criar somente registros fictícios de download.

Utilizar mídias locais ou autorizadas.

## 12. DOWNLOAD DE VÍDEOS E DOCUMENTOS

Preparar download e consulta offline de:

- Vídeos gravados autorizados.
- PDFs.
- E-books.
- Materiais complementares.
- Reflexões.
- Guias.

Implementar os formatos efetivamente suportados pelo ambiente.

Considerar tamanho dos arquivos, limites de armazenamento e compatibilidade.

Não prometer reprodução de formatos não suportados.

Não implementar infraestrutura de streaming.

## 13. DOWNLOAD AUTOMÁTICO

Avaliar as capacidades reais dos navegadores para download automático de conteúdos.

Preparar:

- Ativação voluntária.
- Preferências.
- Limites.
- Download do áudio diário quando a aplicação estiver em utilização e houver condições adequadas.
- Tratamento de falhas.
- Controle de espaço.

Não garantir downloads em segundo plano quando a aplicação estiver fechada.

Não presumir suporte uniforme no Android e iOS.

Se determinada modalidade não estiver disponível, documentar a limitação e oferecer alternativa funcional de download manual ou durante utilização da aplicação.

## 14. DOWNLOAD POR WI-FI

Avaliar a disponibilidade de informações sobre o tipo de conexão.

Implementar a preferência somente quando houver mecanismo confiável ou confirmação explícita do usuário.

Não apresentar detecção de Wi-Fi como funcional quando a API correspondente não estiver disponível.

Evitar consumo excessivo de dados móveis sem autorização.

## 15. GERENCIAMENTO DE ARMAZENAMENTO

Expandir Meus Downloads.

Permitir:

- Consultar arquivos armazenados.
- Consultar espaço utilizado quando mensurável.
- Identificar arquivos maiores.
- Remover downloads individuais.
- Limpar mídias autorizadas.
- Consultar falhas.
- Tentar novamente.

Tratar armazenamento insuficiente.

Considerar que navegadores e sistemas operacionais podem remover dados locais.

Verificar disponibilidade dos arquivos no momento da utilização.

Não excluir registros pessoais ao limpar mídias.

## 16. CONTROLE DE ACESSO OFFLINE

Preparar o funcionamento demonstrativo de acesso offline condicionado à última situação autorizada conhecida.

Diferenciar:

- Sessão local.
- Autorização previamente obtida.
- Plano.
- Conteúdo baixado.
- Validade offline.
- Necessidade de reconexão.

Não estabelecer prazo definitivo de validade offline sem aprovação.

Não declarar que a aplicação consegue impedir toda utilização indevida de arquivos armazenados localmente.

A autorização efetiva, política de validade e proteção de conteúdos serão consolidadas na segunda fase.

## 17. SESSÃO OFFLINE

Diferenciar:

- Usuário previamente conectado.
- Usuário sem sessão.
- Primeiro login.
- Sessão expirada.
- Troca de conta.
- Encerramento de sessão.

Não permitir cadastro, recuperação real de senha ou autenticação inicial dependente do servidor sem conexão.

Preservar o isolamento dos registros entre contas.

Não armazenar senhas reais.

## 18. FILA DE SINCRONIZAÇÃO FUTURA

Preparar contratos e estrutura local para:

- Criação.
- Edição.
- Exclusão.
- Identificadores.
- Versões.
- Data de alteração.
- Operações pendentes.
- Tentativas.
- Conflitos.
- Falhas.

Não conectar servidor real.

Não marcar operações como sincronizadas sem confirmação correspondente.

Preservar os registros ainda não sincronizados.

## 19. CONFLITOS DE SINCRONIZAÇÃO

Preparar requisitos e testes demonstrativos para:

- Alteração do mesmo registro em dispositivos diferentes.
- Exclusão concorrente.
- Duplicidade.
- Operação atrasada.
- Falha parcial.
- Versão desatualizada.

Não adotar sobrescrita silenciosa como solução universal.

Documentar estratégias propostas para preservar informações pessoais.

A implementação real de resolução de conflitos ocorrerá na segunda fase.

## 20. ESTADOS DE CONECTIVIDADE

Implementar mensagens simples:

- Você está sem internet.
- Este conteúdo está disponível sem internet.
- Baixe este conteúdo para utilizar depois.
- Suas anotações foram salvas neste dispositivo.
- Não foi possível concluir o download.
- Conecte-se à internet para continuar esta operação.

Não depender exclusivamente do indicador de conexão do navegador para concluir que determinado serviço está acessível.

Tratar falhas efetivas das operações.

Não apresentar mensagens técnicas desnecessárias.

## 21. OPERAÇÕES QUE EXIGEM INTERNET

Identificar claramente operações como:

- Primeiro acesso autenticado.
- Cadastro real.
- Recuperação real de senha.
- Contratação.
- Pagamento.
- Renovação.
- Consulta financeira atualizada.
- Recebimento de novos conteúdos.
- Sincronização.
- Comunicações externas.

Não confirmar pagamentos offline.

Não apresentar dados administrativos armazenados como informações atuais em tempo real.

## 22. SEGURANÇA DO ARMAZENAMENTO

Preparar medidas para:

- Isolamento entre usuários.
- Proteção de dados privados.
- Encerramento de sessão.
- Troca de conta.
- Limpeza autorizada.
- Tratamento de arquivos privados.
- Retenção.
- Registros ainda não sincronizados.

Não utilizar armazenamento local como substituto de autenticação e autorização reais.

Não incluir dados privados em caches genéricos do Service Worker.

Não excluir dados importantes sem tratamento apropriado.

## 23. ATUALIZAÇÃO DA APLICAÇÃO

Preparar estratégia para atualização da PWA.

Considerar:

- Novas versões.
- Atualização de arquivos.
- Cache anterior.
- Compatibilidade dos dados.
- Migração do armazenamento.
- Comunicação de atualização.
- Preservação de registros.

Não atualizar de maneira que provoque perda de anotações ou interrompa operações críticas desnecessariamente.

Preparar retorno seguro quando uma atualização apresentar falha.

## 24. REPRODUÇÃO DE MÍDIA

Validar:

- Reprodução online.
- Reprodução offline.
- Pausa.
- Retomada.
- Avanço.
- Player minimizado.
- Continuidade durante navegação.
- Controles do dispositivo, quando suportados.
- Tela bloqueada, quando suportada.
- Retorno após interrupção.

Não garantir reprodução em segundo plano em todos os dispositivos.

Documentar resultados efetivamente observados.

## 25. SUPORTE ADM MASTER

Preparar ferramentas de diagnóstico para:

- Instalação.
- Versão da aplicação.
- Service Worker.
- Cache.
- Download.
- Armazenamento.
- Conectividade.
- Sincronização.
- Reprodução.
- Atualização.

Apresentar somente informações técnicas disponíveis.

Não simular acesso remoto ao dispositivo do assinante.

Não expor arquivos pessoais ou conteúdo íntimo.

## 26. TESTES OBRIGATÓRIOS

Validar:

- Manifesto.
- Service Worker.
- Instalação quando suportada.
- Abertura sem internet.
- Reabertura sem internet.
- Navegação offline.
- Download efetivo.
- Reprodução de áudio baixado.
- Consulta de documentos locais.
- Vídeo offline quando suportado.
- Persistência de diário e planner.
- Progresso.
- Favoritos.
- Troca de conta.
- Limpeza de mídia.
- Falha de armazenamento.
- Perda de conectividade.
- Retorno de conectividade.
- Atualização da aplicação.
- Acessibilidade.
- Responsividade.
- Tipagem.
- Build.
- Análise estática.
- Regressão.

Utilizar testes automatizados e testes de navegador quando disponíveis.

Diferenciar emulação de testes em dispositivos físicos.

Não declarar compatibilidade integral com iPhone ou Android sem validação correspondente.

## 27. DOCUMENTAÇÃO E CONTINUIDADE

Atualizar documentação PWA, arquitetura offline, segurança, STATUS_DO_PROJETO.md, CHANGELOG.md e TESTES.md.

Registrar uma matriz contendo:

- Funcionalidade.
- Disponibilidade online.
- Disponibilidade offline.
- Condições necessárias.
- Limitações.
- Teste executado.
- Resultado.
- Dependência da segunda fase.

Aplicar todas as diretrizes permanentes.

Não conectar backend.

Apresentar relatório conciso e registrar checkpoint.

Após cumprimento dos critérios técnicos, avançar automaticamente para o PROMPT 16.

FIM DO PROMPT 15/16.
