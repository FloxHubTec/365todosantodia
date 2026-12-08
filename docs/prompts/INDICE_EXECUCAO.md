# Índice de execução dos PROMPTS 08 a 16

Controle da execução contínua autorizada em [AUTORIZACAO_EXECUCAO_CONTINUA.md](AUTORIZACAO_EXECUCAO_CONTINUA.md) e [AUTORIZACAO_COMPLEMENTAR.md](AUTORIZACAO_COMPLEMENTAR.md). Atualizar a cada checkpoint. A instrução mais recente da responsável prevalece.

## Documentos recebidos

| Documento | Arquivo | Recebido |
|---|---|---|
| Diretriz de acesso unificado | [DIRETRIZ_ACESSO_UNIFICADO.md](DIRETRIZ_ACESSO_UNIFICADO.md) | 07/12/2026 |
| Diretriz de gestão integral dos conteúdos | [DIRETRIZ_GESTAO_CONTEUDOS.md](DIRETRIZ_GESTAO_CONTEUDOS.md) | 07/12/2026 |
| Autorização de execução contínua | [AUTORIZACAO_EXECUCAO_CONTINUA.md](AUTORIZACAO_EXECUCAO_CONTINUA.md) | 07/12/2026 |
| Autorização complementar (dependências, otimização, push final) | [AUTORIZACAO_COMPLEMENTAR.md](AUTORIZACAO_COMPLEMENTAR.md) | 07/12/2026 |
| PROMPTS 08 a 16 | PROMPT_08.md a PROMPT_16.md | 07/12/2026, os nove recebidos |

## Etapas

| Etapa | Arquivo | Status | Dependências | Último checkpoint |
|---|---|---|---|---|
| Correção de acesso unificado | [DIRETRIZ_ACESSO_UNIFICADO.md](DIRETRIZ_ACESSO_UNIFICADO.md) | concluída | PROMPTs 03, 04 e 07 concluídos | commit local de 07/12/2026 |
| 08 Perfil, Minha Jornada 365, assinaturas e checkout | [PROMPT_08.md](PROMPT_08.md) | concluída | correção de acesso unificado | commit local de 07/12/2026 (391 testes, 536 verificações visuais) |
| 09 Dashboard administrativo, CRM e suporte técnico | [PROMPT_09.md](PROMPT_09.md) | concluída | 08 | commit local de 07/12/2026 (457 testes, 675 verificações visuais); relatório em [RELATORIO_PROMPT_09.md](RELATORIO_PROMPT_09.md) |
| 10 Central de gestão editorial | [PROMPT_10.md](PROMPT_10.md) | concluída | 09 e diretriz de gestão de conteúdos | commit local de 07/12/2026 (548 testes, 821 verificações visuais); relatório em [RELATORIO_PROMPT_10.md](RELATORIO_PROMPT_10.md) |
| 11 Distribuição, automações e relacionamento | [PROMPT_11.md](PROMPT_11.md) | concluída | 10 | commit de 08/12/2026 enviado ao GitHub (634 testes, 888 verificações visuais); relatório em [RELATORIO_PROMPT_11.md](RELATORIO_PROMPT_11.md) |
| 12 Central financeira, vendas e transações | [PROMPT_12.md](PROMPT_12.md) | concluída | 11 | commit de 08/12/2026 enviado ao GitHub (704 testes, 979 verificações visuais); relatório em [RELATORIO_PROMPT_12.md](RELATORIO_PROMPT_12.md) |
| 13 Split, beneficiários, carteiras e saques | [PROMPT_13.md](PROMPT_13.md) | concluída | 12 | commit de 08/12/2026 enviado ao GitHub (814 testes, 1.082 verificações visuais); relatório em [RELATORIO_PROMPT_13.md](RELATORIO_PROMPT_13.md) |
| 14 ADM Master, governança, suporte global e auditoria | [PROMPT_14.md](PROMPT_14.md) | em andamento | 13 e as duas diretrizes | |
| 15 PWA, instalação, armazenamento local e offline | [PROMPT_15.md](PROMPT_15.md) | aguardando | 14 | |
| 16 Auditoria integral, testes, correções e homologação | [PROMPT_16.md](PROMPT_16.md) | aguardando | 15 e autorização complementar | |

## Etapa atual

- Etapa: PROMPT 14.
- Concluído antes: PROMPT 13 (split com remuneração fixa por mês contratado e versões da regra não retroativas, distribuição por venda e por parcela, simulador sem gravação, conciliação do split, carteiras calculadas só dos lançamentos, extrato com saldo acumulado e exportação registrada, recebimentos futuros, saques simulados idempotentes só da carteira própria, beneficiários e verificação do provedor sem credenciais, 10 relatórios). Relatório em [RELATORIO_PROMPT_13.md](RELATORIO_PROMPT_13.md).
- Próxima ação: ler PROMPT_14.md; reutilizar `services/permissoes.ts` (`pode`), `services/visualizarComo.ts`, `services/gestao.ts` (`registrarOperacao`, `listarOperacoes`), a central de suporte (C31) e o diagnóstico; administradores e funções passam a ter repositório local editável; sessão de suporte com as telas reais, somente leitura e registrada; Central de Logs e Auditoria a partir dos registros de operação.

## Continuidade e limites de uso

- Verificação em 07/12/2026, Claude Code 2.1.335: a chave `autoContinueAtUsageLimit` não está presente em `~/.claude/settings.json` nem em `.claude/settings.json` do projeto, e não há `settings.local.json` nem configuração gerenciada. Portanto a continuação automática ao atingir o limite não está configurada. Ela não foi ativada nesta execução porque a disponibilidade da chave nesta versão não foi confirmada tecnicamente.
- Medida adotada: checkpoints frequentes, com este índice e o STATUS atualizados a cada unidade relevante, para que a retomada manual não repita etapas.
- Não foram usados créditos adicionais, contas alternativas, consumo excedente nem API paga.
