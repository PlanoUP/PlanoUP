-- Reversão da 0020: platform_list_tenants volta sem o campo profileSlug (como na 0018).
-- Rodar manualmente no SQL Editor do Supabase só se for preciso desfazer a 0020.

create or replace function public.platform_list_tenants()
 returns jsonb
 language plpgsql
 stable security definer
 set search_path to ''
as $function$
begin
  perform private.require_platform_admin();
  return coalesce((
    select jsonb_agg(row_data order by row_data ->> 'name')
    from (
      select jsonb_build_object(
        'id', t.id,
        'slug', t.slug,
        'name', t.name,
        'status', t.status,
        'plan', t.plan_code,
        'kind', t.kind,
        'createdAt', t.created_at,
        'members', (select count(*) from public.tenant_members m where m.tenant_id = t.id),
        'properties', (select count(*) from public.properties p where p.tenant_id = t.id and p.status <> 'archived'),
        'published', (select count(*) from public.properties p where p.tenant_id = t.id and p.status = 'published'),
        'leads30d', (select count(*) from public.leads l where l.tenant_id = t.id and l.created_at > now() - interval '30 days'),
        'owner', (
          select jsonb_build_object('name', coalesce(pr.full_name, u.email), 'email', u.email)
          from public.tenant_members m
          join auth.users u on u.id = m.user_id
          left join public.profiles pr on pr.id = m.user_id
          where m.tenant_id = t.id and m.role = 'owner'
          order by m.created_at limit 1),
        'domains', coalesce((
          select jsonb_agg(d.hostname order by d.is_primary desc, d.created_at)
          from public.tenant_domains d where d.tenant_id = t.id), '[]'::jsonb),
        'subscription', (
          select jsonb_build_object(
            'status', s.status, 'periodEnd', s.current_period_end, 'monthly', coalesce(s.monthly_amount, pl.monthly_fee),
            'setup', coalesce(s.setup_amount, pl.setup_fee), 'startedAt', s.started_at, 'graceDays', s.grace_days,
            'overdue', private.subscription_overdue(s.status::text, s.current_period_end, s.grace_days::integer))
          from public.subscriptions s left join public.plans pl on pl.code = t.plan_code
          where s.tenant_id = t.id)
      ) as row_data
      from public.tenants t
    ) r
  ), '[]'::jsonb);
end $function$;
