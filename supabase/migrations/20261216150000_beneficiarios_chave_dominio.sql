-- A chave das beneficiárias passa a ser a mesma da interface e das regras do split
-- ('floxhub' e 'casa365'), em vez de um UUID gerado pelo banco. Assim carteira, extrato
-- e o nome da empresa nos saques encontram a linha certa (PD-184).
--
-- Só roda com as duas tabelas vazias: nada é convertido nem apagado. Com dados,
-- a migração recusa e pede análise, porque o UUID pode estar referenciado em saques.
-- Idempotente: depois da primeira execução a coluna já é text e nada acontece.

do $$
begin
  if exists (select 1 from public.beneficiarios) or exists (select 1 from public.saques) then
    raise exception 'beneficiarios ou saques têm dados: converter a chave exige análise';
  end if;

  if (
    select data_type
    from information_schema.columns
    where table_schema = 'public' and table_name = 'beneficiarios' and column_name = 'id'
  ) = 'uuid' then
    alter table public.saques drop constraint if exists saques_beneficiario_id_fkey;
    alter table public.beneficiarios alter column id drop default;
    alter table public.beneficiarios alter column id type text using id::text;
    alter table public.saques alter column beneficiario_id type text using beneficiario_id::text;
    alter table public.saques
      add constraint saques_beneficiario_id_fkey foreign key (beneficiario_id) references public.beneficiarios (id);
  end if;
end;
$$;
