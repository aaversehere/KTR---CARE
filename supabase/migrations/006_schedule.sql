create extension if not exists pg_cron;
select cron.schedule('ktr-purge-trash','*/5 * * * *','select public.purge_trash()');
