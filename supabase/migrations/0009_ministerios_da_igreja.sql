-- Ministérios da igreja: Louvor, Diaconia, Jovens, Ministério infantil,
-- Mídia, Sonoplastia e Acolhimento. Os demais saem (vínculos, escalas,
-- comunicados e eventos deles saem junto, pelo "on delete cascade").
delete from public.ministerios
 where nome in ('Intercessão', 'Evangelismo e missões', 'Mulheres', 'Casais e famílias',
                'Ensino / Escola bíblica', 'Ação social', 'Visitação e cuidado pastoral', 'Homens');

update public.ministerios set nome = 'Louvor', ordem = 1,
       funcoes = array['Ministro(a) de louvor', 'Vocal', 'Violão', 'Guitarra', 'Baixo', 'Teclado', 'Bateria']
 where nome = 'Louvor e adoração';
update public.ministerios set ordem = 2 where nome = 'Diaconia';
update public.ministerios set ordem = 3 where nome = 'Jovens';
update public.ministerios set ordem = 4 where nome = 'Ministério infantil';
update public.ministerios set nome = 'Mídia', ordem = 5, descricao = 'Projeção, fotos, transmissão e redes sociais.'
 where nome = 'Mídia e comunicação';
update public.ministerios set nome = 'Acolhimento', ordem = 7 where nome = 'Recepção e acolhimento';

insert into public.ministerios (ordem, icone, nome, descricao, funcoes)
select 6, '🎚️', 'Sonoplastia', 'Cuida do som dos cultos: mesa, microfones e retorno.',
       array['Operador(a) de som', 'Auxiliar de som']
 where not exists (select 1 from public.ministerios where nome = 'Sonoplastia');
