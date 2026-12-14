-- =====================================================================
-- Página inicial pública: qualquer pessoa vê a lista de ministérios
-- (só nome, ícone, descrição e funções; ninguém da equipe aparece).
-- =====================================================================
grant select on public.ministerios to anon;

drop policy if exists ministerios_ver on public.ministerios;
create policy ministerios_ver on public.ministerios for select to anon, authenticated
  using (true);
