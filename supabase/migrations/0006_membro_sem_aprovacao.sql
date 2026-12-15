-- =====================================================================
-- Conta de membro não precisa de autorização.
-- Quem cria conta (e confirma o e-mail) já entra como membro.
-- Só a área da equipe precisa de aprovação: o pedido para servir fica em
-- perfis.ministerios_solicitados até um líder ou o administrador aprovar.
-- Líder e administrador continuam vindo só de convite ou do administrador.
-- =====================================================================

create or replace function public.novo_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_papel text;
  v_min uuid[] := '{}';
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  perform pg_advisory_xact_lock(7311);
  -- O papel vem só do convite; sem convite, a pessoa é membro
  select papel into v_papel from public.convites where email = lower(new.email);
  if v_papel is null then
    v_papel := 'membro';
  end if;
  -- Ministérios em que quer servir (só os que existem de verdade)
  if jsonb_typeof(v_meta -> 'ministerios') = 'array' then
    select coalesce(array_agg(m.id order by m.ordem), '{}') into v_min
      from public.ministerios m
     where m.id::text in (select jsonb_array_elements_text(v_meta -> 'ministerios'));
  end if;
  insert into public.perfis (id, nome, email, papel, telefone, ministerios_solicitados)
  values (
    new.id,
    left(coalesce(
      nullif(v_meta ->> 'nome', ''),
      nullif(v_meta ->> 'full_name', ''),
      nullif(v_meta ->> 'name', ''),
      ''
    ), 120),
    lower(new.email),
    v_papel,
    nullif(left(regexp_replace(coalesce(v_meta ->> 'telefone', ''), '[^0-9+() -]', '', 'g'), 20), ''),
    v_min
  );
  delete from public.convites where email = lower(new.email);
  return new;
end $$;

-- Contas que ainda estavam esperando viram membro (continuam com o pedido para servir)
update public.perfis set papel = 'membro' where papel = 'pendente';

-- ---------------------------------------------------------------------
-- Membro (ou servo) pede para servir em ministérios
-- ---------------------------------------------------------------------
create or replace function public.pedir_para_servir(p_ministerios uuid[])
returns void language plpgsql security definer set search_path = public as $$
declare
  v_papel text := public.meu_papel();
  v_novos uuid[];
begin
  if auth.uid() is null or v_papel not in ('membro', 'servo', 'acolhimento') then
    raise exception 'Esta conta não pode fazer este pedido.';
  end if;
  -- Só ministérios que existem e em que a pessoa ainda não serve
  select coalesce(array_agg(m.id order by m.ordem), '{}') into v_novos
    from public.ministerios m
   where m.id = any (coalesce(p_ministerios, '{}'))
     and not exists (
       select 1 from public.ministerio_membros mm
        where mm.ministerio_id = m.id and mm.pessoa_id = public.minha_pessoa()
     );
  if array_length(v_novos, 1) is null then
    raise exception 'Escolha pelo menos um ministério em que você ainda não serve.';
  end if;
  update public.perfis
     set ministerios_solicitados = (
       select coalesce(array_agg(distinct x), '{}') from unnest(ministerios_solicitados || v_novos) x
     )
   where id = auth.uid();
end $$;

revoke execute on function public.pedir_para_servir(uuid[]) from public, anon;
grant execute on function public.pedir_para_servir(uuid[]) to authenticated;
