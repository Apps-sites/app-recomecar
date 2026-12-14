-- =====================================================================
-- Recomeçar Digital — Etapa 2: pessoas, famílias e ministérios
-- Área do membro e área da equipe, com regras de acesso (RLS).
-- =====================================================================

-- ---------------------------------------------------------------------
-- Novo papel de acesso: membro (vê só a própria área)
-- Líder de ministério não é um papel: é quem está marcado como líder
-- em um ministério, e passa a ver a equipe daquele ministério.
-- ---------------------------------------------------------------------
alter table public.perfis drop constraint if exists perfis_papel_check;
alter table public.perfis add constraint perfis_papel_check
  check (papel in ('admin', 'secretaria', 'acolhimento', 'membro', 'pendente', 'recusado'));

alter table public.convites drop constraint if exists convites_papel_check;
alter table public.convites add constraint convites_papel_check
  check (papel in ('admin', 'secretaria', 'acolhimento', 'membro'));

create or replace function public.eh_autorizado()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel() in ('admin', 'secretaria', 'acolhimento', 'membro'), false)
$$;

create or replace function public.eh_secretaria()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel() in ('admin', 'secretaria'), false)
$$;

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------
create table if not exists public.familias (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null check (char_length(nome) between 2 and 80),
  criado_em  timestamptz not null default now()
);

create table if not exists public.pessoas (
  id            uuid primary key default gen_random_uuid(),
  nome          text not null check (char_length(nome) between 2 and 120),
  whatsapp      text check (char_length(whatsapp) <= 20),
  email         text check (email = lower(email) and char_length(email) <= 160),
  nascimento    date check (nascimento >= date '1900-01-01'),
  bairro        text check (char_length(bairro) <= 80),
  situacao      text not null default 'congregado' check (situacao in ('visitante', 'congregado', 'membro')),
  membro_desde  date,
  familia_id    uuid references public.familias (id) on delete set null,
  parentesco    text check (parentesco in ('responsavel', 'conjuge', 'filho', 'outro')),
  perfil_id     uuid unique references public.perfis (id) on delete set null,
  visitante_id  uuid unique references public.visitantes (id) on delete set null,
  criado_em     timestamptz not null default now()
);

create index if not exists pessoas_familia_idx on public.pessoas (familia_id);
create index if not exists pessoas_email_idx on public.pessoas (email);

create table if not exists public.ministerios (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null unique check (char_length(nome) between 2 and 60),
  descricao  text check (char_length(descricao) <= 300),
  icone      text check (char_length(icone) <= 8),
  funcoes    text[] not null default '{}',
  ordem      int not null default 0
);

create table if not exists public.ministerio_membros (
  ministerio_id  uuid not null references public.ministerios (id) on delete cascade,
  pessoa_id      uuid not null references public.pessoas (id) on delete cascade,
  funcao         text check (char_length(funcao) <= 40),
  lider          boolean not null default false,
  desde          timestamptz not null default now(),
  primary key (ministerio_id, pessoa_id)
);

create index if not exists ministerio_membros_pessoa_idx on public.ministerio_membros (pessoa_id);

-- ---------------------------------------------------------------------
-- Funções de apoio para as regras de acesso
-- ---------------------------------------------------------------------
create or replace function public.minha_pessoa()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.pessoas where perfil_id = auth.uid() and public.eh_autorizado()
$$;

create or replace function public.minha_familia()
returns uuid language sql stable security definer set search_path = public as $$
  select familia_id from public.pessoas where perfil_id = auth.uid() and public.eh_autorizado()
$$;

-- Sou líder deste ministério?
create or replace function public.lidero(p_ministerio uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.ministerio_membros
     where ministerio_id = p_ministerio and lider and pessoa_id = public.minha_pessoa()
  )
$$;

-- Esta pessoa serve em algum ministério que eu lidero?
create or replace function public.lidero_pessoa(p_pessoa uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
      from public.ministerio_membros dele
      join public.ministerio_membros meu on meu.ministerio_id = dele.ministerio_id
     where dele.pessoa_id = p_pessoa and meu.lider and meu.pessoa_id = public.minha_pessoa()
  )
$$;

-- O cadastro de quem está logado. Na primeira vez, liga a conta ao cadastro
-- que a secretaria já fez com o mesmo e-mail, ou cria um cadastro novo.
create or replace function public.meu_cadastro()
returns setof public.pessoas language plpgsql security definer set search_path = public as $$
declare
  v_perfil public.perfis;
  v_id uuid;
begin
  if not public.eh_autorizado() then
    return;
  end if;
  select id into v_id from public.pessoas where perfil_id = auth.uid();
  if v_id is null then
    perform pg_advisory_xact_lock(7312);
    select * into v_perfil from public.perfis where id = auth.uid();
    select id into v_id from public.pessoas where perfil_id is null and email = v_perfil.email order by criado_em limit 1;
    if v_id is not null then
      update public.pessoas set perfil_id = auth.uid() where id = v_id;
    else
      insert into public.pessoas (nome, email, perfil_id, situacao)
      values (
        coalesce(nullif(v_perfil.nome, ''), split_part(v_perfil.email, '@', 1), 'Sem nome'),
        v_perfil.email, auth.uid(), 'membro'
      )
      returning id into v_id;
    end if;
  end if;
  return query select * from public.pessoas where id = v_id;
end $$;

-- Líderes de cada ministério (só nome e WhatsApp), para qualquer membro autorizado
create or replace function public.lideres_ministerios()
returns table (ministerio_id uuid, pessoa_id uuid, nome text, whatsapp text)
language sql stable security definer set search_path = public as $$
  select mm.ministerio_id, p.id, p.nome, p.whatsapp
    from public.ministerio_membros mm
    join public.pessoas p on p.id = mm.pessoa_id
   where mm.lider and public.eh_autorizado()
   order by p.nome
$$;

-- O próprio membro corrige nome, WhatsApp, nascimento e bairro,
-- mas não muda situação, família, e-mail nem vínculos.
-- (sem security definer: precisa saber se quem altera é o próprio usuário do app)
create or replace function public.proteger_pessoa()
returns trigger language plpgsql set search_path = public as $$
begin
  if current_user in ('authenticated', 'anon') and not public.eh_secretaria() then
    new.situacao := old.situacao;
    new.membro_desde := old.membro_desde;
    new.familia_id := old.familia_id;
    new.parentesco := old.parentesco;
    new.email := old.email;
    new.perfil_id := old.perfil_id;
    new.visitante_id := old.visitante_id;
  end if;
  return new;
end $$;

drop trigger if exists proteger_pessoa on public.pessoas;
create trigger proteger_pessoa
  before update on public.pessoas
  for each row execute function public.proteger_pessoa();

-- ---------------------------------------------------------------------
-- Regras de acesso (Row Level Security)
-- ---------------------------------------------------------------------
alter table public.familias           enable row level security;
alter table public.pessoas            enable row level security;
alter table public.ministerios        enable row level security;
alter table public.ministerio_membros enable row level security;

revoke all on public.familias, public.pessoas, public.ministerios, public.ministerio_membros from anon, authenticated;
grant select, insert, update, delete on public.familias, public.pessoas, public.ministerios, public.ministerio_membros to authenticated;

revoke execute on function public.meu_cadastro(), public.lideres_ministerios() from anon, public;
grant execute on function public.meu_cadastro(), public.lideres_ministerios() to authenticated;

-- Pessoas: a secretaria vê todos; cada um vê a si e à própria família;
-- o líder vê quem serve nos ministérios que ele lidera.
drop policy if exists pessoas_ver on public.pessoas;
create policy pessoas_ver on public.pessoas for select to authenticated
  using (
    public.eh_secretaria()
    or (perfil_id = auth.uid() and public.eh_autorizado())
    or (familia_id is not null and familia_id = public.minha_familia())
    or public.lidero_pessoa(id)
  );

drop policy if exists pessoas_cadastrar on public.pessoas;
create policy pessoas_cadastrar on public.pessoas for insert to authenticated
  with check (public.eh_secretaria());

drop policy if exists pessoas_alterar on public.pessoas;
create policy pessoas_alterar on public.pessoas for update to authenticated
  using (public.eh_secretaria() or (perfil_id = auth.uid() and public.eh_autorizado()))
  with check (public.eh_secretaria() or (perfil_id = auth.uid() and public.eh_autorizado()));

drop policy if exists pessoas_apagar on public.pessoas;
create policy pessoas_apagar on public.pessoas for delete to authenticated
  using (public.eh_admin());

-- Famílias
drop policy if exists familias_ver on public.familias;
create policy familias_ver on public.familias for select to authenticated
  using (public.eh_secretaria() or id = public.minha_familia());

drop policy if exists familias_secretaria on public.familias;
create policy familias_secretaria on public.familias for all to authenticated
  using (public.eh_secretaria()) with check (public.eh_secretaria());

-- Ministérios: todos os autorizados veem a lista; a secretaria organiza
drop policy if exists ministerios_ver on public.ministerios;
create policy ministerios_ver on public.ministerios for select to authenticated
  using (public.eh_autorizado());

drop policy if exists ministerios_secretaria on public.ministerios;
create policy ministerios_secretaria on public.ministerios for all to authenticated
  using (public.eh_secretaria()) with check (public.eh_secretaria());

-- Quem serve em cada ministério
drop policy if exists ministerio_membros_ver on public.ministerio_membros;
create policy ministerio_membros_ver on public.ministerio_membros for select to authenticated
  using (public.eh_secretaria() or pessoa_id = public.minha_pessoa() or public.lidero(ministerio_id));

drop policy if exists ministerio_membros_secretaria on public.ministerio_membros;
create policy ministerio_membros_secretaria on public.ministerio_membros for all to authenticated
  using (public.eh_secretaria()) with check (public.eh_secretaria());

-- ---------------------------------------------------------------------
-- Os 13 ministérios da igreja
-- ---------------------------------------------------------------------
insert into public.ministerios (ordem, icone, nome, descricao, funcoes) values
  (1,  '🎵', 'Louvor e adoração', 'Conduz a igreja na adoração com música nos cultos.',
       array['Ministro(a) de louvor', 'Vocal', 'Violão', 'Guitarra', 'Baixo', 'Teclado', 'Bateria', 'Som']),
  (2,  '🤝', 'Diaconia', 'Serve a igreja na organização dos cultos, da ceia e no cuidado prático.',
       array['Diácono', 'Diaconisa', 'Auxiliar']),
  (3,  '🙏', 'Intercessão', 'Ora pela igreja, pelas famílias e pelos pedidos de oração.',
       array['Intercessor(a)']),
  (4,  '🔥', 'Jovens', 'Encontros, discipulado e comunhão da juventude.',
       array['Coordenação', 'Auxiliar', 'Participante']),
  (5,  '🧸', 'Ministério infantil', 'Ensina a Palavra às crianças durante os cultos.',
       array['Professor(a)', 'Auxiliar', 'Berçário']),
  (6,  '🌍', 'Evangelismo e missões', 'Leva o evangelho ao bairro e apoia missões.',
       array['Evangelista', 'Apoio']),
  (7,  '📷', 'Mídia e comunicação', 'Projeção, fotos, transmissão e redes sociais.',
       array['Projeção', 'Fotografia', 'Transmissão', 'Redes sociais']),
  (8,  '🌷', 'Mulheres', 'Encontros, oração e cuidado entre as irmãs.',
       array['Coordenação', 'Participante']),
  (9,  '👋', 'Recepção e acolhimento', 'Recebe quem chega e cuida dos visitantes.',
       array['Recepcionista', 'Acolhimento']),
  (10, '💞', 'Casais e famílias', 'Fortalece casamentos e famílias, com encontros e aconselhamento.',
       array['Casal conselheiro', 'Participante']),
  (11, '📖', 'Ensino / Escola bíblica', 'Classes da Escola bíblica e cursos da igreja.',
       array['Professor(a)', 'Auxiliar', 'Secretário(a) de classe']),
  (12, '🧺', 'Ação social', 'Doações, cestas básicas e apoio às famílias do bairro.',
       array['Coordenação', 'Voluntário(a)']),
  (13, '🏠', 'Visitação e cuidado pastoral', 'Visita e acompanha quem precisa de cuidado.',
       array['Visitador(a)'])
on conflict (nome) do nothing;
