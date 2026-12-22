import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { open } from "../local/db.mjs";
test("Hanya laporan lama dihapus satu kali", async () => {
  const { db } = await open();
  try {
    const reset = readFileSync("scripts/reset-legacy.sql", "utf8");
    await db.exec(`insert into reports(id,rt,kind,place,story,anonymous,deleted_at,setting)
values(gen_random_uuid(),1,0,'Pasar','Laporan lama',true,null,null),
(gen_random_uuid(),2,0,'Kantor','Di sampah',true,now(),null),
(gen_random_uuid(),3,1,'Sekolah','Laporan baru',true,null,2);`);
    await db.exec(reset);
    await db.exec(reset);
    expect((await db.query("select setting from reports")).rows).toEqual([
      { setting: 2 },
    ]);
    expect((await db.query("select removed from ktr_cutover")).rows).toEqual([
      { removed: 2 },
    ]);
  } finally {
    await db.close();
  }
}, 30000);
