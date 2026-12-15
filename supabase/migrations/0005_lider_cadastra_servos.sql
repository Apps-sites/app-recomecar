-- =====================================================================
-- Recomeçar Digital — Líder cadastra servos no próprio ministério
-- Administrador: controla tudo e é o único que dá acesso de líder/admin.
-- Líder: aprova servos que escolheram o ministério dele, inclui pessoas
--        já cadastradas, cadastra servos novos, tira servos e muda funções
--        — somente nos ministérios que lidera.
-- Servo: acompanha (sem mudanças aqui).
-- Migração segura: só acrescenta funções e regras; não apaga dados.
-- =====================================================================

-- ---------------------------------------------------------------------
-- O líder inclui e tira servos (nunca líderes) do ministério dele
-- ---------------------------------------------------------------------
drop policy if exists ministerio_membros_lider_incluir on public.ministerio_membros;
create policy ministerio_membros_lider_incluir on public.ministerio_membros for insert to authenticated
  with check (public.lidero(ministerio_id) and not lider);

drop policy if exists ministerio_membros_lider_tirar on public.ministerio_membros;
create policy ministerio_membros_lider_tirar on public.ministerio_membros for delete to authenticated
  using (public.lidero(ministerio_id) and not lider);

-- ---------------------------------------------------------------------
-- Busca de pessoas para incluir no ministério (só nome; mínimo 3 letras)
-- ---------------------------------------------------------------------
create or replace function public.buscar_pessoas_para_ministerio(p_ministerio uuid, p_termo text)
returns table (pessoa_id uuid, nome text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.pode_gerir(p_ministerio) then
    raise exception 'Você não organiza este ministério.';
  end if;
  if char_length(trim(coalesce(p_termo, ''))) < 3 then
    return;
  end if;
  return query
    select p.id, p.nome
      from public.pessoas p
     where p.nome ilike '%' || trim(p_termo) || '%'
       and p.situacao <> 'visitante'
       and not exists (select 1 from public.ministerio_membros mm where mm.ministerio_id = p_ministerio and mm.pessoa_id = p.id)
     order by p.nome
     limit 8;
end $$;

-- ---------------------------------------------------------------------
-- Cadastrar um servo novo direto no ministério
-- (se o e-mail já existir no cadastro da igreja, usa a mesma pessoa)
-- ---------------------------------------------------------------------
create or replace function public.cadastrar_servo(
  p_ministerio uuid, p_nome text, p_whatsapp text, p_email text, p_funcao text
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_pessoa uuid;
  v_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
begin
  if not public.pode_gerir(p_ministerio) then
    raise exception 'Você não organiza este ministério.';
  end if;
  if char_length(trim(coalesce(p_nome, ''))) < 2 then
    raise exception 'Digite o nome do servo.';
  end if;
  if v_email is not null then
    select id into v_pessoa from public.pessoas where email = v_email order by criado_em limit 1;
  end if;
  if v_pessoa is null then
    insert into public.pessoas (nome, whatsapp, email, situacao)
    values (
      left(trim(p_nome), 120),
      nullif(left(regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g'), 20), ''),
      v_email,
      'membro'
    ) returning id into v_pessoa;
    perform public.registrar('pessoas', 'insert', v_pessoa::text,
      jsonb_build_object('depois', jsonb_build_object('nome', trim(p_nome), 'ministerio_id', p_ministerio)));
  end if;
  insert into public.ministerio_membros (ministerio_id, pessoa_id, funcao, lider)
  values (p_ministerio, v_pessoa, nullif(left(trim(coalesce(p_funcao, '')), 40), ''), false)
  on conflict (ministerio_id, pessoa_id) do nothing;
  return v_pessoa;
end $$;

-- ---------------------------------------------------------------------
-- Solicitações que o líder pode atender: contas que escolheram
-- algum ministério dele no cadastro de servos
-- ---------------------------------------------------------------------
create or replace function public.solicitacoes_do_lider()
returns table (perfil_id uuid, nome text, email text, telefone text, foto text, papel text,
               criado_em timestamptz, ministerios uuid[])
language sql stable security definer set search_path = public as $$
  select pf.id, pf.nome, pf.email, pf.telefone, pf.foto, pf.papel, pf.criado_em,
         array(select m from unnest(pf.ministerios_solicitados) m where public.lidero(m))
    from public.perfis pf
   where pf.papel in ('pendente', 'servo', 'acolhimento', 'membro')
     and exists (select 1 from unnest(pf.ministerios_solicitados) m where public.lidero(m))
   order by pf.criado_em desc
$$;

-- O líder aprova o servo nos ministérios que ele lidera.
-- Conta pendente vira "servo"; nunca vira líder nem administrador por aqui.
create or replace function public.aprovar_servo(p_perfil uuid, p_ministerios uuid[])
returns void language plpgsql security definer set search_path = public as $$
declare
  v_perfil public.perfis;
  v_pessoa uuid;
  m uuid;
begin
  select * into v_perfil from public.perfis where id = p_perfil for update;
  if v_perfil.id is null then
    raise exception 'Conta não encontrada.';
  end if;
  if coalesce(cardinality(p_ministerios), 0) = 0 then
    raise exception 'Escolha pelo menos um ministério.';
  end if;
  foreach m in array p_ministerios loop
    if not public.lidero(m) and not public.eh_admin() then
      raise exception 'Você só pode aprovar servos nos ministérios que lidera.';
    end if;
    if not (m = any (v_perfil.ministerios_solicitados)) and not public.eh_admin() then
      raise exception 'Esta pessoa não pediu para servir neste ministério.';
    end if;
  end loop;
  if v_perfil.papel not in ('pendente', 'servo', 'acolhimento', 'membro') then
    raise exception 'Esta conta já tem outro nível de acesso; fale com o administrador.';
  end if;

  if v_perfil.papel in ('pendente', 'membro') then
    update public.perfis set papel = 'servo' where id = p_perfil;
  end if;

  select id into v_pessoa from public.pessoas where perfil_id = p_perfil;
  if v_pessoa is null then
    select id into v_pessoa from public.pessoas
     where perfil_id is null and email = v_perfil.email order by criado_em limit 1;
    if v_pessoa is not null then
      update public.pessoas set perfil_id = p_perfil,
             whatsapp = coalesce(whatsapp, nullif(regexp_replace(coalesce(v_perfil.telefone, ''), '[^0-9]', '', 'g'), ''))
       where id = v_pessoa;
    else
      insert into public.pessoas (nome, email, whatsapp, perfil_id, situacao)
      values (
        coalesce(nullif(v_perfil.nome, ''), split_part(v_perfil.email, '@', 1), 'Sem nome'),
        v_perfil.email,
        nullif(regexp_replace(coalesce(v_perfil.telefone, ''), '[^0-9]', '', 'g'), ''),
        p_perfil, 'membro'
      ) returning id into v_pessoa;
    end if;
  end if;

  insert into public.ministerio_membros (ministerio_id, pessoa_id, lider)
  select x, v_pessoa, false from unnest(p_ministerios) x
  on conflict (ministerio_id, pessoa_id) do nothing;

  update public.perfis
     set ministerios_solicitados = array(select s from unnest(ministerios_solicitados) s where not (s = any (p_ministerios)))
   where id = p_perfil;
end $$;

-- O líder dispensa o pedido para o ministério dele (a conta continua com o administrador)
create or replace function public.dispensar_solicitacao(p_perfil uuid, p_ministerio uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.pode_gerir(p_ministerio) then
    raise exception 'Você não organiza este ministério.';
  end if;
  update public.perfis
     set ministerios_solicitados = array_remove(ministerios_solicitados, p_ministerio)
   where id = p_perfil;
  perform public.registrar('perfis', 'update', p_perfil::text,
    jsonb_build_object('depois', jsonb_build_object('dispensado_do_ministerio', p_ministerio)));
end $$;

revoke execute on function public.buscar_pessoas_para_ministerio(uuid, text), public.cadastrar_servo(uuid, text, text, text, text),
  public.solicitacoes_do_lider(), public.aprovar_servo(uuid, uuid[]), public.dispensar_solicitacao(uuid, uuid) from public, anon;
grant execute on function public.buscar_pessoas_para_ministerio(uuid, text), public.cadastrar_servo(uuid, text, text, text, text),
  public.solicitacoes_do_lider(), public.aprovar_servo(uuid, uuid[]), public.dispensar_solicitacao(uuid, uuid) to authenticated;
