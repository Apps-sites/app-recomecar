-- Adicionar servo: a lista dos membros já aparece sozinha (sem precisar
-- digitar 3 letras) e mostra quem já tem conta no app. Ao incluir a pessoa
-- no ministério, a conta dela vira servo (gatilho papel_pelo_ministerio)
-- e a área da equipe é liberada na hora.
drop function if exists public.buscar_pessoas_para_ministerio(uuid, text);
create function public.buscar_pessoas_para_ministerio(p_ministerio uuid, p_termo text)
returns table (pessoa_id uuid, nome text, tem_conta boolean, tem_email boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.pode_gerir(p_ministerio) then
    raise exception 'Você não organiza este ministério.';
  end if;
  return query
    select p.id, p.nome,
           exists (select 1 from public.perfis pf where pf.id = p.perfil_id and pf.papel in ('admin', 'servo', 'membro', 'pendente')),
           p.email is not null and p.email <> ''
      from public.pessoas p
     where (coalesce(trim(p_termo), '') = '' or p.nome ilike '%' || trim(p_termo) || '%')
       and p.situacao <> 'visitante'
       and not exists (select 1 from public.ministerio_membros mm where mm.ministerio_id = p_ministerio and mm.pessoa_id = p.id)
     order by p.nome
     limit 60;
end $$;

revoke execute on function public.buscar_pessoas_para_ministerio(uuid, text) from public, anon;
grant execute on function public.buscar_pessoas_para_ministerio(uuid, text) to authenticated;
