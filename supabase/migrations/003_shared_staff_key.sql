create table public.staff_key (
 id boolean primary key default true check(id),
 digest text not null check(length(digest)=64)
);
alter table staff_key enable row level security;
revoke all on staff_key from public,anon,authenticated;
grant select,insert,update on staff_key to service_role;

create or replace function register_profile(uid uuid, handle text, fullname text, category_name text, region int, requested text, proof text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if handle !~ '^[a-z0-9_-]{3,32}$' or length(trim(fullname)) not between 2 and 80 then raise exception 'Invalid account'; end if;
 if requested is not null then
 if not exists(select from staff_key where id and digest=proof) then
  raise exception 'Invalid activation';
 end if;
 elsif category_name not in ('Remaja','Warga umum','Kader kesehatan','Tenaga kesehatan') then
 raise exception 'Reserved account';
 end if;
 insert into profiles(id,login,name,category,rt) values(uid,handle,trim(fullname),case when requested is null then category_name else 'Petugas' end,region);
 if requested is not null then
 insert into staff_assignments(id,role,rt) values(uid,requested,case when requested in ('RT','Kader') then region end);
 end if;
end $$;
revoke all on function register_profile(uuid,text,text,text,int,text,text) from public,anon,authenticated;
grant execute on function register_profile(uuid,text,text,text,int,text,text) to service_role;
