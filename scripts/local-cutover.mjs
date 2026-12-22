import { open } from "../local/db.mjs";
import { existsSync, readFileSync } from "node:fs";
const root = ".local/mandiri";
if (!existsSync(root + "/PG_VERSION"))
  throw Error("Basis data mandiri belum ditemukan");
const { db } = await open(root);
try {
  const count = async () =>
    console.table(
      (
        await db.query(
          "select count(*) as laporan,count(deleted_at) as sampah,(select count(*) from profiles) as akun,(select count(*) from quiz_attempts) as kuis from reports",
        )
      ).rows,
    );
  await count();
  if (process.argv[2] === "--apply") {
    await db.exec(readFileSync("scripts/reset-legacy.sql", "utf8"));
    await count();
  }
} finally {
  await db.close();
}
