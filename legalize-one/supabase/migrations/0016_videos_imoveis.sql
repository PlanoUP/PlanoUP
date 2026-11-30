-- =====================================================================================
-- Impulsigo Corretor · Fase 2 — vídeos nos anúncios (plano Premium).
--
-- Requer 0015. Idempotente. Os vídeos ficam hospedados no YouTube ou no Vimeo: o banco guarda só
-- o link (property_media.kind = 'video'), sem arquivo no Storage.
-- • Só planos com o recurso "property_videos" (Premium do corretor) cadastram vídeos.
-- • Até "max_videos_per_property" vídeos por imóvel (Premium: 3).
-- • Só links https do YouTube ou do Vimeo; upload de arquivo de vídeo não é aceito.
-- O limite de fotos da 0015 continua igual.
-- Reversão: supabase/rollback/0016_videos_imoveis_down.sql
-- =====================================================================================

create or replace function private.enforce_media_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_ent jsonb;
  v_max int;
  v_count int;
begin
  if new.kind not in ('photo', 'video') then
    return new;
  end if;
  -- Reordenar ou editar um item já existente não conta como item novo.
  if tg_op = 'UPDATE' and old.kind = new.kind and old.property_id = new.property_id
     and (new.kind = 'photo' or old.url is not distinct from new.url) then
    return new;
  end if;
  v_ent := private.plan_entitlements(new.tenant_id);

  if new.kind = 'video' then
    if coalesce((v_ent #>> '{features,property_videos}')::boolean, false) is not true then
      raise exception 'plan_feature_unavailable:property_videos' using errcode = 'P0001';
    end if;
    if new.storage_path is not null or new.url is null or char_length(new.url) > 300
       or new.url !~ '^https://((www|m)\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com|vimeo\.com|player\.vimeo\.com)/[^\s<>"'']+$' then
      raise exception 'invalid_video_url' using errcode = '22023';
    end if;
    if tg_op = 'UPDATE' and old.kind = 'video' and old.property_id = new.property_id then
      return new;
    end if;
    v_max := coalesce(nullif(v_ent #>> '{limits,max_videos_per_property}', '')::int, 0);
  else
    v_max := nullif(v_ent #>> '{limits,max_photos_per_property}', '')::int;
    if v_max is null then
      return new;
    end if;
  end if;

  -- Envios simultâneos do mesmo imóvel entram em fila (o limite não é furado por concorrência).
  perform pg_advisory_xact_lock(hashtext('property_media:' || new.property_id::text));
  select count(*) into v_count
  from public.property_media m
  where m.property_id = new.property_id and m.kind = new.kind and m.id <> new.id;
  if v_count >= v_max then
    raise exception 'plan_limit_reached:max_%_per_property', case when new.kind = 'video' then 'videos' else 'photos' end
      using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function private.enforce_media_plan() from public, anon, authenticated;

drop trigger if exists property_media_plan on public.property_media;
create trigger property_media_plan before insert or update of kind, property_id, url, storage_path on public.property_media
  for each row execute function private.enforce_media_plan();
