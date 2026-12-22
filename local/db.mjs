import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";

export async function open(path) {
  const db = new PGlite(path);
  if (
    !(await db.query("select to_regclass('public.profiles') as p")).rows[0].p
  ) {
    await db.transaction(async (t) => {
      await t.exec(
        "create schema auth;create role anon; create role authenticated;create role service_role;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid')::uuid $$;",
      );
      await t.exec(
        readFileSync("supabase/migrations/001_core.sql", "utf8").replace(
          "alter publication supabase_realtime add table updates;",
          "",
        ),
      );
      await t.exec(
        readFileSync("supabase/migrations/002_registration.sql", "utf8"),
      );
      await t.exec(
        "create table credentials (id uuid primary key references auth.users,salt text,hash text)",
      );
    });
  }
  if (
    !(await db.query("select to_regclass('public.staff_key') as p")).rows[0].p
  ) {
    await db.transaction((t) =>
      t.exec(
        readFileSync("supabase/migrations/003_shared_staff_key.sql", "utf8"),
      ),
    );
  }
  await db.exec(
    readFileSync("supabase/migrations/005_accounts_trash.sql", "utf8"),
  );
  await db.exec(
    readFileSync("supabase/migrations/007_settings_quiz.sql", "utf8"),
  );
  const rpc = (id, action, payload = {}) =>
    db.transaction(async (t) => {
      await t.query("select set_config('app.uid',$1,true)", [id]);
      await t.exec("set local role authenticated");
      return (
        await t.query("select ktr($1,$2) result", [
          action,
          JSON.stringify(payload),
        ])
      ).rows[0].result;
    });
  return { db, rpc };
}
