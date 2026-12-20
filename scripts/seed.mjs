import { client, createUser } from "./manage.mjs";
import { accounts } from "./accounts.mjs";
import { randomBytes } from "node:crypto";
import { mkdirSync, appendFileSync } from "node:fs";
process.loadEnvFile(".env.local");
const db = client();
mkdirSync(".local", { recursive: true });
for (let [login, name, rt, category, role] of accounts) {
  const { data } = await db
    .from("profiles")
    .select("id")
    .eq("login", login)
    .throwOnError();
  if (data.length) continue;
  const password = randomBytes(15).toString("base64url");
  await createUser(db, { login, name, rt, category, role, password });
  appendFileSync(".local/akses.txt", login + " " + password + "\n");
  console.log("Dibuat", login);
}
