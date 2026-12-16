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

O histórico `supabase_migrations.schema_migrations` não foi gravado nessa aplicação. Quando a senha do banco estiver disponível:

```powershell
npx supabase link --project-ref <referencia>
npx supabase migration repair --status applied 20261214120000 20261214120100 20261214120200 20261214120300 20261214120400
```

Assim o CLI reconhece as migrações já aplicadas e `supabase db push` não repete nada.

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
- Semente só em teste. O CLI não executa `seed.sql` em projeto remoto.
