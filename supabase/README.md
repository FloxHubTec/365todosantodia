# Banco de dados (Supabase)

Esquema Postgres da Fase 2, com RLS desde a primeira migração. Modelo conceitual em [MODELO_DE_DADOS.md](../docs/MODELO_DE_DADOS.md).

## Estrutura

```
migrations/          migrações versionadas, na ordem do nome
  20261214120000_fundacao.sql
  20261214120100_identidade.sql
  20261214120200_assinatura_planos.sql
  20261214120300_catalogo.sql
  20261214120400_rls.sql
seed.sql             semente de desenvolvimento e teste (nunca em produção)
tests/rls.sql        teste de RLS, roda em transação com rollback
tipos-banco.ts       tipos gerados do banco
```

## Como foi aplicado

O projeto Supabase de teste recebeu as migrações em 14/12/2026 pela API de gerenciamento, porque esta máquina não tem Docker nem a senha do banco. O SQL foi antes executado inteiro numa transação com rollback, sem gravar nada.

Em 16/12/2026 as migrações pendentes foram aplicadas à produção pela API de gerenciamento, cada uma antes executada inteira numa transação com rollback. No mesmo dia, o histórico `supabase_migrations.schema_migrations` foi criado com as 26 versões de `migrations/`, depois de conferir o esquema real, e `tipos-banco.ts` foi regenerado pela API do Supabase. A 27ª versão (`planos_versoes`, PD-187) foi ensaiada e aplicada do mesmo modo no mesmo dia. A 28ª (`saque_aprovacao`, PD-163) também foi ensaiada e aplicada em 17/12/2026: acrescenta `aprovado_por` em `saques`. A 29ª (`modulos_desativados_leitura`, PD-168) libera a leitura da lista de módulos desligados para contas autenticadas. A 30ª (`usuario_ultimo_acesso`, PD-139) criou a coluna `usuarios.ultimo_acesso`, prevista na migração de identidade mas ausente na produção.

O CLI ainda precisa da senha do banco para operar (`migration list`, `db push`). Com ela:

```powershell
npx supabase link --project-ref <referencia>
npx supabase migration list
```

Em 21/12/2026, as 8 versões locais que faltavam no histórico (`documento_pagador` a `evangelho_assinatura`) foram conferidas no esquema real e só registradas em `schema_migrations`, porque já estavam aplicadas (38 versões). No mesmo dia, `pg_cron` e `pg_net` foram habilitados: o job `365-processar-fila` (`*/15 * * * *`) chama `POST /api/automacoes/processar` a cada 15 minutos, com a URL e o token guardados no Vault (`servidor_url`, `servico_agendador_token`).

## Teste de RLS

O teste cria identidades, assinantes, pagamentos e conteúdos dentro de uma transação, troca de papel (`anon`, `authenticated`) e verifica o que cada um vê. Termina com rollback: nada fica no banco.

Em ambiente local com Docker: `supabase test db`.
Sem Docker, enviar `tests/rls.sql` inteiro pela API de gerenciamento. Retorno HTTP 201 significa que todas as verificações passaram; uma regra violada retorna erro com a mensagem.

## Tipos

`tipos-banco.ts` é gerado pelo CLI:

```powershell
npx supabase gen types typescript --remote <referencia> > tipos-banco.ts
```

O arquivo é a verdade do banco. Os adaptadores convertem para os tipos de domínio de `src/types`:

| Banco | `src/types` | Conversão no adaptador |
|---|---|---|
| `autores.bio` | `Autor.apresentacao` | renomear |
| `conteudo_categorias_secundarias` | `Conteudo.categoriasSecundarias` | juntar ids |
| `conteudo_planos` | `Conteudo.planosAutorizados` | juntar ids |
| `conteudo_materiais` | `Conteudo.materiais` | juntar ids |
| `legendas` | `Conteudo.legendas` | juntar por mídia |
| `jornada_modulos`, `jornada_etapas`, `etapa_conteudos`, `jornada_planos`, `etapa_planos` | `Jornada.modulos`, `Jornada.etapas`, `Jornada.planosAutorizados` | montar a árvore |
| `roteiro jsonb` | `EtapaRoteiro[]` | validar o formato |
| `pratica text` | `TipoPratica` | restringir aos valores conhecidos |
| `midias` | `ArquivoMidia` | `local` não existe no banco, é da Fase 1 |

## Regras

- Nenhuma credencial neste repositório. Chaves em `.env` e `servidor/.env.local`, ambos ignorados.
- `service_role` só no servidor. O navegador usa a chave pública e RLS.
- Diário, humor, gratidão e respostas de exercícios nunca terão política de leitura para administração.
- Semente só em teste. O CLI não executa `seed.sql` em projeto remoto. Em 16/12/2026 a semente e as contas de teste que estavam na produção foram removidas (backup fora do repositório); o arquivo continua servindo ao banco local.
