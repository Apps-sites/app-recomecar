-- Funções das escalas: Mídia só faz a gravação;
-- Sonoplastia cuida do som, do projetor e da luz.
update public.ministerios
   set funcoes = array['Gravação'],
       descricao = 'Gravação dos cultos.'
 where nome = 'Mídia';

update public.ministerios
   set funcoes = array['Som', 'Projetor', 'Luz'],
       descricao = 'Cuida do som, do projetor e da luz dos cultos.'
 where nome = 'Sonoplastia';

-- Funções antigas que não existem mais ficam em branco (o líder escolhe de novo)
update public.ministerio_membros mm
   set funcao = null
  from public.ministerios m
 where m.id = mm.ministerio_id and m.nome in ('Mídia', 'Sonoplastia')
   and mm.funcao is not null and not (mm.funcao = any (m.funcoes));
