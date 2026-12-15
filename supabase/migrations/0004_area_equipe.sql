-- =====================================================================
-- Recomeçar Digital — Reformulação da Área da equipe
-- Níveis de acesso (administrador, líder, servo), cadastro de servos,
-- aprovação, escalas, comunicados, agenda da equipe, pedidos dos líderes
-- e registro de alterações administrativas.
-- Migração segura: só acrescenta colunas, tabelas e regras; não apaga dados.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Novo papel: servo (acesso à área da equipe, sem funções administrativas)
-- Líder continua sendo quem está marcado como líder em um ministério.
-- ---------------------------------------------------------------------
alter table public.perfis drop constraint if exists perfis_papel_check;
alter table public.perfis add constraint perfis_papel_check
  check (papel in ('admin', 'secretaria', 'acolhimento', 'servo', 'membro', 'pendente', 'recusado'));

alter table public.convites drop constraint if exists convites_papel_check;
alter table public.convites add constraint convites_papel_check
  check (papel in ('admin', 'secretaria', 'acolhimento', 'servo', 'membro'));

-- Dados do cadastro de servos
alter table public.perfis add column if not exists telefone text check (char_length(telefone) <= 20);
alter table public.perfis add column if not exists foto text
  check (foto is null or (foto like 'data:image/%' and char_length(foto) <= 200000));
alter table public.perfis add column if not exists ministerios_solicitados uuid[] not null default '{}';

create or replace function public.eh_autorizado()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel() in ('admin', 'secretaria', 'acolhimento', 'servo', 'membro'), false)
$$;

-- Ministério de homens (citado na lista da igreja)
insert into public.ministerios (ordem, icone, nome, descricao, funcoes) values
  (14, '🛡️', 'Homens', 'Encontros, oração e discipulado entre os irmãos.', array['Coordenação', 'Participante'])
on conflict (nome) do nothing;

-- ---------------------------------------------------------------------
-- Funções de apoio
-- ---------------------------------------------------------------------
create or replace function public.sirvo_em(p_ministerio uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.ministerio_membros
     where ministerio_id = p_ministerio and pessoa_id = public.minha_pessoa()
  )
$$;

create or replace function public.eh_lider()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ministerio_membros where lider and pessoa_id = public.minha_pessoa())
$$;

-- Pode organizar este ministério (administração ou líder dele)
create or replace function public.pode_gerir(p_ministerio uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.eh_secretaria() or public.lidero(p_ministerio)
$$;

-- Entra na área da equipe
create or replace function public.acesso_equipe()
returns boolean language sql stable security definer set search_path = public as $$
  select public.eh_secretaria()
      or coalesce(public.meu_papel() in ('acolhimento', 'servo'), false)
      or public.eh_lider()
$$;

-- ---------------------------------------------------------------------
-- Cadastro: telefone e ministérios vêm do formulário de servos.
-- O papel vem SOMENTE do convite; sem convite, a conta fica pendente.
-- (Não existe mais "o primeiro a se cadastrar vira administrador":
--  o convite do administrador já está guardado.)
-- ---------------------------------------------------------------------
create or replace function public.novo_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_papel text;
  v_min uuid[] := '{}';
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  perform pg_advisory_xact_lock(7311);
  select papel into v_papel from public.convites where email = lower(new.email);
  if v_papel is null then
    v_papel := 'pendente';
  end if;
  -- Só aceita ministérios que existem de verdade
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

-- ---------------------------------------------------------------------
-- O próprio usuário cuida do nome, telefone e foto (nunca do papel)
-- ---------------------------------------------------------------------
create or replace function public.atualizar_meu_perfil(p_nome text, p_telefone text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Entre no app primeiro.';
  end if;
  if char_length(trim(coalesce(p_nome, ''))) < 2 then
    raise exception 'Digite o seu nome.';
  end if;
  update public.perfis
     set nome = left(trim(p_nome), 120),
         telefone = nullif(left(regexp_replace(coalesce(p_telefone, ''), '[^0-9+() -]', '', 'g'), 20), '')
   where id = auth.uid();
  update public.pessoas
     set nome = left(trim(p_nome), 120),
         whatsapp = coalesce(nullif(left(regexp_replace(coalesce(p_telefone, ''), '[^0-9]', '', 'g'), 20), ''), whatsapp)
   where perfil_id = auth.uid();
end $$;

create or replace function public.definir_minha_foto(p_foto text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Entre no app primeiro.';
  end if;
  if p_foto is not null and (p_foto not like 'data:image/%' or char_length(p_foto) > 200000) then
    raise exception 'Foto inválida ou muito grande.';
  end if;
  update public.perfis set foto = p_foto where id = auth.uid();
end $$;

-- ---------------------------------------------------------------------
-- Registro de alterações administrativas
-- ---------------------------------------------------------------------
create table if not exists public.auditoria (
  id          bigserial primary key,
  quando      timestamptz not null default now(),
  autor_id    uuid,
  autor_nome  text,
  tabela      text not null,
  acao        text not null,
  registro    text,
  detalhes    jsonb
);

create index if not exists auditoria_quando_idx on public.auditoria (quando desc);

create or replace function public.nome_de(p_perfil uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select nome from public.pessoas where perfil_id = p_perfil limit 1),
    (select nullif(nome, '') from public.perfis where id = p_perfil),
    (select email from public.perfis where id = p_perfil)
  )
$$;

create or replace function public.registrar(p_tabela text, p_acao text, p_registro text, p_detalhes jsonb)
returns void language sql security definer set search_path = public as $$
  insert into public.auditoria (autor_id, autor_nome, tabela, acao, registro, detalhes)
  values (auth.uid(), public.nome_de(auth.uid()), p_tabela, p_acao, p_registro, p_detalhes)
$$;
revoke execute on function public.registrar(text, text, text, jsonb) from public, anon, authenticated;

create or replace function public.auditar()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_antes jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) - 'foto' end;
  v_depois jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) - 'foto' end;
  v jsonb := coalesce(v_depois, v_antes);
begin
  perform public.registrar(
    tg_table_name,
    lower(tg_op),
    coalesce(v ->> 'id', v ->> 'email', concat_ws(':', v ->> 'ministerio_id', v ->> 'escala_id', v ->> 'pessoa_id')),
    jsonb_strip_nulls(jsonb_build_object('antes', v_antes, 'depois', v_depois))
  );
  return null;
end $$;

-- ---------------------------------------------------------------------
-- Aprovação e permissões: só o administrador.
-- Define o papel e, de uma vez, os ministérios e as lideranças da pessoa.
-- ---------------------------------------------------------------------
create or replace function public.definir_acesso(
  p_perfil uuid, p_papel text, p_ministerios uuid[], p_lider_de uuid[]
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_perfil public.perfis;
  v_pessoa uuid;
  v_min uuid[] := coalesce(p_ministerios, '{}');
  v_lider uuid[] := coalesce(p_lider_de, '{}');
begin
  if not public.eh_admin() then
    raise exception 'Somente o administrador pode aprovar e definir acessos.';
  end if;
  if p_papel not in ('admin', 'secretaria', 'acolhimento', 'servo', 'membro', 'recusado') then
    raise exception 'Nível de acesso inválido.';
  end if;
  if p_perfil = auth.uid() and p_papel <> 'admin' then
    raise exception 'Você não pode tirar o seu próprio acesso de administrador.';
  end if;
  select * into v_perfil from public.perfis where id = p_perfil for update;
  if v_perfil.id is null then
    raise exception 'Conta não encontrada.';
  end if;

  update public.perfis set papel = p_papel where id = p_perfil;
  if p_papel = 'recusado' then
    return;
  end if;

  -- Liga (ou cria) o cadastro da pessoa
  select id into v_pessoa from public.pessoas where perfil_id = p_perfil;
  if v_pessoa is null then
    select id into v_pessoa from public.pessoas
     where perfil_id is null and email = v_perfil.email order by criado_em limit 1;
    if v_pessoa is not null then
      update public.pessoas set perfil_id = p_perfil,
             whatsapp = coalesce(whatsapp, regexp_replace(coalesce(v_perfil.telefone, ''), '[^0-9]', '', 'g'))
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

  -- Ministérios: quem é líder também serve no ministério
  v_min := array(select distinct unnest(v_min || v_lider));
  delete from public.ministerio_membros
   where pessoa_id = v_pessoa and not (ministerio_id = any (v_min));
  insert into public.ministerio_membros (ministerio_id, pessoa_id, lider)
  select m.id, v_pessoa, m.id = any (v_lider)
    from public.ministerios m where m.id = any (v_min)
  on conflict (ministerio_id, pessoa_id) do update set lider = excluded.lider;

  update public.perfis set ministerios_solicitados = '{}' where id = p_perfil;
end $$;

-- ---------------------------------------------------------------------
-- Integrantes dos ministérios que eu posso ver (nome, função e foto),
-- para montar as escalas e a página "Meus ministérios".
-- ---------------------------------------------------------------------
create or replace function public.integrantes_visiveis()
returns table (ministerio_id uuid, pessoa_id uuid, nome text, funcao text, lider boolean, foto text)
language sql stable security definer set search_path = public as $$
  select mm.ministerio_id, p.id, p.nome, mm.funcao, mm.lider, pf.foto
    from public.ministerio_membros mm
    join public.pessoas p on p.id = mm.pessoa_id
    left join public.perfis pf on pf.id = p.perfil_id
   where public.eh_autorizado()
     and (public.eh_secretaria() or public.sirvo_em(mm.ministerio_id))
   order by p.nome
$$;

-- ---------------------------------------------------------------------
-- Escalas
-- ---------------------------------------------------------------------
create table if not exists public.escalas (
  id             uuid primary key default gen_random_uuid(),
  ministerio_id  uuid not null references public.ministerios (id) on delete cascade,
  titulo         text not null default 'Culto' check (char_length(titulo) between 2 and 80),
  data           date not null,
  hora           time not null,
  local          text not null default 'Templo' check (char_length(local) between 1 and 80),
  observacoes    text check (char_length(observacoes) <= 500),
  criado_por     uuid references public.perfis (id) on delete set null default auth.uid(),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create index if not exists escalas_data_idx on public.escalas (data, hora);
create index if not exists escalas_ministerio_idx on public.escalas (ministerio_id, data);

create table if not exists public.escala_integrantes (
  escala_id      uuid not null references public.escalas (id) on delete cascade,
  pessoa_id      uuid not null references public.pessoas (id) on delete cascade,
  funcao         text check (char_length(funcao) <= 40),
  status         text not null default 'pendente' check (status in ('pendente', 'confirmado', 'indisponivel')),
  motivo         text check (char_length(motivo) <= 200),
  respondido_em  timestamptz,
  alterada       boolean not null default false,
  primary key (escala_id, pessoa_id)
);

create index if not exists escala_integrantes_pessoa_idx on public.escala_integrantes (pessoa_id);

create or replace function public.ministerio_da_escala(p_escala uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select ministerio_id from public.escalas where id = p_escala
$$;

-- Só escala quem serve no ministério
create or replace function public.validar_integrante()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.ministerio_membros mm
     where mm.pessoa_id = new.pessoa_id
       and mm.ministerio_id = (select ministerio_id from public.escalas where id = new.escala_id)
  ) then
    raise exception 'Esta pessoa não serve neste ministério.';
  end if;
  return new;
end $$;

drop trigger if exists validar_integrante on public.escala_integrantes;
create trigger validar_integrante
  before insert or update of pessoa_id, escala_id on public.escala_integrantes
  for each row execute function public.validar_integrante();

-- O servo só responde (confirma ou avisa indisponibilidade);
-- quem organiza muda a função e os escalados.
-- (sem security definer: precisa saber quem está alterando)
create or replace function public.proteger_integrante()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') and not public.pode_gerir(public.ministerio_da_escala(old.escala_id)) then
    new.escala_id := old.escala_id;
    new.pessoa_id := old.pessoa_id;
    new.funcao := old.funcao;
  end if;
  -- Resposta dada pelo app (não pela mudança automática de data/horário)
  if current_user in ('authenticated', 'anon')
     and (new.status is distinct from old.status or new.motivo is distinct from old.motivo) then
    new.respondido_em := now();
    new.alterada := false;
    if new.status <> 'indisponivel' then
      new.motivo := null;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists proteger_integrante on public.escala_integrantes;
create trigger proteger_integrante
  before update on public.escala_integrantes
  for each row execute function public.proteger_integrante();

-- Mudou data, horário ou local: todos precisam confirmar de novo
create or replace function public.escala_mudou()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.atualizado_em := now();
  if (new.data, new.hora, new.local) is distinct from (old.data, old.hora, old.local) then
    update public.escala_integrantes
       set status = 'pendente', motivo = null, respondido_em = null, alterada = true
     where escala_id = new.id;
  end if;
  return new;
end $$;

drop trigger if exists escala_mudou on public.escalas;
create trigger escala_mudou
  before update on public.escalas
  for each row execute function public.escala_mudou();

-- ---------------------------------------------------------------------
-- Comunicados (gerais, por ministério, para líderes; podem ser urgentes)
-- ---------------------------------------------------------------------
create table if not exists public.comunicados (
  id             uuid primary key default gen_random_uuid(),
  titulo         text not null check (char_length(titulo) between 2 and 100),
  texto          text not null check (char_length(texto) between 1 and 2000),
  publico        text not null default 'geral' check (publico in ('geral', 'ministerio', 'lideres')),
  ministerio_id  uuid references public.ministerios (id) on delete cascade,
  urgente        boolean not null default false,
  autor_id       uuid references public.perfis (id) on delete set null default auth.uid(),
  autor_nome     text,
  criado_em      timestamptz not null default now(),
  check ((publico = 'ministerio') = (ministerio_id is not null))
);

create index if not exists comunicados_criado_idx on public.comunicados (criado_em desc);

create or replace function public.assinar_comunicado()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    new.autor_id := auth.uid();
  end if;
  new.autor_nome := public.nome_de(new.autor_id);
  if tg_op = 'INSERT' then
    new.criado_em := now();
  end if;
  return new;
end $$;

drop trigger if exists assinar_comunicado on public.comunicados;
create trigger assinar_comunicado
  before insert or update on public.comunicados
  for each row execute function public.assinar_comunicado();

create table if not exists public.comunicado_leituras (
  comunicado_id  uuid not null references public.comunicados (id) on delete cascade,
  perfil_id      uuid not null references public.perfis (id) on delete cascade default auth.uid(),
  lido_em        timestamptz not null default now(),
  primary key (comunicado_id, perfil_id)
);

-- ---------------------------------------------------------------------
-- Agenda da equipe (eventos gerais ou de um ministério)
-- ---------------------------------------------------------------------
create table if not exists public.eventos (
  id             uuid primary key default gen_random_uuid(),
  titulo         text not null check (char_length(titulo) between 2 and 100),
  descricao      text check (char_length(descricao) <= 500),
  data           date not null,
  hora           time,
  local          text check (char_length(local) <= 80),
  ministerio_id  uuid references public.ministerios (id) on delete cascade,
  criado_por     uuid references public.perfis (id) on delete set null default auth.uid(),
  criado_em      timestamptz not null default now()
);

create index if not exists eventos_data_idx on public.eventos (data);

-- ---------------------------------------------------------------------
-- Pedidos dos líderes ao administrador (incluir, remover, mudar função)
-- ---------------------------------------------------------------------
create table if not exists public.pedidos_equipe (
  id             uuid primary key default gen_random_uuid(),
  ministerio_id  uuid not null references public.ministerios (id) on delete cascade,
  tipo           text not null check (tipo in ('incluir', 'remover', 'funcao', 'outro')),
  pessoa_id      uuid references public.pessoas (id) on delete set null,
  texto          text not null check (char_length(texto) between 2 and 500),
  status         text not null default 'aberto' check (status in ('aberto', 'atendido', 'recusado')),
  resposta       text check (char_length(resposta) <= 300),
  autor_id       uuid references public.perfis (id) on delete set null default auth.uid(),
  criado_em      timestamptz not null default now(),
  resolvido_em   timestamptz
);

-- ---------------------------------------------------------------------
-- O líder ajusta a função de quem serve no ministério dele,
-- mas não muda lideranças nem inclui/remove pessoas (isso é pedido).
-- ---------------------------------------------------------------------
create or replace function public.proteger_vinculo()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') and not public.eh_secretaria() then
    new.ministerio_id := old.ministerio_id;
    new.pessoa_id := old.pessoa_id;
    new.lider := old.lider;
    new.desde := old.desde;
  end if;
  return new;
end $$;

drop trigger if exists proteger_vinculo on public.ministerio_membros;
create trigger proteger_vinculo
  before update on public.ministerio_membros
  for each row execute function public.proteger_vinculo();

-- ---------------------------------------------------------------------
-- Gatilhos do registro de alterações
-- ---------------------------------------------------------------------
drop trigger if exists auditar on public.perfis;
create trigger auditar after update of papel on public.perfis
  for each row when (old.papel is distinct from new.papel) execute function public.auditar();
drop trigger if exists auditar_apagar on public.perfis;
create trigger auditar_apagar after delete on public.perfis
  for each row execute function public.auditar();

do $$
declare t text;
begin
  foreach t in array array['ministerios', 'ministerio_membros', 'escalas', 'comunicados', 'eventos', 'convites', 'pedidos_equipe']
  loop
    execute format('drop trigger if exists auditar on public.%I', t);
    execute format('create trigger auditar after insert or update or delete on public.%I for each row execute function public.auditar()', t);
  end loop;
  foreach t in array array['pessoas', 'familias', 'visitantes']
  loop
    execute format('drop trigger if exists auditar on public.%I', t);
    execute format('create trigger auditar after delete on public.%I for each row execute function public.auditar()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Regras de acesso (Row Level Security)
-- ---------------------------------------------------------------------
alter table public.auditoria           enable row level security;
alter table public.escalas             enable row level security;
alter table public.escala_integrantes  enable row level security;
alter table public.comunicados         enable row level security;
alter table public.comunicado_leituras enable row level security;
alter table public.eventos             enable row level security;
alter table public.pedidos_equipe      enable row level security;

revoke all on public.auditoria, public.escalas, public.escala_integrantes, public.comunicados,
  public.comunicado_leituras, public.eventos, public.pedidos_equipe from anon, authenticated;
grant select on public.auditoria to authenticated;
grant select, insert, update, delete on public.escalas, public.escala_integrantes, public.comunicados, public.eventos to authenticated;
grant select, insert on public.comunicado_leituras to authenticated;
grant select, insert, update on public.pedidos_equipe to authenticated;
revoke usage on sequence public.auditoria_id_seq from anon, authenticated;

revoke execute on function public.atualizar_meu_perfil(text, text), public.definir_minha_foto(text),
  public.definir_acesso(uuid, text, uuid[], uuid[]), public.integrantes_visiveis() from public, anon;
grant execute on function public.atualizar_meu_perfil(text, text), public.definir_minha_foto(text),
  public.definir_acesso(uuid, text, uuid[], uuid[]), public.integrantes_visiveis() to authenticated;

-- Registro de alterações: só o administrador lê; ninguém escreve direto
drop policy if exists auditoria_admin on public.auditoria;
create policy auditoria_admin on public.auditoria for select to authenticated
  using (public.eh_admin());

-- Escalas: quem serve no ministério vê; administração e líder organizam
drop policy if exists escalas_ver on public.escalas;
create policy escalas_ver on public.escalas for select to authenticated
  using (public.eh_secretaria() or public.sirvo_em(ministerio_id));

drop policy if exists escalas_criar on public.escalas;
create policy escalas_criar on public.escalas for insert to authenticated
  with check (public.pode_gerir(ministerio_id));

drop policy if exists escalas_alterar on public.escalas;
create policy escalas_alterar on public.escalas for update to authenticated
  using (public.pode_gerir(ministerio_id)) with check (public.pode_gerir(ministerio_id));

drop policy if exists escalas_apagar on public.escalas;
create policy escalas_apagar on public.escalas for delete to authenticated
  using (public.pode_gerir(ministerio_id));

drop policy if exists integrantes_ver on public.escala_integrantes;
create policy integrantes_ver on public.escala_integrantes for select to authenticated
  using (public.eh_secretaria() or public.sirvo_em(public.ministerio_da_escala(escala_id)));

drop policy if exists integrantes_escalar on public.escala_integrantes;
create policy integrantes_escalar on public.escala_integrantes for insert to authenticated
  with check (public.pode_gerir(public.ministerio_da_escala(escala_id)));

drop policy if exists integrantes_responder on public.escala_integrantes;
create policy integrantes_responder on public.escala_integrantes for update to authenticated
  using (public.pode_gerir(public.ministerio_da_escala(escala_id)) or pessoa_id = public.minha_pessoa())
  with check (public.pode_gerir(public.ministerio_da_escala(escala_id)) or pessoa_id = public.minha_pessoa());

drop policy if exists integrantes_tirar on public.escala_integrantes;
create policy integrantes_tirar on public.escala_integrantes for delete to authenticated
  using (public.pode_gerir(public.ministerio_da_escala(escala_id)));

-- Comunicados: cada um recebe os gerais, os dos ministérios em que serve
-- e, se for líder, os de líderes.
drop policy if exists comunicados_ver on public.comunicados;
create policy comunicados_ver on public.comunicados for select to authenticated
  using (
    public.eh_secretaria()
    or (public.acesso_equipe() and (
         publico = 'geral'
      or (publico = 'ministerio' and public.sirvo_em(ministerio_id))
      or (publico = 'lideres' and public.eh_lider())
    ))
  );

drop policy if exists comunicados_publicar on public.comunicados;
create policy comunicados_publicar on public.comunicados for insert to authenticated
  with check (public.eh_secretaria() or (publico = 'ministerio' and public.lidero(ministerio_id)));

drop policy if exists comunicados_alterar on public.comunicados;
create policy comunicados_alterar on public.comunicados for update to authenticated
  using (public.eh_secretaria() or (publico = 'ministerio' and public.lidero(ministerio_id) and autor_id = auth.uid()))
  with check (public.eh_secretaria() or (publico = 'ministerio' and public.lidero(ministerio_id)));

drop policy if exists comunicados_apagar on public.comunicados;
create policy comunicados_apagar on public.comunicados for delete to authenticated
  using (public.eh_secretaria() or (publico = 'ministerio' and public.lidero(ministerio_id) and autor_id = auth.uid()));

drop policy if exists leituras_minhas on public.comunicado_leituras;
create policy leituras_minhas on public.comunicado_leituras for select to authenticated
  using (perfil_id = auth.uid());

drop policy if exists leituras_marcar on public.comunicado_leituras;
create policy leituras_marcar on public.comunicado_leituras for insert to authenticated
  with check (perfil_id = auth.uid());

-- Agenda: eventos gerais para toda a equipe; eventos de ministério para quem serve nele
drop policy if exists eventos_ver on public.eventos;
create policy eventos_ver on public.eventos for select to authenticated
  using (
    public.eh_secretaria()
    or (public.acesso_equipe() and (ministerio_id is null or public.sirvo_em(ministerio_id)))
  );

drop policy if exists eventos_criar on public.eventos;
create policy eventos_criar on public.eventos for insert to authenticated
  with check (public.eh_secretaria() or (ministerio_id is not null and public.lidero(ministerio_id)));

drop policy if exists eventos_alterar on public.eventos;
create policy eventos_alterar on public.eventos for update to authenticated
  using (public.eh_secretaria() or (ministerio_id is not null and public.lidero(ministerio_id)))
  with check (public.eh_secretaria() or (ministerio_id is not null and public.lidero(ministerio_id)));

drop policy if exists eventos_apagar on public.eventos;
create policy eventos_apagar on public.eventos for delete to authenticated
  using (public.eh_secretaria() or (ministerio_id is not null and public.lidero(ministerio_id)));

-- Pedidos dos líderes
drop policy if exists pedidos_ver on public.pedidos_equipe;
create policy pedidos_ver on public.pedidos_equipe for select to authenticated
  using (public.eh_secretaria() or autor_id = auth.uid() or public.lidero(ministerio_id));

drop policy if exists pedidos_criar on public.pedidos_equipe;
create policy pedidos_criar on public.pedidos_equipe for insert to authenticated
  with check (public.lidero(ministerio_id) and autor_id = auth.uid() and status = 'aberto'
              and resposta is null and resolvido_em is null);

drop policy if exists pedidos_resolver on public.pedidos_equipe;
create policy pedidos_resolver on public.pedidos_equipe for update to authenticated
  using (public.eh_secretaria()) with check (public.eh_secretaria());

-- O líder ajusta funções no próprio ministério
drop policy if exists ministerio_membros_lider_funcao on public.ministerio_membros;
create policy ministerio_membros_lider_funcao on public.ministerio_membros for update to authenticated
  using (public.lidero(ministerio_id)) with check (public.lidero(ministerio_id));
