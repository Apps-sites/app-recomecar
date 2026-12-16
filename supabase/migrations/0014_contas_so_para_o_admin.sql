-- Contas (nome, e-mail, telefone, tipo): cada um vê a própria; o
-- administrador vê todas. Quem acompanha os visitantes recebe só o NOME
-- de quem é da equipe, pela função abaixo.
drop policy if exists perfis_ver on public.perfis;
create policy perfis_ver on public.perfis for select to authenticated
  using (id = auth.uid() or public.eh_admin());

-- Nomes para as telas de visitantes (responsável e autor dos contatos).
-- cuida = pode ser responsável por visitantes (admin ou Acolhimento).
create or replace function public.equipe_visitantes()
returns table (id uuid, nome text, cuida boolean)
language sql stable security definer set search_path = public as $$
  select pf.id,
         coalesce(nullif(pf.nome, ''), 'Sem nome'),
         pf.papel = 'admin' or exists (
           select 1 from public.pessoas p
             join public.ministerio_membros mm on mm.pessoa_id = p.id
             join public.ministerios m on m.id = mm.ministerio_id
            where p.perfil_id = pf.id and m.cuida_visitantes)
    from public.perfis pf
   where public.eh_equipe() and pf.papel in ('admin', 'servo')
   order by 2
$$;
revoke execute on function public.equipe_visitantes() from public, anon;
grant execute on function public.equipe_visitantes() to authenticated;
