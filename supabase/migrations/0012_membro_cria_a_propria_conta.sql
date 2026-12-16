-- Qualquer pessoa pode criar a própria conta, mas só como MEMBRO
-- (área do membro). Administrador, líder e servo continuam vindo só do
-- convite criado pelo administrador ou pelo líder.
create or replace function public.novo_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(new.email);
  v_convite public.convites;
  v_pessoa uuid;
  v_papel text := 'membro';
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  perform pg_advisory_xact_lock(7311);
  select * into v_convite from public.convites where email = v_email;
  if v_convite.email is not null then
    v_papel := v_convite.papel;
    select id into v_pessoa from public.pessoas
     where email = v_email and perfil_id is null
     order by criado_em limit 1;
    if v_papel = 'membro' and v_pessoa is not null
       and exists (select 1 from public.ministerio_membros where pessoa_id = v_pessoa) then
      v_papel := 'servo';
    end if;
  end if;

  insert into public.perfis (id, nome, email, papel, telefone)
  values (
    new.id,
    left(coalesce(
      nullif(v_meta ->> 'nome', ''),
      nullif(v_meta ->> 'full_name', ''),
      nullif(v_meta ->> 'name', ''),
      v_convite.nome,
      ''
    ), 120),
    v_email,
    v_papel,
    nullif(left(regexp_replace(coalesce(v_meta ->> 'telefone', ''), '[^0-9+() -]', '', 'g'), 20), '')
  );
  if v_pessoa is not null then
    update public.pessoas set perfil_id = new.id, situacao = case when situacao = 'visitante' then 'membro' else situacao end
     where id = v_pessoa;
  end if;
  delete from public.convites where email = v_email;
  return new;
end $$;
