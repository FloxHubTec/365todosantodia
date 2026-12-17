# Modelo de dados

Status: **modelo conceitual**. Nenhuma tabela foi criada e nenhuma migração executada. Tipos TypeScript da fundação criados no PROMPT 03 em `src/types/` (comum, identidade, permissões, assinatura, conteúdo, notificação, sessão, preferências, conexão); os demais domínios entram nos prompts dos respectivos módulos. Dados locais: `RegistroArmazenado` e `OperacaoFila` em `src/storage/bancoLocal.ts`. Nomes em português, `snake_case` no banco e `camelCase` no TypeScript [P].

Convenções: `id` UUID; datas `timestamptz` em UTC; dinheiro em centavos `integer`/`bigint` com sufixo `_centavos`; `criado_em`, `atualizado_em` em todas as tabelas.

## Identidade e acesso

| Entidade | Campos principais | Observações |
|---|---|---|
| `usuarios` | id, email, telefone, tipo (assinante, administrador, master), situação | Fase 2: vinculado ao Supabase Auth |
| `assinantes` | id, usuario_id, numero_publico (único, `365-XXXXXXXX`), nome, foto_url, data_ingresso, cpf_cnpj | Número imutável (RN-01). `cpf_cnpj` (11 ou 14 dígitos) identifica o pagador no provedor: dado pessoal, nunca em log ou auditoria. Cliente do provedor fica em `clientes_gateway` (assinante_id, provedor, id_externo), acessível só pelo servidor |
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
| `planos` | id, nome, descricao, meses, preco_centavos, beneficios, ativo (status comercial), ilustrativo, versao, cobranca (`recorrente` ou `unica`), metodos, parcelas_maximas, renovacao (texto), arquivado_em, vigente_desde | Configurável (RN-02.1). Conteúdos incluídos vêm de `planos_autorizados` do acervo, não do plano |
| `assinaturas` | id, assinante_id, plano_id, situação, inicio, vencimento, recorrente (renovação automática), cancelada_em, reativada_em, condicoes (JSON congelado), mudanca_programada (plano, a_partir_de, pagamento, condições) | Estados em RN-02.2; condições em RN-02.11 |
| `historico_assinaturas` | id, assinante_id, tipo (contratação, renovação, troca programada, troca aplicada, reativação, cancelamento, renovação automática ligada ou desligada), em, plano_de, plano_para, pagamento_id, motivo (opcional, só no cancelamento) | Fase 1: `demo_eventos_assinatura` |
| `pagamentos` | id, codigo (exibido), assinante_id, operacao, condicoes (JSON congelado), metodo, parcelas, valor_centavos, situação (iniciado, aguardando, processando, confirmado, recusado, expirado, cancelado, estornado, reembolsado, contestação), criado_em, atualizado_em, confirmado_em, expira_em, chave_idempotencia (única), cartao_final (só demonstração), motivo_recusa, reembolso (solicitado_em, motivo, situação), id_externo | Visão do assinante; na Fase 2 corresponde a `transacoes` (Financeiro), sem expor split, tarifas ou repasses. Fase 1: `demo_pagamentos` |
| `solicitacoes_exclusao` | usuario_id, solicitada_em, situação | Pedido de exclusão da conta (PD-127). Fase 1: `demo_exclusao_conta` |

## Conteúdo

| Entidade | Campos principais | Observações |
|---|---|---|
| `autores` | id, nome, foto_url, bio | Padre Alex e futuros autores |
| `categorias` | id, modulo, nome, pai_id, ordem, ativa | Subcategorias via pai_id |
| `conteudos` | id, titulo, autor_id, descricao, categoria_id, palavras_chave, tipo_midia, arquivo_url, duracao_seg, data_producao, data_publicacao, classificacao_temporal, janela_inicio, janela_fim, data_especifica, planos_autorizados, reutilizavel, permite_download, validade, status_editorial | Campos de RN-03.1 |
| `midias` | id, tipo (audio, video, pdf, legenda), url, formato, tamanho_bytes, duracao_seg, paginas, permite_download | Biblioteca de mídias (DT-053). `conteudos.midia_id` aponta para cá; um arquivo serve a vários conteúdos |
| `conteudos` (PROMPT 06) | + categorias_secundarias, midia_id, formato, tamanho_bytes, paginas, legendas (midia_id, idioma, rotulo), fonte, checklist, materiais, bibliotecas, somente_em_colecao, publicar_em, indisponivel; status_editorial com os 7 estados de RN-03.3 | |
| `vitrine_explorar` | areas (titulo, descricao, icone, destino, ordem, ativa), destaques, recomendados, novidades (referências a conteúdo ou jornada) | Gestão em B18X (PROMPT 10) |
| `series` | Unificada em `jornadas` no PROMPT 06 (DT-049) | Série, curso e treinamento são `jornadas.tipo` |
| `aulas` | Unificada em `jornada_etapas` (DT-049) | Aula é etapa de série, curso ou treinamento |
| `jornadas` | id, tipo (serie, curso, treinamento, travessia, retiro), modulo, slug, titulo, subtitulo, descricao, finalidade, capa_url, autor_id, apresentador_id, categoria_id, duracao_dias, duracao_estimada_min, modulos (id, titulo, descricao), materiais, liberacao_modo, inicio_coletivo, janela_inicio, janela_fim, edicao, acesso_apos_periodo, planos_autorizados, palavras_chave, status_editorial, publicar_em, ordem | Duração é dado (RF-167). Uma estrutura para todas as coleções |
| `jornada_etapas` | id, jornada_id, numero, modulo_id, titulo, descricao, texto, conteudo_ids, pergunta, materiais, libera_em, planos_autorizados, permite_anotacoes | |
| `calendario_editorial` | data, espaco (audio_do_dia...), conteudo_id, observacao | |
| `perguntas_diario` | id, titulo, texto, descricao, categoria_id, modo (data_especifica, calendario, jornada, tematica, atemporal), data_referencia, janela, jornada_id, autor_id, status_editorial, publicar_em, planos_autorizados, materiais | Editorial (PROMPT 07). Gestão no PROMPT 10 |
| `categorias_pergunta`, `programacao_perguntas` | id, nome; data, pergunta_id | Calendário editorial das perguntas |
| `modelos_planner` | id, tipo (semana, mes, reflexao, checklist, metas, habitos), titulo, descricao, itens, categoria_meta, status_editorial, publicar_em, versao | Usar cria cópia pessoal independente |
| `categorias_meta` | nome, ordem | Sugestões; a pessoa pode escrever a sua |
| `autores` (PROMPT 10) | + papeis (autor, colaborador, apresentador), ativo | Arquivar em vez de excluir quando há créditos |
| `categorias` (PROMPT 10) | + slug (único por módulo), icone (lista aprovada), arquivada | Ordem por botões; excluir só sem vínculo |
| `midias` (PROMPT 10) | + nome, origem, direitos, autor, versao, status, local, cadastrado_em; tipo inclui imagem | Trocar arquivo cria versão; versões anteriores guardadas (RN-15.5) |
| `conteudos`, `jornadas` (PROMPT 10) | + capa_midia_id | Capa referenciada pela mídia, nunca por endereço temporário (DT-077) |
| `evangelhos` | data, tempo_liturgico, referencia, texto, fonte, traducao, reflexao (autor_id, texto), audio_conteudo_id | Um por data; áudio da mesma data (RN-15.7) |
| `mensagens_acolhimento` | lista ordenada de textos (até 280 caracteres) | Uma por dia, em sequência |
| `canais_suporte` | tipo (whatsapp, email, telefone), rotulo, endereco, horario | Lidos pela Ajuda com o aplicativo (PD-088) |
| `alteracoes_editoriais` | id, tipo, item_id, acao, resumo, autor (id, nome), em, versao | Histórico de cada item; fonte da auditoria editorial (DT-078) |
| `versoes_editoriais` | tipo, item_id, versao, em, autor_nome, resumo, dados | Cópia do item antes de cada alteração |
| `arquivos_editoriais` | midia_id, versao, nome, tipo, tamanho_bytes, conteudo | Fase 1: no navegador; Fase 2: armazenamento do servidor (PD-142, PD-143) |
| `distribuicoes` (PROMPT 10) | + midia_versao | Versão do arquivo entregue no dia |
| `conteudos` (PROMPT 11) | + derivado_de | Conteúdo novo cadastrado a partir de outro, com motivo no histórico (RN-16.3) |

## Uso do assinante

| Entidade | Campos principais | Observações |
|---|---|---|
| `progresso` | assinante_id, alvo_tipo, alvo_id, posicao_seg, percentual, pagina_atual, fracao_leitura, concluido_em | Página e fração de leitura no PROMPT 06 |
| `participacoes_jornada` | assinante_id, jornada_id, iniciada_em, atualizado_em, ultima_etapa_id, etapas_concluidas (etapa_id, data), concluida_em | DT-050 |
| `anotacoes_aula` | assinante_id, etapa_id, texto, atualizado_em | Privado do titular. Fase 1: só no aparelho (PD-110) |
| `ocorrencias_tecnicas` | assinante_id, tipo, codigo, conteudo_id, jornada_id, plano_id, online, ocorrida_em | Sem conteúdo pessoal. Só o ADM Master (DT-055) |
| `favoritos` | assinante_id, item_id, tipo (conteudo, jornada) | Coleções favoritas no PROMPT 06 |
| `downloads` | assinante_id, conteudo_id, dispositivo_id, baixado_em, expira_em | Metadados. Arquivo fica no dispositivo |
| `distribuicoes_conteudo` | id, assinante_id, data, espaco, conteudo_id, regra_aplicada, criada_em, midia_versao, origem (acesso, processamento, semente), configuracao_versao | Único por (assinante_id, data, espaco) (RN-04.9). Sem conteúdo: conteudo_id nulo e regra `sem_inedito` (RN-04.10) |
| `ocorrencias_sem_inedito` | Unificada em `distribuicoes_conteudo` com regra `sem_inedito` (PROMPT 11) | Alimenta a Central de distribuição |
| `configuracoes_distribuicao` | versao, modo (hibrido, calendario, historico), ordem (mais_antigo, variado), alerta_dias, horizonte_dias, alterada_em, alterada_por, motivo | Versionada; só o ADM Master (RN-16.2) |
| `execucoes_distribuicao` | id, data, espaco, iniciada_em, por, configuracao_versao, elegiveis, criadas, sem_conteudo, duplicidades_impedidas | Uma por rodada do processamento diário (RN-16.5) |
| `notificacoes` | id, usuario_id, titulo, corpo, destino, lida_em | |

## Dados privados do titular

Acesso apenas pelo próprio titular. Nenhuma política de leitura para administradores (RN-05).

| Entidade | Campos principais |
|---|---|
| `registros_diario` | id, assinante_id, tipo (pergunta, livre, jornada, aula, gratidao), titulo, texto, data, pergunta (id e texto exibido), vinculo (coleção, etapa, conteúdo, título, rota), criado_em, atualizado_em, versao. Gratidão e anotação de aula moram aqui (sem tabela própria) |
| `rascunhos_diario` | assinante_id, chave, registro_id, campos do registro, atualizado_em. Só no aparelho |
| `atribuicoes_pergunta` | assinante_id, data, pergunta_id, texto exibido, regra, atribuida_em. Única por (assinante_id, data) |
| `humores` | assinante_id, data, humor |
| `planner_tarefas` | id, assinante_id, tipo (tarefa, compromisso), titulo, descricao, data, horario, prioridade, ordem, categoria, status (pendente, concluida, reprogramada, cancelada), recorrencia, ocorrencias_concluidas, data_original, origem, criada_em, atualizada_em, concluida_em, versao |
| `planner_metas` | id, assinante_id, titulo, descricao, categoria, inicio, prazo, acompanhamento (etapas, manual), etapas, progresso_manual, status (ativa, pausada, concluida, arquivada), origem, datas, versao |
| `planner_habitos` | id, assinante_id, titulo, descricao, frequencia (diaria, dias, semanal), dias_semana, vezes_por_semana, horario, inicio, status, registros (dias), pausas, versao |
| `planner_lembretes` | id, assinante_id, titulo, tipo, data, horario, recorrencia, ativo, versao |
| `planner_observacoes` | assinante_id, data, texto, versao |

Proposta [P] para a Fase 2: avaliar criptografia do texto do diário (PD-062).

## Relacionamento

| Entidade | Campos principais |
|---|---|
| `automacoes` | id, nome, descricao, objetivo, gatilho (28), prazo_dias, segmento_id, canal (app, email, whatsapp), modelo_id, atraso_horas, frequencia (uma_vez, diaria, semanal), horario_inicio, horario_fim, status (rascunho, ativa, pausada, desativada, arquivada), responsavel, versao, ativada_em; no envio avulso: programada_para, natureza, destino. PROMPT 11 |
| `modelos_mensagem` | id, nome, categoria (grupo do gatilho), canal, titulo (aviso ou assunto), texto com variáveis autorizadas, status (rascunho, ativo, inativo, arquivado), versao, atualizado_em, atualizado_por |
| `versoes_relacionamento` | tipo (automacao, modelo), item_id, versao, dados, em, por. Cópia antes de cada alteração |
| `canais_comunicacao` | id (app, email, whatsapp), nome, status (ativo, simulacao, inativo), remetente, horario_inicio, horario_fim, limite_diario, max_tentativas, intervalo_minutos, simular_falha (só demonstração) |
| `execucoes_automacao` | id, chave (automação + pessoa + evento, única), automacao_id, automacao_versao, destinatario_id, canal, modelo_id, evento (gatilho, referencia, em, conteudo_id, pagamento_id, vencimento), programada_para, status (8, RN-16.8), tentativas, proxima_tentativa, resultado, motivo, notificacao_id. Guarda modelo e versão, nunca o texto montado |
| `consentimentos` | id, assinante_id, categoria, canal, ligado, em, origem (aplicativo, cadastro), versao_texto. Somente inserção (RN-16.13) |
| `chamados_suporte` | id, numero (CH-000123), assinante_id, assunto, descricao, categoria, canal (aplicativo, equipe), prioridade, status (8, RN-14.7), nivel (primeiro nível, FloxHub), responsavel, aberto_em, atualizado_em, resolvido_em, encerrado_em, contexto_tecnico (só com consentimento). Contrato: `Chamado` em `types/administracao.ts` |
| `interacoes_chamado` | id, chamado_id, em, tipo (abertura, mensagem, nota interna, status, atribuição, encaminhamento), autor (papel, id, nome), texto, status_de, status_para, publica. Somente inserção. Notas internas nunca são públicas |
| `etiquetas` | id, nome, descricao, cor (token), ativa, criada_por. Calculadas não são guardadas (RN-14.1) |
| `atribuicoes_etiqueta` | assinante_id, etiqueta_id, em, por |
| `segmentos` | id, nome, descricao, tipo (dinâmico, estático), criterios (CriteriosCRM), membros, criado_em, criado_por, atualizado_em |
| `observacoes_administrativas` | id, assinante_id, texto, categoria, visibilidade (equipe, floxhub), autor, criada_em, alterada_em, versoes (texto, data, autor). Sem dado íntimo |
| `acoes_acesso` | id, assinante_id, tipo (liberação excepcional, suspensão, restabelecimento, ajuste de vigência, correção de situação), justificativa, autor, em, antes, depois. Não cria pagamento (RN-14.6) |
| `registros_administrativos` | id, em, autor (com perfil), modulo, acao, alvo (tipo, id, rótulo), detalhe. Sem conteúdo pessoal; base da auditoria do PROMPT 14 |
| `planos_versoes` | id, plano_id, versao, dados (plano completo aprovado), vigente_desde, vigente_ate, situacao (vigente, encerrada ou futura), alterada_por, criada_em. Assinatura guarda a versão contratada (RN-14.4) | Leitura para autenticados; escrita só do servidor |
| `ocorrencias_tecnicas` | tipo, assinante_id, plano_id, conteudo_id, jornada_id, codigo curto, online, ocorrida_em. Sem texto livre; visíveis só ao ADM Master |
| `crm_registros` | substituído por `observacoes_administrativas` e pela linha do tempo calculada da ficha (PROMPT 09) |

## Financeiro

| Entidade | Campos principais | Observações |
|---|---|---|
| `beneficiarios` (PROMPT 13) | id (floxhub, casa365), razao_social, nome_fantasia, cnpj, responsavel_legal, contato_email, contato_telefone, conta_gateway, carteira_id, status_cadastral (em_preparacao, ativo, suspenso), conta_destino (id, descricao, titular, validada), chave_pix (mascarada), estruturas (conta principal, subconta, carteira, conta beneficiária, conta bancária), atualizado_em, atualizado_por | Sem credenciais. Fase 1: dados fictícios em `mocks/split.ts` |
| `contas_bancarias` | beneficiario_id, banco, agencia, conta, chave_pix | Diferente da carteira |
| `regras_split` (PROMPT 13) | versao, valor_mes_floxhub_centavos, vigente_desde, vigente_ate, tarifas (modalidade, responsavel, rateio_floxhub_bp, por_forma, por_tipo), observacao, criada_em, criada_por | Versionadas e encadeadas; nunca retroativas (RN-18.2). A venda guarda `regra_financeira_versao` |
| `transacoes` | id, assinatura_id, provedor, id_externo, metodo, parcelas, valor_contratado_centavos, valor_bruto_centavos, tarifas_centavos, valor_liquido_centavos, situação, regra_split_id, pago_em | Guarda a regra aplicada (RN-11.3) |
| `distribuicoes_financeiras` | transacao_id, beneficiario_id, valor_bruto_centavos, valor_liquido_centavos, parcela | |
| `lancamentos` | beneficiario_id, data, tipo (venda_pendente, repasse, tarifa, reserva_tarifa, saque, ajuste), identificador, venda_id, saque_id, entrada, saida, tarifa e ajuste em centavos, status (pendente, previsto, disponivel, bloqueado, em_processamento, transferido, cancelado, informativo), afeta_saldo, saldo_centavos | Extrato e recebimentos futuros. Fase 1: calculados por `lancamentosDe`, sem tabela (DT-095) |
| `saques` | id, codigo, beneficiario_id, valor_centavos, conta_destino_id, conta_destino_descricao, situação (em_processamento, concluido, recusado, cancelado), solicitado_em, solicitado_por, confirmado_por, aprovado_por (segunda aprovação acima de R$ 500), chave_idempotencia, concluido_em, historico | Só da própria carteira; a mesma chave devolve o mesmo pedido (RN-18.11) |
| `ocorrencias_financeiras` | id, pagamento_id, assinante_id, tipo (estorno, chargeback), valor_centavos, ocorrida_em, motivo_reportado, situação (registrado, em_contestacao, contestado, encerrado), documentos, resultado, id_externo | Reembolsos ficam no pagamento (`reembolso`). Resultado nulo até o provedor decidir (RN-17.6). Fase 1: `OcorrenciaFinanceira` em `mocks/financeiro.ts` |
| `pagamentos` (PROMPT 12) | + venda_id, origem (aplicativo, demonstracao), parametros_versao; reembolso com origem, valor_solicitado, valor_aprovado, decidido_em, decidido_por, justificativa | A venda é o agrupamento das cobranças pelo `venda_id` (RN-17.1). Nenhuma base paralela |
| `parametros_financeiros` | versao, tarifas (7 tipos: fixo_centavos, percentual_bp, aplicada), liquidacao_pix_dias, liquidacao_cartao_dias, vigente_desde | Versionados; a cobrança guarda a versão usada (RN-17.7). Fase 1: `config/financeiro.ts` |
| `registros_externos` | id, pagamento_id, parcela, valor_bruto_centavos, tarifa_centavos, valor_liquido_centavos, liquidacao_prevista, liquidado_em | O que o provedor informa por parcela (conciliação, RN-17.9). Fase 1: simulado em `adapters/mock/financeiro.ts` |
| `ajustes_financeiros` | id, venda_id, pagamento_id, valor_centavos (positivo crédito, negativo débito), motivo, registrado_em, registrado_por | Nunca edita o original (RN-17.10) |
| `analises_conciliacao` | venda_id, situação (em_analise), observacao, em, por | Não altera valores |
| `cupons` | id, codigo, descricao, tipo (percentual em pontos-base, valor em centavos), valor, vigencia_inicio, vigencia_fim, planos_elegiveis, limite_usos, limite_por_pessoa, situação, versao, atualizado_em, atualizado_por | Ativar exige compatibilidade com a regra financeira (RN-17.11) |
| `historico_financeiro` | id, em, por, acao, alvo_id, de, para, detalhe | Somente inserção (RN-17.15) |
| `configuracao_gateway` (PROMPT 13) | provedor_em_avaliacao, capacidades (11 itens: situação de verificação e observação), atualizado_em, atualizado_por | Só a verificação; nenhum campo de chave, token ou senha (DT-100) |
| `historico_split` (PROMPT 13) | id, em, por, acao (regra_criada, beneficiario_alterado, saque_solicitado, gateway_alterado), alvo_id, detalhe | Somente inserção |

Contrato da Fase 1: `FinanceiroRepository` em `adapters/contratos.ts` (ocorrências, registros externos, ajustes, análises, cupons, histórico e `atualizarCobranca`, que confere a transição). Tipos em `types/financeiro.ts`; cálculos puros em `utils/financeiro.ts`.

Contrato do split: `SplitRepository` em `adapters/contratos.ts` (regras, beneficiários, saques idempotentes, configuração do provedor e histórico). Tipos em `types/split.ts`; distribuição, carteiras, saques e conciliação calculados em `utils/split.ts` (RN-18).

## Auditoria

| Entidade | Campos principais | Observações |
|---|---|---|
| `logs` | id, ocorrido_em, usuario_id, numero_publico, perfil, categoria, modulo, acao, alvo, dispositivo, ip_parcial, resultado, metadados | Somente inserção. Sem dados proibidos (RN-09.3) |
| `eventos_auditoria` (PROMPT 14) | id, categoria (19), acao, em, responsavel (id, nome, perfil), modulo, recurso (tipo, id, rótulo), resultado (sucesso, negado, falha), correlacao, origem (aplicativo, administração 365, ADM Master, sistema), contexto (dispositivo, online, versão), assinante_numero, chamado_id, detalhe, demonstracao | Somente inserção. Fase 1: `demo_eventos_auditoria` mais os registros de operação vistos como eventos (DT-104). Sem senha, token, cartão, diário ou registro emocional (RN-19.12) |
| `sessoes_suporte` (PROMPT 14) | id, responsavel, alvo (tipo, usuario_id, rótulo, número), motivo, chamado_id, iniciada_em, encerrada_em | Vale até encerrar ou por 4 horas (RN-19.8) |
| `fichas_administradores` (PROMPT 14) | administrador (id, usuario_id, situação, funções, permissões individuais), nome, email, telefone, departamento, foto, criado_em, arquivado, convite | Fase 1: `demo_administradores` mesclado com as sementes; a sessão lê a ficha atual (DT-102) |
| `funcoes` (PROMPT 14) | id, nome, descricao, ativa, permissoes (módulo, ação, escopo) | Arquivar = `ativa` falso; nunca contém módulo não delegável (RN-19.4) |
| `historico_governanca` (PROMPT 14) | id, em, por, acao, alvo (administrador, função, configuração), motivo, detalhe | Somente inserção |
| `configuracao_operacional` (PROMPT 14) | periodo_padrao_logs_dias, aviso_equipe, atualizado_em, atualizado_por | Com motivo e histórico (RN-19.15) |
| `chamados.historico` (PROMPT 14) | + tipo `registro_tecnico` (classificação, análise, evento, correção), sempre não público | RN-19.16 |

Contrato da governança: `GovernancaRepository` em `adapters/contratos.ts`. Tipos em `types/governanca.ts`; resolução de permissões em `utils/permissoes.ts`; classificação e filtros de auditoria em `utils/auditoria.ts`.

## Integrações

| Entidade | Campos principais | Observações |
|---|---|---|
| `integracoes_credenciais` (16/12/2026) | servico, campo, valor_cifrado, iv, tag, chave_id, dica, atualizado_em, atualizado_por | Chave primária composta por serviço e campo. Guarda só o valor cifrado com AES-256-GCM; a dica tem os últimos 4 caracteres e existe só para segredo longo. RLS sem policy: nenhum acesso de `anon` ou `authenticated`, só `service_role`. Nenhum segredo em texto puro |

Contrato: `IntegracoesRepository` em `adapters/contratos.ts`. Tipos em `types/integracoes.ts`; catálogo e cofre no servidor em `servidor/lib/catalogoIntegracoes.ts` e `servidor/lib/cofre.ts`.
