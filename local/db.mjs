import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { accounts } from "../scripts/accounts.mjs";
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
      for (const [login, name, rt, category, role] of accounts) {
        let id = crypto.randomUUID();
        await t.query("insert into auth.users values($1)", [id]);
        await t.query("insert into profiles values($1,$2,$3,$4,$5)", [
          id,
          login,
          name,
          category,
          rt,
        ]);
        if (role)
          await t.query("insert into staff_assignments values($1,$2,$3)", [
            id,
            role,
            ["RT", "Kader"].includes(role) ? rt : null,
          ]);
      }
    });
  }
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
