create unique index if not exists profile_name_rt on profiles(lower(name),rt);
create or replace function account_matches(fullname text) returns table(login text,rt int)
language sql security definer set search_path=public,pg_temp as $fn$
 select p.login,p.rt from profiles p where lower(p.name)=lower(fullname)
$fn$;
revoke all on function account_matches(text) from public,anon,authenticated;
grant execute on function account_matches(text) to service_role;

alter table reports add column if not exists deleted_at timestamptz,
 add column if not exists deleted_by uuid references profiles,
 add column if not exists delete_reason text;

create or replace function purge_trash() returns void language plpgsql security definer set search_path=public,pg_temp as $fn$
declare ids uuid[];
begin
 select array(select id from reports where deleted_at<=now()-interval '30 days' for update) into ids;
 delete from notifications where report=any(ids);
 delete from report_history where report=any(ids);
 delete from audit_logs where report=any(ids);
 delete from report_owners where report=any(ids);
 delete from reports where id=any(ids);
end $fn$;
revoke all on function purge_trash() from public,anon,authenticated;

create or replace function ktr(action text, payload jsonb default '{}') returns jsonb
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
 'user',(to_jsonb(me)-'login')||jsonb_build_object('role',s.role,'area',s.rt),
 'reports',coalesce((select jsonb_agg(jsonb_build_object(
 'id',a.id,'code',a.code,'rt',a.rt,'kind',a.kind,'status',a.status,'mine',b.owner_id=u,
 'created',case when staff or b.owner_id=u then a.created else date_trunc('day',a.created,'Asia/Jakarta') end,
 'label',case when a.anonymous then 'Anonim' else left(p.name,1)||'.' end)
 order by a.created desc) from reports a join report_owners b on b.report=a.id join profiles p on p.id=b.owner_id where a.deleted_at is null and (s.rt is null or s.rt=a.rt)),'[]'),
 'inbox',coalesce((select jsonb_agg(jsonb_build_object('id',n.id,'report',n.report,'status',n.status,'seen',n.seen,'created',n.created,'place',a.place) order by n.id desc)
 from notifications n join reports a on a.id=n.report join report_owners b on b.report=a.id where a.deleted_at is null and n.recipient=u and (b.owner_id=u or (staff and (s.rt is null or a.rt=s.rt)))),'[]'),
 'done',coalesce((select jsonb_agg(lesson) from education_progress where student=u),'[]'),
 'scores',coalesce((select jsonb_agg(score order by created desc) from quiz_attempts where student=u),'[]'));

 elsif action='trash_list' and s.role='Admin' then
 return coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'code',a.code,'rt',a.rt,'kind',a.kind,'reason',a.delete_reason,'by',p.name,'expires',a.deleted_at+interval '30 days') order by a.deleted_at desc) from reports a join profiles p on p.id=a.deleted_by where a.deleted_at>now()-interval '30 days'),'[]');
 elsif action='export' and s.role='Admin' then
 return coalesce((select jsonb_agg(jsonb_build_object('code',a.code,'created',a.created,'rt',a.rt,'kind',a.kind,'place',a.place,'status',a.status,'history',
 (select jsonb_agg(jsonb_build_object('status',h.status,'created',h.created,'note',h.note) order by h.id) from report_history h where h.report=a.id and h.status>0)) order by a.created desc) from reports a where a.deleted_at is null),'[]');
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
 update updates set version=version+1 where id=1;
 return to_jsonb(r.code);
 else
 select * into strict r from reports where id=rid for update;
 select owner_id into strict own from report_owners where report=rid;
 if own<>u and not (staff and (s.rt is null or s.rt=r.rt)) then raise exception 'Akses ditolak'; end if;

 if action='restore' and s.role='Admin' and r.deleted_at>now()-interval '30 days' then
 update reports set deleted_at=null,deleted_by=null,delete_reason=null where id=rid;
 update updates set version=version+1 where id=1;
 elsif r.deleted_at is not null then raise exception 'Laporan sudah dihapus';
 elsif action='trash' and staff then
 if nullif(btrim(regexp_replace(msg,'[[:space:]]+',' ','g')),'') is null or length(msg)>500 then raise exception 'Alasan wajib'; end if;
 update reports set deleted_at=now(),deleted_by=u,delete_reason=msg where id=rid;
 update updates set version=version+1 where id=1;
 elsif action='detail' then
 update notifications set seen=true where recipient=u and report=rid;
 return (to_jsonb(r)-'deleted_by'-'delete_reason'-'deleted_at')||jsonb_build_object('name',case when own=u or not r.anonymous then (select name from profiles where id=own) else 'Anonim' end,
 'history',(select jsonb_agg(jsonb_build_object('status',h.status,'note',h.note,'created',h.created,'by',case when h.status=0 then 'Pelapor' else p.name end) order by h.id) from report_history h join profiles p on p.id=h.actor where h.report=rid));
 elsif action='reveal' and staff and s.role in ('RT','Kader','Puskesmas') then
 insert into audit_logs(actor,report) values(u,rid);
 return (select jsonb_build_object('name',name,'rt',rt) from profiles where id=own);
 elsif action='update' and staff then
 if st is null or st not in (1,2) or st<r.status or st>r.status+1 or ((st=2 or st=r.status) and coalesce(msg,'')='') then raise exception 'Periksa status dan catatan'; end if;
 update reports set status=st where id=rid;
 insert into report_history(report,actor,status,note) values(rid,u,st,coalesce(nullif(msg,''),'Laporan telah diverifikasi.'));
 insert into notifications(recipient,report,status) values(own,rid,st);
 update updates set version=version+1 where id=1;
 else raise exception 'Akses ditolak'; end if;
 end if;
 return 'true'::jsonb;
end $$;
