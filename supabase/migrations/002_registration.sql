create table public.activation_keys(
 login text primary key check(login ~ '^[a-z0-9_-]{3,32}$'),
 digest text unique not null,
 role text not null check(role in ('Admin','Puskesmas','RT','Kader')),
 rt int not null check(rt between 1 and 7),
 used_at timestamptz
);
alter table activation_keys enable row level security;
revoke all on activation_keys from public,anon,authenticated;
grant insert,select on activation_keys to service_role;
create function register_profile(uid uuid, handle text, fullname text, category_name text, region int, requested text, proof text)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if handle !~ '^[a-z0-9_-]{3,32}$' or length(trim(fullname)) not between 2 and 80 then raise exception 'Invalid account'; end if;
 if requested is not null then
 update activation_keys set used_at=now() where login=handle and role=requested and rt=region and digest=proof and used_at is null;
 if not found then raise exception 'Invalid activation'; end if;
 elsif exists(select from activation_keys where login=handle) or category_name not in ('Remaja','Warga umum','Kader kesehatan','Tenaga kesehatan') then
 raise exception 'Reserved account';
 end if;
 insert into profiles(id,login,name,category,rt) values(uid,handle,trim(fullname),case when requested is null then category_name else 'Petugas' end,region);
 if requested is not null then
 insert into staff_assignments(id,role,rt) values(uid,requested,case when requested in ('RT','Kader') then region end);
 end if;
end $$;
revoke all on function register_profile(uuid,text,text,text,int,text,text) from public,anon,authenticated;
grant execute on function register_profile(uuid,text,text,text,int,text,text) to service_role;
