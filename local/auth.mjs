import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import {
  validate,
  digest,
  choose,
  cleanName,
} from "../scripts/registration.mjs";
export async function setStaffKey(db, key) {
  if (!key || key.length < 16) throw Error("Kunci tidak valid");
  await db.query(
    "insert into staff_key(id,digest) values(true,$1) on conflict(id) do update set digest=excluded.digest",
    [digest(key)],
  );
}
export async function password(db, id, secret) {
  if (
    typeof secret !== "string" ||
    secret.length < 6 ||
    Buffer.byteLength(secret) > 72
  )
    throw Error();
  const salt = randomBytes(16).toString("hex");
  await db.query(
    "insert into credentials values($1,$2,$3) on conflict(id) do update set hash=excluded.hash,salt=excluded.salt",
    [id, salt, scryptSync(secret, salt, 64).toString("hex")],
  );
}
export async function signup(db, p) {
  const input = validate(p);
  const uid = crypto.randomUUID();
  await db.transaction(async (t) => {
    await t.query("insert into auth.users values($1)", [uid]);
    await t.query("select register_profile($1,$2,$3,$4,$5,$6,$7)", [
      uid,
      ...Object.values(input),
    ]);
    await password(t, uid, p.password);
  });
}
export async function login(db, p) {
  const user = choose(
    (
      await db.query(
        "select * from profiles join credentials using(id) where lower(name)=lower($1)",
        [cleanName(p.name)],
      )
    ).rows,
    p.rt,
  );
  if (
    !user ||
    !timingSafeEqual(
      Buffer.from(user.hash, "hex"),
      scryptSync(p.password, user.salt, 64),
    )
  )
    throw Error();
  return user;
}
