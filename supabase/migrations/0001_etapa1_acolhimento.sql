-- =====================================================================
-- Recomeçar Digital — Etapa 1: acolhimento de visitantes
-- Tabelas, permissões (RLS) e regras de LGPD.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Perfis da equipe (um por usuário que faz login)
-- papel:
--   admin        pastor / administração geral: vê tudo e libera acessos
--   secretaria   secretaria geral: vê e cuida dos visitantes
--   acolhimento  equipe de recepção e acolhimento
--   pendente     criou a conta e aguarda a autorização do administrador
--   recusado     o administrador não autorizou o acesso
-- ---------------------------------------------------------------------
create table if not exists public.perfis (
  id         uuid primary key references auth.users (id) on delete cascade,
  nome       text not null default '' check (char_length(nome) <= 120),
  email      text,
  papel      text not null default 'pendente'
             check (papel in ('admin', 'secretaria', 'acolhimento', 'pendente', 'recusado')),
  criado_em  timestamptz not null default now()
);

-- Convites: e-mails que já recebem um papel ao criar a conta
create table if not exists public.convites (
  email      text primary key check (email = lower(email)),
  papel      text not null check (papel in ('admin', 'secretaria', 'acolhimento')),
  criado_em  timestamptz not null default now()
);

-- Funções de apoio usadas pelas regras de acesso
create or replace function public.meu_papel()
returns text language sql stable security definer set search_path = public as $$
  select papel from public.perfis where id = auth.uid()
$$;

create or replace function public.eh_equipe()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel() in ('admin', 'secretaria', 'acolhimento'), false)
$$;

create or replace function public.eh_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel() = 'admin', false)
$$;

-- Ao criar uma conta: cria o perfil.
-- O papel vem do convite; se ainda não existe nenhum admin, o primeiro vira admin.
create or replace function public.novo_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_papel text;
begin
  perform pg_advisory_xact_lock(7311);
  select papel into v_papel from public.convites where email = lower(new.email);
  if v_papel is null then
    if not exists (select 1 from public.perfis where papel = 'admin') then
      v_papel := 'admin';
    else
      v_papel := 'pendente';
    end if;
  end if;
  insert into public.perfis (id, nome, email, papel)
  values (
    new.id,
    -- nome digitado no cadastro, ou o nome que vem do Google / Apple
    left(coalesce(
      nullif(new.raw_user_meta_data ->> 'nome', ''),
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      ''
    ), 120),
    lower(new.email),
    v_papel
  );
  delete from public.convites where email = lower(new.email);
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.novo_usuario();

-- ---------------------------------------------------------------------
-- Visitantes (preenchido pelo próprio visitante, pelo QR Code)
-- ---------------------------------------------------------------------
create table if not exists public.visitantes (
  id                  uuid primary key default gen_random_uuid(),
  nome                text not null check (char_length(nome) between 2 and 120),
  whatsapp            text not null check (char_length(whatsapp) between 8 and 20),
  bairro              text check (char_length(bairro) <= 80),
  como_conheceu       text check (char_length(como_conheceu) <= 60),
  primeira_vez        boolean not null default true,
  deseja_oracao       boolean not null default false,
  deseja_visita       boolean not null default false,
  mensagem            text check (char_length(mensagem) <= 500),
  consentimento       boolean not null check (consentimento),
  consentimento_versao text not null check (char_length(consentimento_versao) <= 20),
  status              text not null default 'novo'
                      check (status in ('novo', 'contatado', 'integrando', 'arquivado')),
  responsavel_id      uuid references public.perfis (id) on delete set null,
  ultimo_contato_em   timestamptz,
  criado_em           timestamptz not null default now()
);

create index if not exists visitantes_criado_em_idx on public.visitantes (criado_em desc);
create index if not exists visitantes_status_idx on public.visitantes (status);

-- Histórico de contatos com cada visitante
create table if not exists public.contatos (
  id            uuid primary key default gen_random_uuid(),
  visitante_id  uuid not null references public.visitantes (id) on delete cascade,
  autor_id      uuid references public.perfis (id) on delete set null default auth.uid(),
  tipo          text not null check (tipo in ('whatsapp', 'ligacao', 'pessoalmente', 'visita', 'nota')),
  nota          text check (char_length(nota) <= 1000),
  criado_em     timestamptz not null default now()
);

create index if not exists contatos_visitante_idx on public.contatos (visitante_id, criado_em desc);

-- Ao registrar um contato: atualiza a data do último contato e o status
create or replace function public.apos_contato()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.tipo <> 'nota' then
    update public.visitantes
       set ultimo_contato_em = new.criado_em,
           status = case when status = 'novo' then 'contatado' else status end
     where id = new.visitante_id;
  end if;
  return new;
end $$;

drop trigger if exists ao_registrar_contato on public.contatos;
create trigger ao_registrar_contato
  after insert on public.contatos
  for each row execute function public.apos_contato();

-- Proteção contra envio em massa pelo formulário público
-- (no máximo 60 cartões a cada 10 minutos)
create or replace function public.limitar_envios_publicos()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null and (
    select count(*) from public.visitantes where criado_em > now() - interval '10 minutes'
  ) >= 60 then
    raise exception 'Muitos envios em pouco tempo. Tente novamente em alguns minutos.';
  end if;
  return new;
end $$;

drop trigger if exists limitar_envios on public.visitantes;
create trigger limitar_envios
  before insert on public.visitantes
  for each row execute function public.limitar_envios_publicos();

-- ---------------------------------------------------------------------
-- Regras de acesso (Row Level Security)
-- ---------------------------------------------------------------------
alter table public.perfis     enable row level security;
alter table public.convites   enable row level security;
alter table public.visitantes enable row level security;
alter table public.contatos   enable row level security;

revoke all on public.perfis, public.convites, public.visitantes, public.contatos from anon, authenticated;
grant insert on public.visitantes to anon, authenticated;
grant select, update on public.perfis to authenticated;
grant select, insert, delete on public.convites to authenticated;
grant select, update, delete on public.visitantes to authenticated;
grant select, insert, delete on public.contatos to authenticated;

-- Perfis: cada um vê o próprio; a equipe vê os nomes da equipe; só o admin muda papéis
drop policy if exists perfis_ver on public.perfis;
create policy perfis_ver on public.perfis for select to authenticated
  using (id = auth.uid() or public.eh_equipe());

drop policy if exists perfis_admin_altera on public.perfis;
create policy perfis_admin_altera on public.perfis for update to authenticated
  using (public.eh_admin()) with check (public.eh_admin());

-- Convites: só o admin
drop policy if exists convites_admin on public.convites;
create policy convites_admin on public.convites for all to authenticated
  using (public.eh_admin()) with check (public.eh_admin());

-- Visitantes: qualquer pessoa envia o próprio cartão (com consentimento),
-- mas só a equipe lê e acompanha. Só o admin apaga (direito de exclusão da LGPD).
drop policy if exists visitantes_enviar_cartao on public.visitantes;
create policy visitantes_enviar_cartao on public.visitantes for insert to anon, authenticated
  with check (consentimento and status = 'novo' and responsavel_id is null and ultimo_contato_em is null);

drop policy if exists visitantes_equipe_ver on public.visitantes;
create policy visitantes_equipe_ver on public.visitantes for select to authenticated
  using (public.eh_equipe());

drop policy if exists visitantes_equipe_alterar on public.visitantes;
create policy visitantes_equipe_alterar on public.visitantes for update to authenticated
  using (public.eh_equipe()) with check (public.eh_equipe());

drop policy if exists visitantes_admin_apagar on public.visitantes;
create policy visitantes_admin_apagar on public.visitantes for delete to authenticated
  using (public.eh_admin());

-- Contatos: a equipe registra e vê; só o admin apaga
drop policy if exists contatos_equipe_ver on public.contatos;
create policy contatos_equipe_ver on public.contatos for select to authenticated
  using (public.eh_equipe());

drop policy if exists contatos_equipe_registrar on public.contatos;
create policy contatos_equipe_registrar on public.contatos for insert to authenticated
  with check (public.eh_equipe() and autor_id = auth.uid());

drop policy if exists contatos_admin_apagar on public.contatos;
create policy contatos_admin_apagar on public.contatos for delete to authenticated
  using (public.eh_admin());
