# Eficiência de tokens e gestão de contexto

Diretriz obrigatória em todas as etapas (PROMPT 01-A). Economia nunca vale mais que qualidade.

## 1. Hierarquia de prioridades

1. Integridade e segurança.
2. Atendimento integral aos requisitos.
3. Qualidade funcional.
4. Qualidade visual e acessibilidade.
5. Consistência arquitetural.
6. Manutenibilidade.
7. Eficiência operacional.
8. Economia de tokens.

Nunca economizar reduzindo qualidade de código, funcionalidades, requisitos, testes necessários, segurança, arquitetura, acessibilidade, qualidade visual ou completude.

## 2. Gestão de contexto

- `CLAUDE.md` é curto e operacional; aponta para os documentos, não os repete.
- [INDICE.md](INDICE.md) diz onde está cada informação. Consultá-lo antes de abrir outros documentos.
- **Uma fonte oficial por assunto.** Outros documentos apenas referenciam por ID (RN-04.9, RF-120, PD-050, A16, B39). Ao mudar uma regra, alterar só na fonte oficial.
- [STATUS_DO_PROJETO.md](STATUS_DO_PROJETO.md) é a memória operacional: permite retomar sem reconstruir a conversa.
- Decisões aprovadas ficam em [DECISOES_TECNICAS.md](DECISOES_TECNICAS.md) e [REGRAS_DE_NEGOCIO.md](REGRAS_DE_NEGOCIO.md) e não são rediscutidas sem pedido da responsável.

## 3. Leitura seletiva

1. Definir qual informação é necessária.
2. Localizar pelo [INDICE.md](INDICE.md) ou por busca direcionada (`grep` pelo ID ou termo).
3. Ler só a seção ou o intervalo de linhas necessário. Documentos extensos (MAPA_DE_TELAS, REQUISITOS, REGRAS_DE_NEGOCIO) são organizados por seções com IDs para permitir isso.
4. Ler dependências diretamente relacionadas, sem varrer o repositório inteiro.

Não ler: `node_modules/`, `dist/`, `build/`, `coverage/`, caches, logs extensos, binários, mídias pesadas, arquivos fora do escopo. A leitura dessas pastas está bloqueada em `.claude/settings.json`. Quando o repositório git próprio existir (PD-080), o `.gitignore` também as exclui das buscas.

Imagens de referência são lidas uma vez e descritas em [referencias/README.md](../referencias/README.md); depois, consultar a descrição, reabrindo a imagem só quando o detalhe visual for necessário.

## 4. Desenvolvimento incremental e reutilização

- Executar só o escopo do prompt autorizado.
- Editar trechos em vez de reescrever arquivos inteiros.
- Antes de criar componente, função, tipo, estilo ou mock, verificar o índice de estruturas reutilizáveis em [STATUS_DO_PROJETO.md](STATUS_DO_PROJETO.md) seção 5.
- Sem refatoração fora do escopo; sem reconstruir módulo aprovado sem necessidade comprovada.
- Dependências: verificar se já existe solução equivalente; avaliar compatibilidade, manutenção, desempenho e tamanho; registrar em DECISOES_TECNICAS. Nunca duas bibliotecas para o mesmo problema.

## 5. Testes incrementais

- Durante o prompt: `tsc --noEmit`, lint e testes do módulo alterado, mais regressão do que ele afeta.
- Suíte completa apenas em marcos: PROMPT 08 (fim do app do assinante), PROMPT 14 (fim da administração), PROMPT 16 (homologação) e em mudanças estruturais.
- Falha: ler a mensagem, localizar a origem, corrigir a causa, testar de novo. Sem tentativas aleatórias. Bloqueio relevante é relatado com o problema, as tentativas e a informação necessária.
- Nunca mascarar erro nem declarar teste não executado.

## 6. Retomada de sessão

Ao iniciar:
1. `CLAUDE.md` (carregado automaticamente).
2. [STATUS_DO_PROJETO.md](STATUS_DO_PROJETO.md): prompt atual, próxima etapa autorizada, problemas abertos.
3. [INDICE.md](INDICE.md) e só os documentos do escopo.
4. Verificar o estado real dos arquivos antes de editar.

Ao encerrar uma etapa: atualizar STATUS (arquivos alterados, testes, problemas, próxima etapa), CHANGELOG, PENDENCIAS e DECISOES_TECNICAS quando houver mudança.

Em compactação de contexto, preservar: requisitos e regras por ID, decisões aprovadas, restrições da fase, funcionalidades aprovadas, prompt atual e próxima etapa.

## 7. Respostas e relatórios

Relatório de cada prompt contém apenas: status, o que foi feito, arquivos relevantes, testes e resultados, pendências, riscos, decisões que pedem aprovação, próxima etapa.

Não repetir as instruções recebidas, não colar código já gravado em arquivo, não reproduzir a documentação. Detalhar só o que for necessário para validação.

Exceção: quando o próprio prompt exigir itens específicos no relatório (como o PROMPT 01), atendê-los de forma objetiva.

## 8. Agentes auxiliares

Usar só quando houver ganho real: buscas amplas cujo resultado é apenas uma conclusão, isolamento de contexto em auditorias extensas (PROMPT 16), ou tarefas independentes e grandes. Não usar para leitura simples, edições pontuais ou tarefas que o contexto atual já cobre. Cada agente começa sem contexto e precisa reler arquivos, o que pode custar mais do que economiza.

## 9. Prevenção de retrabalho

- Planejar antes de executar: objetivo, estado atual, arquivos relacionados, reutilizáveis, dependências, estratégia.
- Confirmar a pendência com a responsável antes de construir sobre uma suposição de regra de negócio.
- Não repetir buscas já confirmadas nem reinstalar dependências presentes.
- Manter IDs estáveis (RF, RN, PD, DT, telas) para que referências cruzadas não quebrem.

## 10. Limitações das ferramentas

- O ambiente não fornece ao agente métricas confiáveis de tokens consumidos ou de uso de contexto. Por isso nenhuma métrica ou percentual de economia é registrado. Se o ambiente passar a fornecer, registrar aqui.
- Claude Code não tem um arquivo de exclusão de indexação próprio; o bloqueio é feito por regras de negação de leitura em `.claude/settings.json` e, quando houver git próprio, pelo `.gitignore` respeitado pela busca.
- As regras de negação bloqueiam a ferramenta de leitura, mas comandos de terminal ainda podem acessar esses caminhos; a disciplina descrita na seção 3 continua necessária.
- A compactação automática de contexto resume a conversa; por isso o estado relevante deve sempre estar nos arquivos, nunca só na conversa.
