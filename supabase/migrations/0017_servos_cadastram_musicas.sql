-- Quem serve no ministério também cadastra músicas.
-- O servo edita e apaga as que ele cadastrou; o líder e o administrador, todas.
drop policy if exists musicas_criar on public.musicas;
create policy musicas_criar on public.musicas for insert to authenticated
  with check (public.pode_gerir(ministerio_id) or public.sirvo_em(ministerio_id));

drop policy if exists musicas_alterar on public.musicas;
create policy musicas_alterar on public.musicas for update to authenticated
  using (public.pode_gerir(ministerio_id) or (public.sirvo_em(ministerio_id) and criado_por = auth.uid()))
  with check (public.pode_gerir(ministerio_id) or (public.sirvo_em(ministerio_id) and criado_por = auth.uid()));

drop policy if exists musicas_apagar on public.musicas;
create policy musicas_apagar on public.musicas for delete to authenticated
  using (public.pode_gerir(ministerio_id) or (public.sirvo_em(ministerio_id) and criado_por = auth.uid()));

-- criado_por sempre é quem está cadastrando (não dá para cadastrar em nome de outro)
create or replace function public.assinar_musica()
returns trigger language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.criado_por := auth.uid();
    new.criado_em := now();
  else
    new.criado_por := old.criado_por;
    new.criado_em := old.criado_em;
  end if;
  return new;
end $$;

drop trigger if exists assinar_musica on public.musicas;
create trigger assinar_musica
  before insert or update on public.musicas
  for each row execute function public.assinar_musica();
