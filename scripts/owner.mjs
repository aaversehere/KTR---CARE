import { randomBytes } from "node:crypto";
import { client } from "./manage.mjs";
import { digest } from "./registration.mjs";
const [op, name, area] = process.argv.slice(2);
if (op !== "shared" && !(op === "recover" && name && /^[1-7]$/.test(area)))
  throw Error("Gunakan shared atau recover Nama RT");
const secret =
  op === "shared"
    ? "KTR-" +
      randomBytes(12).toString("hex").toUpperCase().match(/.{6}/g).join("-")
    : randomBytes(20).toString("base64url");
if (process.env.KTR_LOCAL_OWNER === "1") {
  const { open } = await import("../local/db.mjs");
  const { setStaffKey, password } = await import("../local/auth.mjs");
  const { db } = await open(".local/mandiri");
  try {
    if (op === "shared") await setStaffKey(db, secret);
    else {
      const user = (
        await db.query("select id from profiles where name=$1 and rt=$2", [
          name,
          area,
        ])
      ).rows[0];
      if (!user) throw Error("Nama tidak terdaftar");
      await password(db, user.id, secret);
    }
  } finally {
    await db.close();
  }
} else {
  process.loadEnvFile(".env.local");
  const db = client();
  if (op === "shared")
    await db
      .from("staff_key")
      .upsert({ id: true, digest: digest(secret) })
      .throwOnError();
  else {
    const { data } = await db
      .from("profiles")
      .select("id")
      .eq("name", name)
      .eq("rt", Number(area))
      .single()
      .throwOnError();
    const { error } = await db.auth.admin.updateUserById(data.id, {
      password: secret,
    });
    if (error) throw error;
  }
}
console.log(secret);
