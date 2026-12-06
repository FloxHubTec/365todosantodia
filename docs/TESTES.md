# Testes e homologação

Nenhum teste foi executado até o momento (não há código).

## 1. Estratégia

| Nível | Ferramenta proposta | Alvo |
|---|---|---|
| Tipagem e lint | `tsc --noEmit`, ESLint | Todo o código, a cada prompt |
| Unitário | Vitest | `services/` (split, distribuição, número do assinante, datas, centavos, permissões simuladas) |
| Componente | Testing Library | Fluxos críticos e estados (carregando, vazio, erro) |
| Ponta a ponta | Playwright | Jornadas principais dos três ambientes |
| Acessibilidade | axe-core automatizado + verificação manual com leitor de tela | Todas as telas |
| PWA | Lighthouse e testes manuais em Android e iOS | PROMPT 15 |

Política incremental: em cada prompt, testar o módulo alterado e sua regressão direta. Suíte completa nos marcos (PROMPT 08, 14 e 16). Detalhes em [TOKEN_EFFICIENCY.md](TOKEN_EFFICIENCY.md).

## 2. Casos obrigatórios de regra de negócio

| Regra | Casos |
|---|---|
| Split (RN-11) | Mensal 12000 → 4500/7500; trimestral 30000 → 13500/16500; anual 144000 → 54000/90000; regra nova não altera transação antiga; plano abaixo de 45 × meses bloqueado |
| Número do assinante (RN-01) | Formato `365-` + 8 dígitos; unicidade; inalterado após renovação, troca, cancelamento, reativação |
| Distribuição (RN-04) | Não repete conteúdo recebido; data específica tem prioridade; idempotência no mesmo dia; acervo esgotado não repete e gera ocorrência; reativado mantém histórico; plano restringe exclusivos |
| Indicadores (RN-06) | Total do card igual ao total da lista com o mesmo filtro |
| Permissões | Administrador 365 nunca acessa auditoria, governança, split, integrações, mesmo com função personalizada |
| Privacidade (RN-05) | Nenhuma tela administrativa exibe dados de diário ou humor |

## 3. Critérios de homologação

- Toda tela do [MAPA_DE_TELAS.md](MAPA_DE_TELAS.md) existe e tem estados de carregamento, vazio, erro e retorno.
- Nenhum botão sem comportamento.
- WCAG 2.2 AA sem violações críticas no axe; navegação por teclado; leitor de tela nos fluxos principais.
- Toque mínimo 48 px no app do assinante.
- Textos revisados conforme UX writing: sem travessões, sem emojis decorativos, sem texto técnico.
- App instalável e com abertura offline após preparação.
- Nenhuma chamada a serviço real, nenhuma credencial, nenhum dado pessoal real.
- Documentação e STATUS atualizados.

## 4. Registro de execuções

| Data | Prompt | Testes executados | Resultado |
|---|---|---|---|
| 05/12/2026 | Servidor local | `tsc -b`, `vite build`, servidor HTTP 200, atualização automática | Aprovado |
