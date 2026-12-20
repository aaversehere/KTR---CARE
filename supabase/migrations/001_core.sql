create table profiles (
 id uuid primary key references auth.users on delete cascade, login text unique not null, name text not null, category text not null, rt int not null check(rt between 1 and 7)
);
create table staff_assignments (
 id uuid primary key references profiles on delete cascade, role text not null check(role in ('Admin','RT','Kader','Puskesmas')), rt int check(rt between 1 and 7),
 check ((role in ('RT','Kader'))=(rt is not null))
);
create sequence report_seq;
create table reports (
 id uuid primary key default gen_random_uuid(), code text unique not null default ('KTR-'||to_char(now() at time zone 'Asia/Jakarta','YYYY')||'-'||to_char(nextval('report_seq'),'FM0000000000')),
 rt int not null check(rt between 1 and 7), kind int not null check(kind between 0 and 4), place text not null check(length(trim(place)) between 2 and 200), story text not null check(length(trim(story)) between 5 and 2000),
 anonymous boolean not null, status int not null default 0 check(status between 0 and 2), created timestamptz default now() not null
);
create table report_owners (report uuid primary key references reports, owner_id uuid references profiles not null);
create table report_history (id bigint generated always as identity primary key, report uuid references reports, actor uuid references profiles, status int, note text check(length(note)<=1000), created timestamptz default now());
create table notifications (id bigint generated always as identity primary key, recipient uuid references profiles, report uuid references reports, status int, seen boolean default false, created timestamptz default now());
create index inbox on notifications(recipient,created desc);
create index owned on report_owners(owner_id);
create table education_progress (student uuid references profiles, lesson int check(lesson between 0 and 3), primary key(student,lesson));
create table quiz_attempts (student uuid references profiles, score int check(score between 0 and 100), created timestamptz default now());
create table audit_logs (actor uuid references profiles, report uuid references reports, created timestamptz default now());
create table updates (id int primary key, version bigint default 0);
insert into updates values (1,0);
do $$ declare t text; begin
 foreach t in array array['profiles','staff_assignments','reports','report_owners','report_history','notifications','education_progress','quiz_attempts','audit_logs','updates'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon,authenticated',t);
 end loop;
end $$;
grant select on updates to authenticated;
create policy updates_read on updates for select to authenticated using (true);
alter publication supabase_realtime add table updates;

create function ktr(action text, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=public,pg_temp as $$
declare
 u uuid:=auth.uid(); me profiles; s staff_assignments; r reports; own uuid; rid uuid:=(payload->>'id')::uuid;
 st int:=(payload->>'status')::int; msg text:=trim(payload->>'note'); staff boolean;
begin
 select * into strict me from profiles where id=u;
 select * into s from staff_assignments where id=u;
 staff:=s.id is not null;
 if action='home' then
 return jsonb_build_object(
 'user',to_jsonb(me)||jsonb_build_object('role',s.role,'area',s.rt),
 'reports',coalesce((select jsonb_agg(jsonb_build_object(
 'id',a.id,'code',a.code,'rt',a.rt,'kind',a.kind,'status',a.status,'mine',b.owner_id=u,
 'created',case when staff or b.owner_id=u then a.created else date_trunc('day',a.created,'Asia/Jakarta') end,
 'label',case when a.anonymous then 'Anonim' else left(p.name,1)||'.' end)
 order by a.created desc) from reports a join report_owners b on b.report=a.id join profiles p on p.id=b.owner_id where s.rt is null or s.rt=a.rt),'[]'),
 'inbox',coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'report',n.report,'status',n.status,'seen',n.seen,'created',n.created,'place',a.place) order by n.id desc)
 from notifications n join reports a on a.id=n.report join report_owners b on b.report=a.id where n.recipient=u and (b.owner_id=u or (staff and (s.rt is null or a.rt=s.rt)))),'[]'),
 'done',coalesce((select jsonb_agg(lesson) from education_progress where student=u),'[]'),
 'scores',coalesce((select jsonb_agg(score order by created desc) from quiz_attempts where student=u),'[]'));
 elsif action='lesson' then
 insert into education_progress values (u,(payload->>'lesson')::int) on conflict do nothing;
 elsif action='quiz' then
 insert into quiz_attempts(student,score) values(u,(payload->>'score')::int);
 elsif action='create' and not staff then
 insert into reports(id,rt,kind,place,story,anonymous) values(rid,(payload->>'rt')::int,(payload->>'kind')::int,trim(payload->>'place'),trim(payload->>'story'),(payload->>'anonymous')::boolean)
 on conflict(id) do nothing returning * into r;
 if not found then
 select a.* into strict r from reports a join report_owners b on b.report=a.id where a.id=rid and b.owner_id=u;
 return to_jsonb(r.code);
 end if;
 insert into report_owners values(rid,u);
 insert into report_history(report,actor,status,note) values(rid,u,0,'Laporan diterima. Menunggu verifikasi petugas.');
 insert into notifications(recipient,report,status) select id,rid,0 from staff_assignments where rt is null or rt=r.rt;
 update updates set version=version+1;
 return to_jsonb(r.code);
 else
 select * into strict r from reports where id=rid for update;
 select owner_id into strict own from report_owners where report=rid;
 if own<>u and not (staff and (s.rt is null or s.rt=r.rt)) then raise exception 'Akses ditolak'; end if;
 if action='detail' then
 update notifications set seen=true where recipient=u and report=rid;
 return to_jsonb(r)||jsonb_build_object('name',case when own=u or not r.anonymous then (select name from profiles where id=own) else 'Anonim' end,
 'history',(select jsonb_agg(jsonb_build_object('status',h.status,'note',h.note,'created',h.created,'by',case when h.status=0 then 'Pelapor' else p.name end) order by h.id) from report_history h join profiles p on p.id=h.actor where h.report=rid));
 elsif action='reveal' and staff and s.role in ('RT','Kader','Puskesmas') then
 insert into audit_logs(actor,report) values(u,rid);
 return (select jsonb_build_object('name',name,'rt',rt) from profiles where id=own);
 elsif action='update' and staff then
 if st is null or st not in (1,2) or st<r.status or st>r.status+1 or ((st=2 or st=r.status) and coalesce(msg,'')='') then raise exception 'Periksa status dan catatan'; end if;
 update reports set status=st where id=rid;
 insert into report_history(report,actor,status,note) values(rid,u,st,coalesce(nullif(msg,''),'Laporan telah diverifikasi.'));
 insert into notifications(recipient,report,status) values(own,rid,st);
 update updates set version=version+1;
 else raise exception 'Akses ditolak'; end if;
 end if;
 return 'true'::jsonb;
end $$;
revoke all on function ktr(text,jsonb) from public,anon;
grant execute on function ktr(text,jsonb) to authenticated;


grant select, insert on profiles,staff_assignments to service_role;
