import { randomBytes } from "node:crypto";
import { client } from "./manage.mjs";
import { digest } from "./registration.mjs";

const [op, login, role, rt] = process.argv.slice(2);
if (!/^[a-z0-9_-]{3,32}$/.test(login || "")) throw Error("ID tidak valid");
const secret = randomBytes(20).toString("base64url");
if (process.env.KTR_LOCAL_OWNER === "1") {
  const { open } = await import("../local/db.mjs");
  const { invite, password } = await import("../local/auth.mjs");
  const { db } = await open(".local/mandiri");
  try {
    const current = (
      await db.query("select id from profiles where login=$1", [login])
    ).rows[0];
    if (op === "invite" && !current)
      await invite(db, login, role, Number(rt), secret);
    else if (op === "recover" && current)
      await password(db, current.id, secret);
    else throw Error("Periksa ID dan operasi");
  } finally {
    await db.close();
  }
} else {
  process.loadEnvFile(".env.local");
  const db = client();
  const { data } = await db
    .from("profiles")
    .select("id")
    .eq("login", login)
    .maybeSingle()
    .throwOnError();
  if (op === "invite" && !data) {
    await db
      .from("activation_keys")
      .insert({ login, role, rt: Number(rt), digest: digest(secret) })
      .throwOnError();
  } else if (op === "recover" && data) {
    const { error } = await db.auth.admin.updateUserById(data.id, {
      password: secret,
    });
    if (error) throw error;
  } else throw Error("Periksa operasi dan ID.");
}
console.log("Serahkan secara privat kepada pemilik ID", login, secret);
