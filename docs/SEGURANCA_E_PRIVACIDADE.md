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

Regras em [PERMISSOES.md](PERMISSOES.md) seção 6. Na Fase 1, simulada (PROMPT 14). Na Fase 2: sessão com escopo e prazo definidos no servidor, somente leitura imposta pelo banco (RLS), dados íntimos e financeiros protegidos nunca retornados à sessão, registro imutável de início, fim e ações. Transparência ao titular: PD-091.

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

## 3. LGPD

| Tema | Diretriz |
|---|---|
| Bases legais | Definir com assessoria jurídica (PD-042). Dados de saúde emocional e convicção religiosa podem ser dados sensíveis (art. 5º, II, LGPD) |
| Minimização | Coletar apenas o necessário. Engajamento visível no CRM limitado a indicadores permitidos |
| Direitos do titular | Acesso, correção, exportação e exclusão pelo app (A77) e gestão em C28 |
| Consentimento | Por canal de comunicação, revogável |
| Retenção | Política para logs, contas inativas e dados financeiros a definir (PD-040) |
| Encarregado (DPO) | A definir (PD-043) |
| Documentos | Termos de uso e política de privacidade versionados, aceite registrado |
