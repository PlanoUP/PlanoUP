-- =====================================================================================
-- Reversão da 0016 (vídeos). Volta a regra de mídia da 0015 (só limite de fotos).
-- Vídeos já cadastrados continuam salvos; para escondê-los, apague as linhas kind = 'video'
-- de property_media (opcional, operação manual).
-- =====================================================================================
create or replace function private.enforce_media_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_max int;
  v_count int;
begin
  if new.kind <> 'photo' then
    return new;
  end if;
  -- Reordenar, trocar a capa ou editar a legenda de uma foto não conta como foto nova.
  if tg_op = 'UPDATE' and old.kind = 'photo' and old.property_id = new.property_id then
    return new;
  end if;
  v_max := nullif(private.plan_entitlements(new.tenant_id) #>> '{limits,max_photos_per_property}', '')::int;
  if v_max is null then
    return new;
  end if;
  -- Envios simultâneos do mesmo imóvel entram em fila (o limite não é furado por concorrência).
  perform pg_advisory_xact_lock(hashtext('property_media:' || new.property_id::text));
  select count(*) into v_count
  from public.property_media m
  where m.property_id = new.property_id and m.kind = 'photo' and m.id <> new.id;
  if v_count >= v_max then
    raise exception 'plan_limit_reached:max_photos_per_property' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function private.enforce_media_plan() from public, anon, authenticated;

drop trigger if exists property_media_plan on public.property_media;
create trigger property_media_plan before insert or update of kind, property_id on public.property_media
  for each row execute function private.enforce_media_plan();

