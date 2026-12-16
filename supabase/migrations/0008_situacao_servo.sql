-- A situação "Congregado" deixa de existir; no lugar entra "Servo".
-- Situações possíveis: visitante, servo, membro.
alter table public.pessoas drop constraint if exists pessoas_situacao_check;
update public.pessoas set situacao = 'membro' where situacao = 'congregado';
alter table public.pessoas alter column situacao set default 'membro';
alter table public.pessoas add constraint pessoas_situacao_check check (situacao in ('visitante', 'servo', 'membro'));
