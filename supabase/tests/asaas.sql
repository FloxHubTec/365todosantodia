-- Teste da idempotência de webhooks e da conciliação. Transação com rollback.

begin;

insert into public.asaas_eventos (asaas_event_id, evento, payload, status)
values ('evt_teste_asaas_001', 'PAYMENT_RECEIVED', '{"event":"PAYMENT_RECEIVED","payment":{"id":"pay_1"}}', 'PENDING');

-- Entrega duplicada não cria outro registro.
do $$
begin
  begin
    insert into public.asaas_eventos (asaas_event_id, evento, payload)
    values ('evt_teste_asaas_001', 'PAYMENT_RECEIVED', '{}');
    raise exception 'aceitou evento duplicado';
  exception when unique_violation then
    null;
  end;
end;
$$;

-- Reivindicação atômica devolve o pendente e muda o status.
do $$
declare
  reivindicados integer;
  restantes integer;
begin
  select count(*) into reivindicados from public.reivindicar_evento_asaas();
  if reivindicados <> 1 then
    raise exception 'reivindicou % eventos, esperava 1', reivindicados;
  end if;

  select count(*) into reivindicados from public.reivindicar_evento_asaas();
  if reivindicados <> 0 then
    raise exception 'reivindicou o mesmo evento duas vezes';
  end if;

  select count(*) into restantes from public.asaas_eventos where status = 'PENDING';
  if restantes <> 0 then
    raise exception 'sobrou evento pendente';
  end if;
end;
$$;

insert into public.conciliacao_registros (id_externo, parcela, valor_centavos, situacao_externa)
values ('pay_1', 1, 1000, 'RECEIVED');

do $$
begin
  begin
    insert into public.conciliacao_registros (id_externo, parcela, valor_centavos, situacao_externa)
    values ('pay_1', 1, 2000, 'RECEIVED');
    raise exception 'aceitou parcela duplicada';
  exception when unique_violation then
    null;
  end;
end;
$$;

rollback;
