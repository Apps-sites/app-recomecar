-- =====================================================================
-- Quatro tipos de conta: Administrador, Líder de ministério, Servo e Membro.
-- (Secretaria e Acolhimento deixam de existir.)
--
--   admin  faz tudo: cria contas de qualquer tipo, painel, pessoas...
--   líder  é um servo com a estrela no ministério: escalas, avisos e
--          contas de servos e membros do próprio ministério
--   servo  só acompanha escalas e avisos
--   membro só a área do membro
--
-- Ninguém cria a própria conta: o administrador (ou o líder, para servos
-- e membros) cadastra o e-mail, e a pessoa entra com esse e-mail pelo
-- Google ou criando uma senha no "Primeiro acesso". E-mail que a igreja
-- não cadastrou não consegue criar conta.
-- =====================================================================

-- Contas antigas de secretaria ou acolhimento viram servo
alter table public.perfis drop constraint if exists perfis_papel_check;
update public.perfis set papel = 'servo' where papel in ('secretaria', 'acolhimento');
alter table public.perfis add constraint perfis_papel_check
  check (papel in ('admin', 'servo', 'membro', 'pendente', 'recusado'));

alter table public.convites drop constraint if exists convites_papel_check;
update public.convites set papel = 'servo' where papel in ('secretaria', 'acolhimento');
alter table public.convites add constraint convites_papel_check
  check (papel in ('admin', 'servo', 'membro'));
alter table public.convites add column if not exists nome text check (char_length(nome) <= 120);
alter table public.convites add column if not exists criado_por uuid references public.perfis(id) on delete set null;

-- ---------------------------------------------------------------------
-- Quem é quem
-- ---------------------------------------------------------------------
create or replace function public.eh_autorizado()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel() in ('admin', 'servo', 'membro'), false)
$$;

-- Visitantes: só o administrador
create or replace function public.eh_equipe()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel() = 'admin', false)
$$;

-- Administração (pessoas, ministérios, todas as escalas...): só o administrador
create or replace function public.eh_secretaria()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel() = 'admin', false)
$$;

create or replace function public.acesso_equipe()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel() in ('admin', 'servo'), false) or public.eh_lider()
$$;

-- ---------------------------------------------------------------------
-- Entrar no ministério faz a conta virar servo; sair de todos, membro
-- ---------------------------------------------------------------------
create or replace function public.papel_pelo_ministerio()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_pessoa uuid := coalesce(new.pessoa_id, old.pessoa_id);
  v_perfil uuid;
begin
  select perfil_id into v_perfil from public.pessoas where id = v_pessoa;
  if v_perfil is null then
    return null;
  end if;
  if tg_op = 'INSERT' then
    update public.perfis set papel = 'servo' where id = v_perfil and papel in ('membro', 'pendente');
  elsif not exists (select 1 from public.ministerio_membros where pessoa_id = v_pessoa) then
    update public.perfis set papel = 'membro' where id = v_perfil and papel = 'servo';
  end if;
  return null;
end $$;

drop trigger if exists papel_pelo_ministerio on public.ministerio_membros;
create trigger papel_pelo_ministerio
  after insert or delete on public.ministerio_membros
  for each row execute function public.papel_pelo_ministerio();

-- ---------------------------------------------------------------------
-- Nova conta: só com e-mail cadastrado pela igreja
-- ---------------------------------------------------------------------
create or replace function public.novo_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(new.email);
  v_convite public.convites;
  v_pessoa uuid;
  v_papel text;
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  perform pg_advisory_xact_lock(7311);
  select * into v_convite from public.convites where email = v_email;
  select id into v_pessoa from public.pessoas
   where email = v_email and situacao <> 'visitante' and perfil_id is null
   order by criado_em limit 1;

  if v_convite.email is not null then
    v_papel := v_convite.papel;
  elsif v_pessoa is not null then
    v_papel := 'membro';
  else
    raise exception 'conta_nao_cadastrada: este e-mail não foi cadastrado pela igreja';
  end if;
  if v_papel = 'membro' and v_pessoa is not null
     and exists (select 1 from public.ministerio_membros where pessoa_id = v_pessoa) then
    v_papel := 'servo';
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
    update public.pessoas set perfil_id = new.id where id = v_pessoa;
  end if;
  delete from public.convites where email = v_email;
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Criar conta: administrador (qualquer tipo) ou líder (servo e membro)
--   p_tipo: 'admin' | 'lider' | 'servo' | 'membro'
--   p_ministerios: onde vai servir (servo) ou liderar (líder)
-- Retorna 'nova' (a pessoa ainda vai entrar) ou 'atualizada' (já tinha conta)
-- ---------------------------------------------------------------------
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
  if auth.uid() is null or not (v_admin or public.eh_lider()) then
    raise exception 'Somente o administrador ou um líder pode criar contas.';
  end if;
  if p_tipo not in ('admin', 'lider', 'servo', 'membro') then
    raise exception 'Tipo de conta inválido.';
  end if;
  if p_tipo in ('admin', 'lider') and not v_admin then
    raise exception 'Somente o administrador cria contas de administrador e de líder.';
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

-- ---------------------------------------------------------------------
-- Ajustes nas funções que citavam secretaria e acolhimento
-- ---------------------------------------------------------------------
create or replace function public.definir_acesso(p_perfil uuid, p_papel text, p_ministerios uuid[], p_lider_de uuid[])
returns void language plpgsql security definer set search_path = public as $$
declare
  v_perfil public.perfis;
  v_pessoa uuid;
  v_min uuid[] := coalesce(p_ministerios, '{}');
  v_lider uuid[] := coalesce(p_lider_de, '{}');
begin
  if not public.eh_admin() then
    raise exception 'Somente o administrador pode aprovar e definir acessos.';
  end if;
  if p_papel not in ('admin', 'servo', 'membro', 'recusado') then
    raise exception 'Nível de acesso inválido.';
  end if;
  if p_perfil = auth.uid() and p_papel <> 'admin' then
    raise exception 'Você não pode tirar o seu próprio acesso de administrador.';
  end if;
  select * into v_perfil from public.perfis where id = p_perfil for update;
  if v_perfil.id is null then
    raise exception 'Conta não encontrada.';
  end if;

  if p_papel = 'recusado' then
    update public.perfis set papel = 'recusado' where id = p_perfil;
    return;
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

  -- Membro não fica em ministério; quem é líder também serve no ministério
  if p_papel = 'membro' then
    v_min := '{}';
    v_lider := '{}';
  end if;
  v_min := array(select distinct unnest(v_min || v_lider));
  delete from public.ministerio_membros
   where pessoa_id = v_pessoa and not (ministerio_id = any (v_min));
  insert into public.ministerio_membros (ministerio_id, pessoa_id, lider)
  select m.id, v_pessoa, m.id = any (v_lider)
    from public.ministerios m where m.id = any (v_min)
  on conflict (ministerio_id, pessoa_id) do update set lider = excluded.lider;

  -- O papel escolhido vale no fim (depois dos gatilhos dos ministérios)
  update public.perfis set papel = p_papel, ministerios_solicitados = '{}' where id = p_perfil;
end $$;

create or replace function public.pedir_para_servir(p_ministerios uuid[])
returns void language plpgsql security definer set search_path = public as $$
declare
  v_papel text := public.meu_papel();
  v_novos uuid[];
begin
  if auth.uid() is null or v_papel not in ('membro', 'servo') then
    raise exception 'Esta conta não pode fazer este pedido.';
  end if;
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

create or replace function public.solicitacoes_do_lider()
returns table (perfil_id uuid, nome text, email text, telefone text, foto text, papel text, criado_em timestamptz, ministerios uuid[])
language sql stable security definer set search_path = public as $$
  select pf.id, pf.nome, pf.email, pf.telefone, pf.foto, pf.papel, pf.criado_em,
         array(select m from unnest(pf.ministerios_solicitados) m where public.lidero(m))
    from public.perfis pf
   where pf.papel in ('pendente', 'servo', 'membro')
     and exists (select 1 from unnest(pf.ministerios_solicitados) m where public.lidero(m))
   order by pf.criado_em desc
$$;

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
  if v_perfil.papel not in ('pendente', 'servo', 'membro') then
    raise exception 'Esta conta já tem outro nível de acesso; fale com o administrador.';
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
     set papel = case when papel in ('pendente', 'membro') then 'servo' else papel end,
         ministerios_solicitados = array(select s from unnest(ministerios_solicitados) s where not (s = any (p_ministerios)))
   where id = p_perfil;
end $$;
