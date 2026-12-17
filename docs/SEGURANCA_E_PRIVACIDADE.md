# Segurança e privacidade

Regras de negócio de privacidade (diário, logs, transparência) estão em [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) RN-05, RN-09 e RN-12. Este documento cobre controles técnicos.

## 1. Fase 1 (frontend demonstrativo)

| Controle | Regra |
|---|---|
| Segredos | Nenhuma chave, token ou credencial no código ou no repositório |
| Dados pessoais | Somente fictícios. Proibido usar dados reais de pessoas |
| Identificação | Ambiente de homologação exibe sinalização discreta de "dados de demonstração" para a equipe; nunca texto técnico para o assinante final |
| Autenticação e permissões | Simuladas e documentadas como simulação. Não apresentar como segurança real |
| Pagamento | Não aceitar número real de cartão. PROMPT 08: sem campo de número ou código de segurança; só cartões de demonstração (final 0001, 0002, 0003). PIX com imagem ilustrativa e código que nenhum banco aceita. Pagamentos ficam com o titular (outra conta não lê) e a área do assinante não mostra split, repasses, tarifas internas ou carteiras |
| Conta e direitos do titular (PROMPT 08) | Alterar senha exige a senha atual. Cópia dos dados em JSON gerada no aparelho, sem senha, sem dados de cartão, sem versão de regra financeira e sem diário (que tem exportação própria). Pedido de exclusão da conta registrado no aparelho, separado do cancelamento, sem excluir nada e sem dizer que foi enviado (PD-127) |
| Armazenamento local | Ver [ARQUITETURA.md](ARQUITETURA.md) seção 5 |
| Diário, humor e planner (PROMPT 07) | Guardados só no IndexedDB do aparelho, uma coleção por tipo, chave iniciada pelo assinante: outra conta no mesmo aparelho não vê os registros (DT-056). A fila de sincronização guarda apenas coleção, id e versão, nunca o texto. Rascunhos ficam fora da fila. Nada pessoal vai para `localStorage` ou `sessionStorage`, exceto as marcações de checklist (`localStorage`, desde o PROMPT 06) e o id do lembrete já mostrado (`sessionStorage`, sem o texto) |
| Logs e diagnóstico | Ocorrências técnicas só com tipo, código, ids, plano e conexão; `estadoTecnicoLocal` só com números (DT-062). Nenhum texto pessoal, humor ou título |
| Sessão de suporte | `TextoPrivado` e o seletor de humor mascaram todo conteúdo íntimo quando a sessão de suporte estiver ativa (preparado; ativação no PROMPT 14) |
| Limite honesto | O armazenamento local não equivale a autenticação e autorização de servidor. Quem tem o aparelho desbloqueado e a conta aberta vê os registros. A tela "Como seus registros são guardados" diz isso em linguagem simples |

## 1.1 Sessão de suporte do ADM Master

Regras em [PERMISSOES.md](PERMISSOES.md) seção 6 e RN-19.8 a RN-19.10. Implementada no PROMPT 14 como demonstração (DT-103):

- Só a conta ADM Master que abriu a sessão consegue usá-la, enquanto ela estiver aberta (até 4 horas). O quadro com `?suporte=<id>` não vale fora disso e mostra "Sessão de suporte indisponível".
- A identidade de leitura da conta atendida é montada sem senha e sem guardar sessão; sair e recarregar não trocam a conta do ADM Master.
- Na origem dos dados: diário, rascunhos, planner, registros emocionais, gratidão, metas, tarefas, anotações e práticas chegam vazios; uso, progresso, favoritos e downloads não são gravados; o armazenamento local recusa qualquer gravação, salvo os registros da própria sessão na auditoria; serviços administrativos recusam ações diferentes de visualizar.
- Início e encerramento ficam na Central de Logs com correlação, responsável, conta vista, motivo e chamado.

Limitações da segurança simulada: tudo isso roda no navegador do ADM Master e pode ser contornado por quem altera o código local. Não é autorização efetiva. Na Fase 2: sessão com escopo e prazo definidos no servidor, somente leitura imposta pelo banco (RLS), dados íntimos e financeiros protegidos nunca retornados à sessão, registro imutável de início, fim e ações.

## 1.2 Governança e auditoria na Fase 1

- Administradores, funções e permissões individuais são editados só pelo ADM Master e valem na próxima leitura da sessão. A regra de resolução (RN-19.3) é a mesma no menu, nas rotas, nos botões, nos serviços e no simulador.
- A Central de Logs junta eventos de entrada, saída, sessão, acesso negado, navegação nos painéis, sessão de suporte, erros e todas as operações administrativas. Entrada recusada não guarda o e-mail; erros guardam só o tipo; detalhes com cara de senha, token ou cartão são recusados antes de gravar.
- Os registros ficam no IndexedDB deste aparelho, sem edição nem exclusão pela interface. A política de retenção foi aprovada em 17/12/2026, mas a exclusão automática dos vencidos ainda não roda (PD-167).
- Configurações de segurança (C10S) descrevem o que é simulado hoje e o que a Fase 2 exige; nenhuma delas é declarada como segurança efetiva.

## 1.3 Aplicativo instalável e armazenamento local (PROMPT 15)

- O service worker guarda só arquivos da aplicação da versão atual. Mídias, registros pessoais e dados financeiros nunca entram no cache dele (DT-107, DT-109).
- Registros pessoais e downloads ficam no IndexedDB, isolados por titular. Limpar downloads não apaga registros pessoais; sair da conta não apaga registros ainda não sincronizados (PD-174).
- O diagnóstico enviado no pedido de ajuda leva só números e situações (instalação, uso sem internet, versão, quantidade e tamanho dos downloads, espaço usado, pendências), nunca nomes de arquivos ou conteúdo.
- Armazenamento local não substitui autenticação nem autorização reais, e não impede o uso indevido de arquivos guardados (PD-171).

## 2. Fase 2 (produção)

| Área | Controle planejado |
|---|---|
| Autenticação | Supabase Auth, senha forte, recuperação segura, segundo fator obrigatório para ADM Master e recomendado para administradores 365 |
| Sessões | Expiração, revogação, lista de dispositivos, encerrar sessões remotamente |
| Autorização | RLS em todas as tabelas, funções no servidor para operações sensíveis, menor privilégio |
| Isolamento | Dados privados do titular sem política de leitura administrativa |
| Financeiro | Confirmação somente por webhook verificado, idempotência, credenciais do gateway apenas no servidor (cofre de segredos) |
| Validação | Validação no servidor de todas as entradas, além da validação na interface |
| Auditoria | Logs somente inserção, sem dados proibidos |
| Mídias | URLs assinadas e temporárias para arquivos de planos restritos |
| Registros pessoais | Sincronização com versão por registro, operações pendentes e exclusões pendentes; em conflito entre aparelhos, preservar as duas versões e pedir escolha à pessoa (nunca sobrescrever em silêncio). Criptografia do diário (PD-062). Exclusão local de registro ainda não sincronizado tratada antes de limpar o aparelho (PD-113, PD-114) |
| Backup e recuperação | Política, frequência e testes de restauração a definir (PD-041) |
| Cabeçalhos | CSP, HSTS, proteção contra clickjacking |
| Dependências | Atualização e verificação periódica de vulnerabilidades |

## 2.1 Separação dos ambientes na Fase 2

O Vite lê `.env` na raiz e só expõe ao navegador variáveis com prefixo `VITE_`. O Next.js lê `servidor/.env.local`. Por isso existem dois arquivos, com escopos distintos e sem repetição de credenciais:

| Arquivo | Conteúdo | Exposição |
|---|---|---|
| `.env` (raiz) | `VITE_PROVEDOR_DADOS`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SERVIDOR_URL` | Pública, por desenho |
| `servidor/.env.local` | `SUPABASE_SERVICE_ROLE_KEY`, Asaas, Resend, agendadores, Meta e criptografia | Somente servidor |

A URL do projeto aparece nos dois, como `VITE_SUPABASE_URL` e `SUPABASE_URL`, porque são processos diferentes. A versão do navegador é pública; a do servidor acompanha a chave privilegiada.

`npm run verificar:ambiente` falha se aparecer uma variável `VITE_` no servidor ou uma variável privada no `.env` da raiz. Os dois arquivos são ignorados pelo git; os modelos são `.env.example` e `servidor/.env.example`.

## 2.2 Cofre de credenciais das integrações (16/12/2026)

- As credenciais das integrações ficam em `integracoes_credenciais`, cifradas com AES-256-GCM pelo servidor Next antes de gravar. O banco nunca recebe texto puro.
- A chave mestra fica só em `CRIPTO_CHAVE_ATIVA` (com `CRIPTO_CHAVE_ID` identificando a versão), fora do banco e do repositório. Um dump do banco, sozinho, não revela os segredos. A chave precisa de cópia de segurança separada: sem ela, os valores são irrecuperáveis.
- A tabela tem RLS sem policy: nenhum acesso de `anon` ou `authenticated`, só do `service_role` no servidor.
- A interface é só de escrita. Depois de salvo, o valor nunca volta: a tela mostra origem, dica dos últimos 4 caracteres (só em segredo longo), data e responsável.
- Só o ADM Master, com segundo fator quando ativo, altera ou testa. Cada operação fica na auditoria com serviço, campo, motivo e resultado, nunca o valor.
- O teste de conexão consulta apenas um endereço de leitura do provedor e descarta o corpo da resposta.
- Pendências: rotação de chave com recifragem, cofre externo dedicado e auditoria de acesso ao segredo (PD-181).

## 3. LGPD

| Tema | Diretriz |
|---|---|
| Bases legais | Definir com assessoria jurídica (PD-042). Dados de saúde emocional e convicção religiosa podem ser dados sensíveis (art. 5º, II, LGPD) |
| Minimização | Coletar apenas o necessário. Engajamento visível no CRM limitado a indicadores permitidos |
| Direitos do titular | Acesso, correção, exportação e exclusão pelo app (A77) e gestão em C28 |
| Consentimento | Por canal de comunicação, revogável |
| Retenção | Política aprovada em 17/12/2026 por categoria (PD-167), exibida em C28 e em `src/config/retencao.ts`: conta, diário, pagamentos, suporte, auditoria, sessões, exportações e segredos. A eliminação automática e a política de backup seguem pendentes (PD-040, PD-041) |
| Encarregado (DPO) | A definir (PD-043) |
| Documentos | Termos de uso e política de privacidade versionados, aceite registrado |
