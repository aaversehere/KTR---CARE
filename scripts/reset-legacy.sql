-- Run once after migration 007. Never include this file in application startup.
begin;
lock table reports in share row exclusive mode;
create table if not exists public.ktr_cutover (
  revision text primary key, completed_at timestamptz default now(), removed integer not null
);
alter table public.ktr_cutover enable row level security;
revoke all on public.ktr_cutover from public, anon, authenticated;
do $$
declare
  ids uuid[];
  n integer;
  accounts_before bigint := (select count(*) from profiles);
  scores_before bigint := (select count(*) from quiz_attempts);
begin
  if exists(select from ktr_cutover where revision='settings-v1') then return; end if;
  ids := array(select id from reports where setting is null);
  delete from notifications where report=any(ids);
  delete from report_history where report=any(ids);
  delete from audit_logs where report=any(ids);
  delete from report_owners where report=any(ids);
  delete from reports where id=any(ids);
  get diagnostics n = row_count;
  if n<>cardinality(ids) or exists(select from reports where setting is null)
    or accounts_before<>(select count(*) from profiles) or scores_before<>(select count(*) from quiz_attempts)
    then raise exception 'Pengosongan dibatalkan'; end if;
  insert into ktr_cutover(revision,removed) values('settings-v1',n);
  update updates set version=version+1 where id=1;
end $$;
commit;
select removed, (select count(*) from reports) as remaining, (select count(*) from profiles) as accounts, (select count(*) from quiz_attempts) as scores from ktr_cutover where revision='settings-v1';
