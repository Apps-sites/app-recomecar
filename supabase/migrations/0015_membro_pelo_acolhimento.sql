-- Quem cria cada tipo de conta:
--   administrador: qualquer tipo
--   líder: servos nos ministérios que lidera
--   Acolhimento (líder e servos): membros
--   a própria pessoa: só a conta de membro (em "Criar conta de membro")
create or replace function public.criar_conta(
  p_nome text, p_email text, p_whatsapp text, p_tipo text, p_ministerios uuid[]
) returns text language plpgsql security definer set search_path = public as $$
declare
  v_admin boolean := public.eh_admin();
  v_email text := lower(trim(coalesce(p_email, '')));
  v_nome text := left(trim(coalesce(p_nome, '')), 120);
  v_zap text := nullif(left(regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g'), 20), '');
  v_min uuid[];
  v_papel text;
  v_perfil public.perfis;
  v_pessoa uuid;
  m uuid;
begin
  if auth.uid() is null or not (v_admin or public.eh_lider() or public.eh_equipe()) then
    raise exception 'Somente o administrador, os líderes e o Acolhimento podem criar contas.';
  end if;
  if p_tipo not in ('admin', 'lider', 'servo', 'membro') then
    raise exception 'Tipo de conta inválido.';
  end if;
  if p_tipo in ('admin', 'lider') and not v_admin then
    raise exception 'Somente o administrador cria contas de administrador e de líder.';
  end if;
  -- Conta de membro: administrador ou quem cuida dos visitantes (Acolhimento)
  if p_tipo = 'membro' and not public.eh_equipe() then
    raise exception 'Contas de membro são criadas pelo administrador ou pelo Acolhimento.';
  end if;
  if char_length(v_nome) < 2 then
    raise exception 'Digite o nome da pessoa.';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Confira o e-mail.';
  end if;

  -- Ministérios que existem (o líder só usa os que lidera)
  select coalesce(array_agg(x.id order by x.ordem), '{}') into v_min
    from public.ministerios x where x.id = any (coalesce(p_ministerios, '{}'));
  if p_tipo = 'membro' then
    v_min := '{}';
  end if;
  if p_tipo in ('servo', 'lider') and cardinality(v_min) = 0 then
    raise exception 'Escolha o ministério.';
  end if;
  foreach m in array v_min loop
    if not v_admin and not public.lidero(m) then
      raise exception 'Você só pode cadastrar servos nos ministérios que lidera.';
    end if;
  end loop;

  v_papel := case p_tipo when 'admin' then 'admin' when 'membro' then 'membro' else 'servo' end;

  -- Já tem conta?
  select * into v_perfil from public.perfis where email = v_email;
  if v_perfil.id is not null and not v_admin then
    if v_perfil.papel not in ('membro', 'servo') then
      raise exception 'Esta pessoa já tem outro tipo de conta. Fale com o administrador.';
    end if;
    if p_tipo = 'membro' then
      raise exception 'Esta pessoa já tem conta no app.';
    end if;
  end if;

  -- Cadastro da pessoa (liga ao que já existe com o mesmo e-mail)
  if v_perfil.id is not null then
    select id into v_pessoa from public.pessoas where perfil_id = v_perfil.id;
  end if;
  if v_pessoa is null then
    select id into v_pessoa from public.pessoas where email = v_email order by criado_em limit 1;
  end if;
  if v_pessoa is null then
    insert into public.pessoas (nome, email, whatsapp, situacao, perfil_id)
    values (v_nome, v_email, v_zap, case when cardinality(v_min) > 0 then 'servo' else 'membro' end, v_perfil.id)
    returning id into v_pessoa;
  else
    update public.pessoas
       set whatsapp = coalesce(whatsapp, v_zap),
           email = coalesce(email, v_email),
           situacao = case when situacao = 'visitante' then 'membro' else situacao end,
           perfil_id = coalesce(perfil_id, v_perfil.id)
     where id = v_pessoa;
  end if;

  insert into public.ministerio_membros (ministerio_id, pessoa_id, lider)
  select x, v_pessoa, p_tipo = 'lider' from unnest(v_min) x
  on conflict (ministerio_id, pessoa_id) do update
     set lider = public.ministerio_membros.lider or excluded.lider;

  if v_perfil.id is not null then
    -- Conta que já existia: o administrador define o tipo; o líder só promove a servo
    if v_admin then
      update public.perfis set papel = v_papel, ministerios_solicitados = '{}' where id = v_perfil.id;
    end if;
    return 'atualizada';
  end if;

  insert into public.convites (email, papel, nome, criado_por)
  values (v_email, v_papel, v_nome, auth.uid())
  on conflict (email) do update
     set papel = case
                   when public.convites.papel = 'admin' and not v_admin then 'admin'
                   when public.convites.papel = 'servo' and excluded.papel = 'membro' then 'servo'
                   else excluded.papel
                 end,
         nome = excluded.nome;
  return 'nova';
end $$;

revoke execute on function public.criar_conta(text, text, text, text, uuid[]) from public, anon;
grant execute on function public.criar_conta(text, text, text, text, uuid[]) to authenticated;
