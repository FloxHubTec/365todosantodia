# Modelo de dados

Status: **modelo conceitual**. Nenhuma tabela foi criada e nenhuma migração executada. Tipos TypeScript da fundação criados no PROMPT 03 em `src/types/` (comum, identidade, permissões, assinatura, conteúdo, notificação, sessão, preferências, conexão); os demais domínios entram nos prompts dos respectivos módulos. Dados locais: `RegistroArmazenado` e `OperacaoFila` em `src/storage/bancoLocal.ts`. Nomes em português, `snake_case` no banco e `camelCase` no TypeScript [P].

Convenções: `id` UUID; datas `timestamptz` em UTC; dinheiro em centavos `integer`/`bigint` com sufixo `_centavos`; `criado_em`, `atualizado_em` em todas as tabelas.

## Identidade e acesso

| Entidade | Campos principais | Observações |
|---|---|---|
| `usuarios` | id, email, telefone, tipo (assinante, administrador, master), situação | Fase 2: vinculado ao Supabase Auth |
| `assinantes` | id, usuario_id, numero_publico (único, `365-XXXXXXXX`), nome, foto_url, data_ingresso | Número imutável (RN-01) |
| `perfis_preferencias` | usuario_id, tamanho_texto, contraste, reduzir_animacao, tutorial_concluido, consentimentos por canal | |
| `aceites_termos` | usuario_id, documento, versao, aceito_em | |
| `dispositivos` | id, usuario_id, descricao, ultimo_acesso, autorizado | |
| `administradores` | id, usuario_id, situação, criado_por | |
| `funcoes` | id, nome, descricao, ativa | Dinâmicas |
| `permissoes` | id, modulo, acao, escopo | Catálogo em [PERMISSOES.md](PERMISSOES.md) |
| `funcao_permissoes` | funcao_id, permissao_id | |
| `administrador_funcoes` | administrador_id, funcao_id | |
| `administrador_permissoes` | administrador_id, permissao_id, tipo (concessao, negacao), motivo | Permissões especiais |

## Assinatura

| Entidade | Campos principais | Observações |
|---|---|---|
| `planos` | id, nome, meses, preco_centavos, beneficios, modulos_incluidos, ativo | Configurável |
| `assinaturas` | id, assinante_id, plano_id, situação, inicio, vencimento, recorrente, cancelada_em | Estados em RN-02.2 |
| `historico_assinaturas` | assinatura_id, evento (renovação, troca, reativação...), de, para, em | |

## Conteúdo

| Entidade | Campos principais | Observações |
|---|---|---|
| `autores` | id, nome, foto_url, bio | Padre Alex e futuros autores |
| `categorias` | id, modulo, nome, pai_id, ordem, ativa | Subcategorias via pai_id |
| `conteudos` | id, titulo, autor_id, descricao, categoria_id, palavras_chave, tipo_midia, arquivo_url, duracao_seg, data_producao, data_publicacao, classificacao_temporal, janela_inicio, janela_fim, data_especifica, planos_autorizados, reutilizavel, permite_download, validade, status_editorial | Campos de RN-03.1 |
| `series` | id, titulo, tipo (série, treinamento, curso), categoria_id, capa_url | |
| `aulas` | id, serie_id, modulo, ordem, conteudo_id | |
| `jornadas` | id, tipo (travessia, retiro), titulo, descricao, capa_url, autor_id, categoria_id, duracao_dias, criterio_liberacao, planos_autorizados | Duração é dado (RF-167) |
| `jornada_etapas` | jornada_id, numero, conteudos, liberacao_regra | |
| `calendario_editorial` | data, espaco (audio_do_dia...), conteudo_id, observacao | |
| `perguntas_diario` | id, texto, data_sugerida, ativa | |
| `modelos_planner` | id, tipo, titulo, estrutura | |

## Uso do assinante

| Entidade | Campos principais | Observações |
|---|---|---|
| `progresso` | assinante_id, alvo_tipo, alvo_id, posicao_seg, percentual, concluido_em | |
| `favoritos` | assinante_id, conteudo_id | |
| `downloads` | assinante_id, conteudo_id, dispositivo_id, baixado_em, expira_em | Metadados. Arquivo fica no dispositivo |
| `distribuicoes_conteudo` | id, assinante_id, data, espaco, conteudo_id, regra_aplicada, criada_em | Único por (assinante_id, data, espaco) (RN-04.9) |
| `ocorrencias_sem_inedito` | assinante_id, data, espaco | Alimenta a Central inteligente |
| `notificacoes` | id, usuario_id, titulo, corpo, destino, lida_em | |

## Dados privados do titular

Acesso apenas pelo próprio titular. Nenhuma política de leitura para administradores (RN-05).

| Entidade | Campos principais |
|---|---|
| `registros_diario` | id, assinante_id, data, tipo, texto, versao |
| `humores` | assinante_id, data, humor |
| `planner_tarefas`, `planner_metas`, `planner_habitos`, `planner_lembretes`, `registros_gratidao` | campos próprios, assinante_id, versao |

Proposta [P] para a Fase 2: avaliar criptografia do texto do diário (PD-062).

## Relacionamento

| Entidade | Campos principais |
|---|---|
| `automacoes` | id, nome, gatilho, publico, canal, mensagem, agendamento, frequencia, condicoes, situação |
| `execucoes_automacao` | id, automacao_id, assinante_id, evento_origem, chave_duplicidade (única), resultado, erro, executada_em |
| `chamados_suporte` | id, usuario_id, assunto, situação, mensagens |
| `crm_registros` | id, assinante_id, tipo, descricao, administrador_id |

## Financeiro

| Entidade | Campos principais | Observações |
|---|---|---|
| `beneficiarios` | id, razao_social, nome_fantasia, cnpj, responsavel_legal, gateway, carteira_id_gateway, situação | Sem credenciais |
| `contas_bancarias` | beneficiario_id, banco, agencia, conta, chave_pix | Diferente da carteira |
| `regras_split` | id, versao, valor_mes_floxhub_centavos, vigencia_inicio, vigencia_fim, criada_por | Versionadas (RN-11.2) |
| `transacoes` | id, assinatura_id, provedor, id_externo, metodo, parcelas, valor_contratado_centavos, valor_bruto_centavos, tarifas_centavos, valor_liquido_centavos, situação, regra_split_id, pago_em | Guarda a regra aplicada (RN-11.3) |
| `distribuicoes_financeiras` | transacao_id, beneficiario_id, valor_bruto_centavos, valor_liquido_centavos, parcela | |
| `lancamentos` | beneficiario_id, tipo, valor_centavos, disponivel_em, situação, transacao_id | Extrato e recebimentos futuros |
| `saques` | id, beneficiario_id, valor_centavos, conta_destino_id, situação, solicitado_por, solicitado_em | Só da própria conta |
| `ocorrencias_financeiras` | transacao_id, tipo (reembolso, estorno, chargeback), valor_centavos, situação | |

## Auditoria

| Entidade | Campos principais | Observações |
|---|---|---|
| `logs` | id, ocorrido_em, usuario_id, numero_publico, perfil, categoria, modulo, acao, alvo, dispositivo, ip_parcial, resultado, metadados | Somente inserção. Sem dados proibidos (RN-09.3) |
