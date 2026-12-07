# PROMPT 16/16 | AUDITORIA INTEGRAL, TESTES, CORREÇÕES E HOMOLOGAÇÃO

Texto integral recebido da responsável em 07/12/2026. Registro de execução em [INDICE_EXECUCAO.md](INDICE_EXECUCAO.md). Ao final, aplicar também a [autorização complementar](AUTORIZACAO_COMPLEMENTAR.md) (otimização, relatório de otimização, commit e push finais).

## 1. OBJETIVO

Realizar a auditoria integral da primeira fase do 365 Todo Santo Dia.

Verificar a correspondência entre requisitos, documentação, código, interfaces, funcionalidades, regras de negócio, acessibilidade, arquitetura, privacidade e testes.

Corrigir as falhas identificadas dentro do escopo autorizado.

Não limitar a auditoria à compilação do projeto.

Não considerar a aplicação concluída exclusivamente porque possui aparência visual adequada.

Não iniciar a segunda fase.

## 2. METODOLOGIA DE AUDITORIA

Consultar:

- CLAUDE.md.
- STATUS_DO_PROJETO.md.
- TOKEN_EFFICIENCY.md.
- ROADMAP.md.
- REQUISITOS.md.
- REGRAS_DE_NEGOCIO.md.
- MAPA_DE_TELAS.md.
- MATRIZ_DE_CONTEUDOS.md.
- DESIGN_SYSTEM.md.
- PERMISSOES.md.
- SEGURANCA_E_PRIVACIDADE.md.
- TESTES.md.
- PENDENCIAS.md.
- Prompts e complementos registrados.

Utilizar leitura direcionada e rastreabilidade.

Não reescrever o projeto sem necessidade.

Construir uma matriz de verificação dos requisitos.

Classificar cada item como:

- Implementado e testado.
- Implementado, mas não testado.
- Implementado parcialmente.
- Não implementado.
- Dependente da segunda fase.
- Dependente de decisão.
- Bloqueado por limitação técnica.

Não inventar resultados.

## 3. INVENTÁRIO DE TELAS

Mapear todas as rotas e páginas efetivamente implementadas.

Para cada tela, registrar:

- Ambiente.
- Módulo.
- Rota.
- Finalidade.
- Funcionalidades.
- Origem dos dados.
- Permissões.
- Estado online.
- Estado offline aplicável.
- Testes.
- Resultado.
- Pendências.

Comparar com o mapa de telas aprovado.

Identificar rotas sem implementação, telas duplicadas e funcionalidades inacessíveis.

## 4. AUDITORIA DO APLICATIVO DO ASSINANTE

Verificar integralmente:

- Abertura.
- Boas-vindas.
- Login.
- Cadastro.
- Recuperação de acesso.
- Tutorial.
- Ajuda com o aplicativo.
- Ajustes de visualização.
- Tela Hoje.
- Pausa diária.
- Áudio diário.
- Player.
- Registro emocional.
- Minha Espiritualidade.
- Evangelho do dia.
- Orações.
- Exame de consciência.
- Minha Mente.
- Preciso de uma Pausa.
- Escola da Vida.
- Fortemente.
- Explorar.
- Busca.
- Séries.
- Aulas.
- Travessias.
- Retiros.
- Retiro Quaresmal.
- Biblioteca de Áudios.
- Biblioteca de Vídeos.
- Leituras.
- Reflexões.
- E-books.
- Ferramentas práticas.
- Diário da Vida Real.
- Planner 365.
- Calendário emocional.
- Metas.
- Hábitos.
- Gratidão.
- Lembretes.
- Perfil.
- Minha Jornada 365.
- Progresso.
- Histórico.
- Favoritos.
- Downloads.
- Planos.
- Assinaturas.
- Checkout.
- Pagamentos demonstrativos.
- Renovação.
- Reativação.
- Cancelamento.
- Comprovantes.
- Notificações.
- Privacidade.
- Instalação.

Não considerar funcionalidades completas quando existirem apenas páginas estáticas ou botões sem comportamento.

## 5. AUDITORIA DA NAVEGAÇÃO

Verificar todas as rotas implementadas.

Validar:

- Menus.
- Links.
- Botões.
- Navegação inferior.
- Menus laterais.
- Botão voltar.
- Histórico do navegador.
- Redirecionamentos.
- Rotas inexistentes.
- Acesso direto por URL.
- Atualização da página.
- Preservação do contexto.
- Acesso conforme perfil.

Identificar e corrigir rotas quebradas.

Identificar ações sem destino.

Não ocultar funcionalidades pendentes para produzir uma falsa percepção de conclusão.

## 6. AUDITORIA VISUAL GLOBAL

Revisar os três ambientes.

Identificar e corrigir:

- Sparkles.
- WandSparkles.
- Wand2.
- Varinhas mágicas.
- Símbolos associados à inteligência artificial.
- Robôs decorativos.
- Circuitos decorativos.
- Blur decorativo.
- Glow.
- Pontos luminosos artificiais.
- Círculos desfocados.
- Degradês decorativos.
- Glassmorphism decorativo.
- Sombras luminosas.
- Fundos abstratos artificiais.
- Imagens com estética genérica de inteligência artificial.
- Componentes visualmente inconsistentes.

Revisar especificamente as ocorrências anteriormente identificadas:

- Ícone de Conteúdos espirituais em Minha Espiritualidade.
- Capa do conteúdo Perdoar no seu tempo.
- Capa do conteúdo Ouvir de verdade.

Buscar componentes compartilhados que possam reproduzir os mesmos problemas em outras telas.

Priorizar correções centralizadas.

Preservar a identidade verde profundo, dourado fosco, superfícies sólidas e tipografia aprovada.

## 7. AUDITORIA DE UX WRITING

Revisar todos os textos visíveis aos usuários.

Identificar e corrigir:

- Travessões utilizados como pontuação ou separação de títulos.
- Linguagem artificial.
- Frases genéricas repetitivas.
- Clichês.
- Expressões excessivamente motivacionais.
- Termos técnicos desnecessários.
- Traduções inadequadas.
- Erros ortográficos.
- Nomenclaturas inconsistentes.
- Mensagens de erro incompreensíveis.
- Comunicação infantilizada.
- Emojis decorativos não autorizados.

Preservar a exceção prevista para o registro emocional.

Diferenciar corretamente:

- Ajuda com o aplicativo.
- Preciso de uma pausa.

Não modificar textos religiosos ou materiais oficialmente fornecidos sem autorização.

## 8. AUDITORIA DE LAYOUT

Identificar:

- Palavras quebradas incorretamente.
- Hifenização inadequada.
- Textos cortados.
- Sobreposição.
- Cards excessivamente estreitos.
- Botões pequenos.
- Ícones desproporcionais.
- Espaçamentos inconsistentes.
- Elementos desalinhados.
- Problemas de contraste.
- Rolagem horizontal desnecessária.
- Conteúdos ocultos pela navegação inferior.
- Conteúdos ocultos pelo player minimizado.
- Problemas relacionados às áreas seguras do dispositivo.

Validar layouts em diferentes dimensões.

Corrigir causas estruturais, evitando ajustes isolados repetitivos.

## 9. AUDITORIA DE ACESSIBILIDADE

Utilizar WCAG 2.2 nível AA como referência.

Executar verificações automatizadas e manuais disponíveis.

Validar:

- Contraste.
- Textos ampliados.
- Zoom.
- Reorganização de conteúdo.
- Navegação por teclado.
- Foco visível.
- Rótulos acessíveis.
- HTML semântico.
- Modais.
- Formulários.
- Mensagens de erro.
- Áreas de toque.
- Alternativas a gestos.
- Redução de movimento.
- Identificação de ícones.
- Controles de reprodução.

Utilizar as ferramentas já disponíveis no projeto, incluindo axe-core e Playwright quando aplicáveis.

Não considerar um teste automatizado isolado como comprovação integral de conformidade.

## 10. USABILIDADE PARA O PÚBLICO IDOSO

Avaliar os fluxos prioritários:

- Abrir o aplicativo.
- Ouvir o áudio diário.
- Pausar.
- Retomar.
- Encontrar uma oração.
- Encontrar um conteúdo.
- Escrever no diário.
- Salvar uma anotação.
- Adicionar tarefa.
- Consultar assinatura.
- Escolher plano.
- Pagar demonstrativamente.
- Copiar código PIX demonstrativo.
- Baixar conteúdo.
- Aumentar tamanho dos textos.
- Solicitar suporte.
- Voltar ao início.

Identificar quantidade excessiva de etapas ou ações pouco claras.

Não declarar que testes com pessoas idosas foram realizados sem participação efetiva desse público.

Preparar roteiro de homologação humana para aplicação posterior.

## 11. AUDITORIA DO PAINEL ADMINISTRATIVO

Verificar:

- Dashboard.
- Indicadores.
- Gráficos.
- CRM.
- Busca.
- Filtros.
- Fichas individuais.
- Planos.
- Assinaturas.
- Benefícios.
- Acessos.
- Vencimentos.
- Renovações.
- Cancelamentos.
- Segmentos.
- Relacionamento.
- Suporte.
- Relatórios.
- Exportações.

Validar a correspondência entre números, gráficos e registros.

Todo indicador referente a um conjunto de dados deverá permitir detalhamento correspondente.

Validar navegação até a ficha individual.

## 12. AUDITORIA DA ALIMENTAÇÃO EDITORIAL

Revisar MATRIZ_DE_CONTEUDOS.md.

Verificar se todas as áreas do aplicativo que dependem de conteúdo editorial possuem gerenciamento correspondente.

Validar:

- Áudios diários.
- Mensagens.
- Evangelho.
- Orações.
- Reflexões.
- Categorias.
- Minha Mente.
- Preciso de uma Pausa.
- Escola da Vida.
- Aulas.
- Séries.
- Jornadas.
- Retiros.
- E-books.
- Materiais.
- Perguntas do diário.
- Modelos do planner.
- Tutorial.
- Ajuda.
- Textos institucionais.

Testar o fluxo de cadastro, edição, publicação, exibição, despublicação e arquivamento.

Identificar conteúdos indevidamente fixados no código-fonte.

Corrigir quando estiver dentro do escopo autorizado.

## 13. TESTE DE CORRESPONDÊNCIA ADMINISTRATIVA

Executar cenários de ponta a ponta utilizando a infraestrutura simulada compartilhada.

Exemplos:

1. Cadastrar um áudio e verificar sua apresentação no aplicativo.
2. Publicar uma aula e verificar sua presença na série.
3. Cadastrar um e-book e verificar a biblioteca.
4. Programar uma pergunta e verificar sua disponibilização.
5. Alterar um plano e verificar o catálogo correspondente.
6. Contratar uma assinatura demonstrativa e verificar a ficha administrativa.
7. Abrir um chamado e verificar a central de suporte.
8. Alterar uma permissão e verificar a experiência do administrador.
9. Despublicar um conteúdo e verificar a restrição correspondente.

Não utilizar bases independentes que produzam resultados divergentes.

Registrar evidências e limitações.

## 14. AUDITORIA DA DISTRIBUIÇÃO

Testar:

- Identificador único.
- Histórico individual.
- Distribuição estável durante o dia.
- Ausência de repetição involuntária.
- Reutilização de conteúdos atemporais.
- Sazonalidade.
- Datas específicas.
- Elegibilidade.
- Renovação.
- Reativação.
- Esgotamento de acervo.
- Prevenção de duplicidade.
- Simulação sem efeitos colaterais.

Criar cenários com assinantes que possuam históricos diferentes.

Não considerar reprodução voluntária como erro de distribuição.

## 15. AUDITORIA DAS AUTOMAÇÕES

Validar:

- Gatilhos.
- Condições.
- Segmentos.
- Agendamentos.
- Modelos.
- Variáveis.
- Preferências.
- Cancelamentos.
- Prevenção de duplicidade.
- Histórico.
- Falhas.
- Pausa.
- Reativação.

Testar se uma assinatura renovada deixa de receber comunicações demonstrativas incompatíveis de cobrança ou renovação.

Não enviar mensagens reais.

## 16. AUDITORIA FINANCEIRA

Verificar:

- Valores contratados.
- Vendas.
- Cobranças.
- Pagamentos.
- Parcelamentos.
- Recorrência.
- Confirmações.
- Liquidações.
- Tarifas.
- Reembolsos.
- Estornos.
- Cancelamentos.
- Renovações.
- Reativações.
- Conciliação.
- Relatórios.

Validar precisão monetária.

Identificar duplicidades.

Verificar consistência entre checkout, assinatura, CRM e financeiro.

Não utilizar preços ilustrativos como preços oficiais.

## 17. AUDITORIA DO SPLIT

Validar a regra contratual:

R$ 45,00 por mês contratado para a FloxHub.

Testar:

- Mensal: R$ 45,00.
- Trimestral: R$ 135,00.
- Anual: R$ 540,00.
- Outras durações configuradas.
- Parcelamento.
- Recorrência.
- Descontos.
- Tarifas.
- Arredondamento.
- Valores insuficientes.
- Reembolsos.
- Estornos.
- Versionamento.
- Conciliação.

Verificar que alterações da regra não modificam transações históricas.

Não converter o split em percentual fixo.

Não definir responsabilidades financeiras ainda não aprovadas.

## 18. AUDITORIA DE BENEFICIÁRIOS E CARTEIRAS

Verificar:

- Cadastro de beneficiários.
- Identificação das empresas.
- Separação das carteiras.
- Extratos.
- Recebimentos futuros.
- Saldo disponível.
- Saques demonstrativos.
- Permissões financeiras.
- Transparência das vendas.
- Privacidade dos dados bancários.
- Prevenção de saques entre beneficiários.

Não realizar movimentações reais.

## 19. AUDITORIA DO ADM MASTER

Verificar:

- Autoridade administrativa.
- Acesso aos módulos.
- Gestão de administradores.
- Funções personalizadas.
- Matriz de permissões.
- Restrições não delegáveis.
- Configurações.
- Integrações futuras.
- Central de suporte.
- Monitoramento.
- Auditoria.

Validar que administradores subordinados não conseguem elevar suas permissões.

Testar acesso direto às rotas restritas, além da visibilidade dos menus.

Registrar que a segurança efetiva dependerá do backend.

## 20. AUDITORIA DA VISÃO GLOBAL

Testar:

- Visualizar como assinante.
- Visualizar como administrador.
- Seleção de usuário.
- Correspondência de plano.
- Correspondência de permissões.
- Conteúdos disponíveis.
- Diagnóstico.
- Retorno ao ADM Master.
- Identificação da sessão de suporte.

Garantir que a visualização reutiliza as interfaces reais.

Verificar ausência de efeitos colaterais, como progresso artificial, alterações de favoritos, pagamentos ou registros pessoais realizados em nome do usuário.

## 21. AUDITORIA DE PRIVACIDADE

Verificar que registros privados não aparecem em:

- CRM.
- Dashboards.
- Relatórios.
- Exportações.
- Logs.
- Segmentos.
- Automações.
- Diagnósticos.
- Visualização de suporte.

Proteger:

- Diário.
- Reflexões pessoais.
- Registros emocionais.
- Planner.
- Metas.
- Tarefas.
- Gratidão.
- Credenciais.
- Dados financeiros sensíveis.

Testar isolamento demonstrativo entre contas.

Não declarar conformidade jurídica ou segurança integral antes da segunda fase.

## 22. AUDITORIA DE LOGS

Validar:

- Geração de eventos.
- Categorias.
- Data e horário.
- Responsável.
- Resultado.
- Filtros.
- Busca.
- Detalhamento.
- Exportação.
- Sessões de suporte.
- Alterações de permissões.
- Operações financeiras demonstrativas.
- Exclusividade do ADM Master.

Verificar ausência de senhas, tokens, dados completos de cartão e conteúdo íntimo.

Não declarar imutabilidade real de logs armazenados localmente.

## 23. AUDITORIA PWA E OFFLINE

Executar os testes disponíveis de:

- Manifesto.
- Service Worker.
- Instalação.
- Abertura offline.
- Reabertura offline.
- Navegação.
- Áudios baixados.
- Vídeos autorizados, quando suportados.
- PDFs.
- E-books.
- Diário.
- Planner.
- Favoritos.
- Progresso.
- Troca de conta.
- Persistência.
- Armazenamento insuficiente.
- Arquivo removido.
- Atualização.
- Retorno de conexão.

Diferenciar:

- Testes automatizados.
- Testes em navegador.
- Emulação.
- Dispositivos físicos.
- Testes pendentes.

Não inventar compatibilidade.

## 24. AUDITORIA DE DESEMPENHO

Identificar:

- Dependências redundantes.
- Arquivos excessivamente grandes.
- Mídias duplicadas.
- Imagens não otimizadas.
- Carregamento desnecessário.
- Renderizações excessivas.
- Componentes duplicados.
- Consultas repetitivas.
- Cálculos redundantes.
- Problemas de armazenamento.
- Vazamentos de recursos.

Executar medições quando houver ferramentas disponíveis.

Não inventar pontuações, velocidades ou percentuais de melhoria.

Priorizar correções com benefício verificável.

## 25. AUDITORIA TÉCNICA DO CÓDIGO

Revisar:

- Arquitetura modular.
- Tipagem TypeScript.
- Contratos de dados.
- Componentes reutilizáveis.
- Serviços.
- Adaptadores.
- Regras de negócio.
- Armazenamento.
- Rotas.
- Tratamento de erros.
- Dependências.
- Configurações.

Identificar código duplicado, funções sem utilização e implementações contraditórias.

Não remover funcionalidades aprovadas durante otimizações.

Não realizar refatorações amplas sem necessidade.

## 26. SEGURANÇA DO REPOSITÓRIO

Verificar a ausência de:

- Chaves privadas.
- Tokens.
- Senhas.
- Credenciais Supabase.
- Credenciais Asaas.
- Credenciais Mercado Pago.
- Credenciais WhatsApp.
- Credenciais de e-mail.
- Dados pessoais reais.
- Dados bancários reais.
- Cartões reais.

Verificar arquivos ignorados pelo Git.

Não imprimir segredos eventualmente encontrados em relatórios.

Não alterar serviços externos.

Se houver exposição efetiva, registrar a necessidade de revogação e correção sem reproduzir o segredo.

## 27. REMOÇÃO DE ELEMENTOS DE DESENVOLVIMENTO

Verificar a experiência destinada ao assinante.

Remover ou isolar adequadamente do ambiente de produção:

- Botão Desenvolvimento.
- Seletores de perfil de teste.
- Ferramentas internas.
- Catálogo interno de componentes.
- Controles de simulação.
- Mensagens técnicas.
- Indicadores internos.

Preservar os recursos necessários à homologação em ambiente separado e explicitamente demonstrativo.

Não utilizar simples ocultação visual como proteção de recursos privilegiados.

Não apresentar uma versão demonstrativa como sistema pronto para operação financeira real.

## 28. TESTES AUTOMATIZADOS

Utilizar os scripts e ferramentas existentes.

Executar, conforme configuração atual:

- Verificação de tipagem.
- Análise estática.
- Testes unitários.
- Testes de integração local.
- Testes de navegação.
- Testes de acessibilidade.
- Testes visuais.
- Testes de regressão.
- Build de produção.

Utilizar Vitest, Playwright, axe-core e demais ferramentas existentes quando apropriado.

Não instalar ferramentas redundantes.

Não alterar testes apenas para produzir aprovação artificial.

## 29. CICLO DE CORREÇÃO

Para cada problema identificado:

1. Registrar a ocorrência.
2. Classificar gravidade.
3. Identificar a causa.
4. Corrigir de forma direcionada.
5. Executar o teste correspondente.
6. Verificar regressões.
7. Registrar evidência.

Classificar gravidade:

- Crítica.
- Alta.
- Média.
- Baixa.

Priorizar problemas de:

- Segurança.
- Privacidade.
- Perda de dados.
- Cálculos financeiros.
- Bloqueios de navegação.
- Acessibilidade.
- Inconsistências funcionais.

Não encerrar a auditoria com falhas críticas conhecidas que possam ser corrigidas dentro do escopo autorizado.

## 30. CRITÉRIOS DE HOMOLOGAÇÃO TÉCNICA

Considerar a primeira fase tecnicamente preparada para homologação humana somente quando:

- As funcionalidades previstas estiverem rastreadas.
- Os módulos principais estiverem navegáveis.
- Os fluxos demonstrativos estiverem consistentes.
- Os indicadores corresponderem aos registros.
- A administração alimentar as áreas correspondentes.
- Os cálculos financeiros estiverem testados.
- As permissões simuladas estiverem consistentes.
- Os registros privados estiverem protegidos no escopo demonstrativo.
- A visualização global estiver disponível.
- A PWA estiver configurada.
- Os testes offline aplicáveis estiverem realizados.
- As falhas impeditivas estiverem corrigidas ou explicitamente identificadas como bloqueadores.
- A documentação estiver atualizada.

Não declarar homologação humana sem aprovação da responsável pelo projeto.

## 31. RELATÓRIO FINAL DA PRIMEIRA FASE

Criar:

docs/RELATORIO_FINAL_FASE_1.md

Incluir:

- Resumo executivo.
- Escopo originalmente autorizado.
- Status dos 16 prompts.
- Quantidade de telas implementadas por ambiente.
- Quantidade de rotas.
- Módulos implementados.
- Funcionalidades concluídas.
- Funcionalidades parciais.
- Funcionalidades pendentes.
- Testes executados.
- Resultados.
- Evidências disponíveis.
- Falhas identificadas.
- Correções realizadas.
- Limitações.
- Riscos.
- Dependências da segunda fase.
- Decisões que exigem aprovação.

Utilizar dados efetivamente verificados.

Não inventar métricas de qualidade.

## 32. MATRIZ DE HOMOLOGAÇÃO

Criar ou atualizar:

docs/HOMOLOGACAO_FASE_1.md

Registrar para cada requisito:

- Identificador.
- Prompt de origem.
- Funcionalidade.
- Ambiente.
- Tela ou rota.
- Critério de aceitação.
- Resultado.
- Evidência.
- Pendência.
- Classificação.

Evitar duplicação desnecessária de documentação.

Utilizar referências para os documentos existentes.

## 33. ROTEIRO DE HOMOLOGAÇÃO HUMANA

Preparar um roteiro objetivo para Luciana Delavec validar:

- Aplicativo do assinante.
- Administração 365.
- ADM Master FloxHub.
- Gestão editorial.
- Financeiro.
- Split.
- Suporte.
- Permissões.
- PWA.
- Offline.
- Acessibilidade.

Incluir endereços locais, comandos de execução e perfis exclusivamente demonstrativos.

Não incluir credenciais reais.

Preparar também um roteiro simplificado de avaliação com pessoas idosas, sem declarar que a avaliação já foi realizada.

## 34. PREPARAÇÃO DA SEGUNDA FASE

Criar ou atualizar um backlog técnico de integrações futuras contendo:

- Supabase.
- Banco de dados.
- Migrações.
- Autenticação.
- RLS.
- Permissões efetivas.
- Armazenamento de mídias.
- Proteção de conteúdos.
- Distribuição real.
- Sincronização.
- Asaas ou gateway aprovado.
- Webhooks.
- Split.
- Conciliação.
- Saques.
- WhatsApp.
- E-mail.
- Notificações push.
- Automações.
- Monitoramento.
- Logs protegidos.
- Backup.
- Recuperação.
- Segurança.
- Infraestrutura.
- Testes integrados.
- Publicação.

Não executar essas integrações.

Registrar dependências e prioridades.

## 35. REVISÃO DA DOCUMENTAÇÃO

Atualizar todos os documentos diretamente afetados.

Garantir consistência entre:

- Arquitetura.
- Requisitos.
- Regras de negócio.
- Mapa de telas.
- Permissões.
- Design System.
- Matriz de conteúdos.
- Testes.
- Segurança.
- Integrações futuras.
- Roadmap.
- Status.
- Changelog.

Preservar CLAUDE.md conciso.

Não duplicar documentação.

## 36. VERSIONAMENTO E ENTREGA

Verificar o Git.

Preservar alterações existentes.

Registrar checkpoint final local seguro.

Não executar git push sem autorização específica.

Não publicar em produção.

Não realizar alterações destrutivas.

Informar:

- Branch atual.
- Estado do repositório.
- Arquivos relevantes modificados.
- Checkpoint final.
- Comandos de execução.
- Rotas disponíveis.
- Pendências.

## 37. ECONOMIA DE TOKENS DURANTE A AUDITORIA

Aplicar rigorosamente TOKEN_EFFICIENCY.md.

Priorizar buscas direcionadas, testes relevantes, reaproveitamento de evidências e correções centralizadas.

Não reconstruir componentes aprovados sem necessidade.

Não repetir integralmente relatórios anteriores.

Não reduzir a abrangência da auditoria para economizar tokens.

Registrar checkpoints durante as verificações.

Utilizar mecanismos oficiais de retomada automática quando disponíveis e autorizados.

## 38. ENCERRAMENTO DEFINITIVO DA EXECUÇÃO

Após concluir a auditoria:

- Consolidar os resultados.
- Apresentar o relatório final.
- Informar falhas ainda existentes.
- Identificar bloqueadores.
- Informar testes não realizados.
- Identificar decisões pendentes.
- Informar os requisitos da segunda fase.
- Preparar a homologação humana.

Encerrar a execução após essas atividades.

Cancelar tarefas recorrentes de acompanhamento criadas exclusivamente para executar os prompts 10 a 16, caso existam e estejam sob controle desta sessão.

Não continuar consumindo recursos desnecessariamente.

Não iniciar o backend.

Não conectar serviços externos.

Não declarar o aplicativo pronto para operação comercial real.

FIM DO PROMPT 16/16.
