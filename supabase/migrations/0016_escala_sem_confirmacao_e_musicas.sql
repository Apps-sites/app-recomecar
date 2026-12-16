-- 1) Escala sem confirmação: o servo só vê a escala. Quem altera
--    os escalados (e a função de cada um) é o líder ou o administrador.
drop policy if exists integrantes_responder on public.escala_integrantes;
drop policy if exists integrantes_alterar on public.escala_integrantes;
create policy integrantes_alterar on public.escala_integrantes for update to authenticated
  using (public.pode_gerir(public.ministerio_da_escala(escala_id)))
  with check (public.pode_gerir(public.ministerio_da_escala(escala_id)));

-- 2) Músicas do ministério (Louvor): nome, rápida ou lenta e o tom (opcional).
--    Quem serve no ministério vê; o líder e o administrador cadastram.
alter table public.ministerios add column if not exists tem_musicas boolean not null default false;
update public.ministerios set tem_musicas = true where nome = 'Louvor';

create table if not exists public.musicas (
  id             uuid primary key default gen_random_uuid(),
  ministerio_id  uuid not null references public.ministerios (id) on delete cascade,
  nome           text not null check (char_length(nome) between 1 and 120),
  artista        text check (char_length(artista) <= 80),
  ritmo          text not null check (ritmo in ('rapida', 'lenta')),
  tom            text check (char_length(tom) <= 12),
  criado_por     uuid references public.perfis (id) on delete set null default auth.uid(),
  criado_em      timestamptz not null default now()
);

create index if not exists musicas_ministerio_idx on public.musicas (ministerio_id, nome);

alter table public.musicas enable row level security;

drop policy if exists musicas_ver on public.musicas;
create policy musicas_ver on public.musicas for select to authenticated
  using (public.eh_secretaria() or public.sirvo_em(ministerio_id));

drop policy if exists musicas_criar on public.musicas;
create policy musicas_criar on public.musicas for insert to authenticated
  with check (public.pode_gerir(ministerio_id));

drop policy if exists musicas_alterar on public.musicas;
create policy musicas_alterar on public.musicas for update to authenticated
  using (public.pode_gerir(ministerio_id)) with check (public.pode_gerir(ministerio_id));

drop policy if exists musicas_apagar on public.musicas;
create policy musicas_apagar on public.musicas for delete to authenticated
  using (public.pode_gerir(ministerio_id));

grant select, insert, update, delete on public.musicas to authenticated;
