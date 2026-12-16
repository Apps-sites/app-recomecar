-- Visitantes: o administrador e quem serve (líder ou servo) no ministério
-- que cuida dos visitantes, o Acolhimento. A marca fica no ministério, então
-- continua valendo se o nome mudar.
alter table public.ministerios add column if not exists cuida_visitantes boolean not null default false;
update public.ministerios set cuida_visitantes = true where nome = 'Acolhimento';

create or replace function public.eh_equipe()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel() = 'admin', false)
      or (coalesce(public.meu_papel() = 'servo', false) and exists (
            select 1 from public.ministerio_membros mm
              join public.ministerios m on m.id = mm.ministerio_id
             where m.cuida_visitantes and mm.pessoa_id = public.minha_pessoa()))
$$;
