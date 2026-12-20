import { accounts } from "./fixtures.mjs";
import { signup, setStaffKey, login } from "../local/auth.mjs";
import { test, expect } from "vitest";
import { open } from "../local/db.mjs";
test("Hak akses, privasi anonim, notifikasi dan progres", async () => {
  const { db, rpc } = await open();
  try {
    const password = crypto.randomUUID();
    const activation = crypto.randomUUID();
    await expect(login(db, { login: "admin05", password })).rejects.toThrow();
    await setStaffKey(db, activation);
    for (const [login, name, rt, category, role] of accounts) {
      const input = {
        login,
        name,
        rt,
        category,
        role,
        password,
        confirm: password,
        activation,
      };
      if (role) {
        await expect(
          signup(db, { ...input, activation: crypto.randomUUID() }),
        ).rejects.toThrow();
        await expect(
          signup(db, { ...input, activation: "" }),
        ).rejects.toThrow();
      }
      await signup(db, input);
      await expect(signup(db, input)).rejects.toThrow();
    }
    const replacement = crypto.randomUUID();
    await setStaffKey(db, replacement);
    const other = {
      name: "Pengurus lain",
      role: "RT",
      login: "rt07",
      rt: 7,
      password,
      confirm: password,
      activation,
    };
    await expect(signup(db, other)).rejects.toThrow();
    await signup(db, { ...other, activation: replacement });
    await expect(
      db.transaction((t) =>
        t.exec("set local role authenticated; select * from staff_key"),
      ),
    ).rejects.toThrow();
    expect((await login(db, { login: "admin05", password })).login).toBe(
      "admin05",
    );
    const users = Object.fromEntries(
      (await db.query("select login,id from profiles")).rows.map((p) => [
        p.login,
        p.id,
      ]),
    );
    const call = (l, a = "home", payload) => rpc(users[l], a, payload);
    const id = crypto.randomUUID(),
      body = {
        id,
        kind: 0,
        rt: 3,
        place: "Lokasi privat",
        story: "Kronologi privat",
        anonymous: true,
      };
    const code = await call("warga03", "create", body);
    expect(await call("warga03", "create", body)).toBe(code);
    const feed = await call("warga01");
    expect(feed.reports).toHaveLength(1);
    expect(JSON.stringify(feed)).not.toMatch(/Raka|privat|warga03/);
    for (const l of ["warga01", "rt01"])
      await expect(call(l, "detail", { id })).rejects.toThrow();
    for (const l of ["admin05", "warga01", "rt01", "warga03"])
      await expect(call(l, "reveal", { id })).rejects.toThrow();
    for (const l of ["rt03", "kader03", "puskesmas"])
      expect((await call(l, "reveal", { id })).name).toMatch(/Raka/);
    expect((await db.query("select * from audit_logs")).rows).toHaveLength(3);
    expect((await call("rt01")).inbox).toHaveLength(0);
    expect((await call("admin05")).inbox[0].seen).toBe(false);
    expect((await call("admin05", "detail", { id })).name).toBe("Anonim");
    expect((await call("admin05")).inbox[0].seen).toBe(true);
    await expect(
      call("warga03", "update", { id, status: 1 }),
    ).rejects.toThrow();
    await call("rt03", "update", { id, status: 1 });
    await expect(
      call("admin05", "update", { id, status: 2 }),
    ).rejects.toThrow();
    await call("admin05", "update", { id, status: 2, note: "Sudah ditangani" });
    expect((await call("warga03", "detail", { id })).history.at(-1).note).toBe(
      "Sudah ditangani",
    );
    expect((await call("warga03")).inbox).toHaveLength(2);
    await call("warga03", "lesson", { lesson: 1 });
    await call("warga03", "quiz", { score: 90 });
    expect((await call("warga03")).scores).toEqual([90]);
    await expect(
      db.transaction(async (t) =>
        t.exec("set local role authenticated;select * from report_owners"),
      ),
    ).rejects.toThrow();
  } finally {
    await db.close();
  }
}, 30000);
