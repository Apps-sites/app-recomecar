-- Contas de membro são criadas sem aprovação: o WhatsApp dos líderes
-- passa a aparecer só para quem tem acesso à área da equipe.
-- Membros continuam vendo o nome do líder e pedem para servir pelo app.
create or replace function public.lideres_ministerios()
returns table (ministerio_id uuid, pessoa_id uuid, nome text, whatsapp text)
language sql stable security definer set search_path = public as $$
  select mm.ministerio_id, p.id, p.nome,
         case when public.acesso_equipe() then p.whatsapp end
    from public.ministerio_membros mm
    join public.pessoas p on p.id = mm.pessoa_id
   where mm.lider and public.eh_autorizado()
   order by p.nome
$$;

revoke execute on function public.lideres_ministerios() from anon, public;
grant execute on function public.lideres_ministerios() to authenticated;
