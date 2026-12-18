-- =====================================================================
-- Pedidos de oração
-- - Membros (qualquer conta liberada) pedem oração para toda a igreja
--   (aparece no mural, com ou sem o nome) ou só para o pastor (sigiloso).
-- - Quem não tem conta (visitante) só pode pedir para o pastor.
-- - No mural, cada um toca em "Estou orando"; quem pediu pode marcar
--   "Deus respondeu" e contar o testemunho.
-- - O administrador (pastor) vê tudo, pode ocultar do mural e apagar.
-- Tudo passa pelas funções abaixo: a tabela não é lida direto pelo app,
-- assim quem pediu anônimo nunca tem o nome exposto.
-- =====================================================================

create table if not exists public.pedidos_oracao (
  id uuid primary key default gen_random_uuid(),
  autor uuid references auth.users (id) on delete set null,
  nome text check (char_length(nome) <= 80),
  contato text check (char_length(contato) <= 30),
  anonimo boolean not null default false,
  texto text not null check (char_length(texto) between 3 and 1000),
  para text not null default 'igreja' check (para in ('igreja', 'pastor')),
  respondido boolean not null default false,
  testemunho text check (char_length(testemunho) <= 600),
  oculto boolean not null default false,
  criado_em timestamptz not null default now()
);
create index if not exists pedidos_oracao_criado on public.pedidos_oracao (criado_em desc);

create table if not exists public.oracoes (
  pedido_id uuid not null references public.pedidos_oracao (id) on delete cascade,
  perfil_id uuid not null references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (pedido_id, perfil_id)
);

alter table public.pedidos_oracao enable row level security;
alter table public.oracoes enable row level security;
revoke all on public.pedidos_oracao, public.oracoes from anon, authenticated;

-- Mural: o que cada pessoa pode ver
create or replace function public.mural_oracao()
returns table (
  id uuid, nome text, anonimo boolean, contato text, texto text, para text,
  respondido boolean, testemunho text, oculto boolean, criado_em timestamptz,
  meu boolean, orando integer, eu_orei boolean
)
language sql stable security definer set search_path = public as $$
  select p.id,
         case when p.anonimo and not public.eh_admin() then null else p.nome end,
         p.anonimo,
         case when public.eh_admin() then p.contato else null end,
         p.texto, p.para, p.respondido, p.testemunho, p.oculto, p.criado_em,
         coalesce(p.autor = auth.uid(), false),
         (select count(*)::int from public.oracoes o where o.pedido_id = p.id),
         exists (select 1 from public.oracoes o where o.pedido_id = p.id and o.perfil_id = auth.uid())
  from public.pedidos_oracao p
  where public.eh_autorizado()
    and (public.eh_admin() or p.autor = auth.uid() or (p.para = 'igreja' and not p.oculto))
  order by p.criado_em desc
  limit 200
$$;

-- Fazer um pedido (com ou sem conta)
create or replace function public.pedir_oracao(
  p_texto text, p_para text default 'igreja', p_anonimo boolean default false,
  p_nome text default null, p_contato text default null
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_nome text;
  v_logado boolean := auth.uid() is not null and public.eh_autorizado();
begin
  if char_length(trim(coalesce(p_texto, ''))) < 3 then
    raise exception 'Escreva o seu pedido de oração.';
  end if;
  if p_para not in ('igreja', 'pastor') then
    raise exception 'Escolha quem vai ver o pedido.';
  end if;
  if v_logado then
    v_nome := coalesce(nullif(trim(p_nome), ''), (select nome from public.pessoas where perfil_id = auth.uid() limit 1),
                       (select nome from public.perfis where id = auth.uid()));
  else
    -- Sem conta: só para o pastor, com nome; limite contra abuso
    if (select count(*) from public.pedidos_oracao where autor is null and criado_em > now() - interval '10 minutes') >= 30 then
      raise exception 'Muitos pedidos em pouco tempo. Tente novamente em alguns minutos.';
    end if;
    if char_length(trim(coalesce(p_nome, ''))) < 2 then
      raise exception 'Escreva o seu nome.';
    end if;
    p_para := 'pastor';
    p_anonimo := false;
    v_nome := trim(p_nome);
  end if;
  insert into public.pedidos_oracao (autor, nome, contato, anonimo, texto, para)
  values (case when v_logado then auth.uid() end, left(v_nome, 80), left(nullif(trim(p_contato), ''), 30),
          coalesce(p_anonimo, false) and p_para = 'igreja', left(trim(p_texto), 1000), p_para)
  returning pedidos_oracao.id into v_id;
  return v_id;
end $$;

-- "Estou orando": liga e desliga
create or replace function public.orar_por(p_pedido uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.eh_autorizado() then raise exception 'Entre no app para orar pelos pedidos.'; end if;
  if not exists (select 1 from public.pedidos_oracao p where p.id = p_pedido
                 and (public.eh_admin() or p.autor = auth.uid() or (p.para = 'igreja' and not p.oculto))) then
    raise exception 'Pedido não encontrado.';
  end if;
  if exists (select 1 from public.oracoes where pedido_id = p_pedido and perfil_id = auth.uid()) then
    delete from public.oracoes where pedido_id = p_pedido and perfil_id = auth.uid();
    return false;
  end if;
  insert into public.oracoes (pedido_id, perfil_id) values (p_pedido, auth.uid());
  return true;
end $$;

-- Quem pediu (ou o pastor) marca que Deus respondeu
create or replace function public.oracao_respondida(p_pedido uuid, p_respondido boolean, p_testemunho text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.pedidos_oracao
     set respondido = coalesce(p_respondido, false),
         testemunho = case when coalesce(p_respondido, false) then left(nullif(trim(p_testemunho), ''), 600) end
   where id = p_pedido and public.eh_autorizado() and (autor = auth.uid() or public.eh_admin());
  if not found then raise exception 'Só quem fez o pedido pode marcar.'; end if;
end $$;

-- O pastor tira do mural (ou devolve)
create or replace function public.ocultar_pedido_oracao(p_pedido uuid, p_oculto boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.eh_admin() then raise exception 'Somente o administrador.'; end if;
  update public.pedidos_oracao set oculto = coalesce(p_oculto, true) where id = p_pedido;
end $$;

-- Apagar: quem pediu ou o pastor
create or replace function public.apagar_pedido_oracao(p_pedido uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from public.pedidos_oracao
   where id = p_pedido and public.eh_autorizado() and (autor = auth.uid() or public.eh_admin());
  if not found then raise exception 'Só quem fez o pedido pode apagar.'; end if;
end $$;

revoke all on function public.mural_oracao(), public.orar_por(uuid), public.oracao_respondida(uuid, boolean, text),
  public.ocultar_pedido_oracao(uuid, boolean), public.apagar_pedido_oracao(uuid) from public, anon;
grant execute on function public.mural_oracao(), public.orar_por(uuid), public.oracao_respondida(uuid, boolean, text),
  public.ocultar_pedido_oracao(uuid, boolean), public.apagar_pedido_oracao(uuid) to authenticated;
revoke all on function public.pedir_oracao(text, text, boolean, text, text) from public;
grant execute on function public.pedir_oracao(text, text, boolean, text, text) to anon, authenticated;
