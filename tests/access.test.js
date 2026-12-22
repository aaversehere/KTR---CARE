import { accounts } from "./fixtures.mjs";
import { signup, setStaffKey, login } from "../local/auth.mjs";
import { test, expect } from "vitest";
import { open } from "../local/db.mjs";
test("Hak akses, privasi anonim, notifikasi dan progres", async () => {
  const { db, rpc } = await open();
  try {
    const password = crypto.randomUUID();
    const activation = crypto.randomUUID();
    await expect(login(db, { name: "Ratna Dewi", password })).rejects.toThrow();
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
    expect((await login(db, { name: "Ratna Dewi", password })).name).toBe(
      "Ratna Dewi",
    );
    const users = Object.fromEntries(
      (await db.query("select name,id from profiles")).rows.map((p) => [
        accounts.find((a) => a[1] === p.name)?.[0] || "rt07",
        p.id,
      ]),
    );
    const call = (l, a = "home", payload) => rpc(users[l], a, payload);
    const id = crypto.randomUUID(),
      body = {
        id,
        kind: 0,
        setting: 2,
        rt: 3,
        place: "Lokasi privat",
        story: "Kronologi privat",
        anonymous: true,
      };
    await expect(
      call("warga03", "create", { ...body, setting: 9 }),
    ).rejects.toThrow();
    await expect(
      call("warga03", "create", { ...body, setting: null }),
    ).rejects.toThrow();
    const code = await call("warga03", "create", body);
    expect(await call("warga03", "create", body)).toBe(code);
    const feed = await call("warga01");
    expect(feed.reports).toHaveLength(1);
    expect(feed.reports[0].setting).toBe(2);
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
    const attempt = {
      score: 90,
      id: crypto.randomUUID(),
      questions: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    };
    await call("warga03", "quiz", attempt);
    await call("warga03", "quiz", attempt);
    expect((await call("warga03")).lastQuiz).toEqual(attempt.questions);
    expect((await call("warga03")).scores).toEqual([90]);
    await expect(
      db.transaction(async (t) =>
        t.exec("set local role authenticated;select * from report_owners"),
      ),
    ).rejects.toThrow();

    const dup = {
      name: "  RATNA   Dewi ",
      password: "abcdef",
      confirm: "abcdef",
      category: "Remaja",
      rt: 3,
    };
    await signup(db, dup);
    await expect(login(db, dup)).resolves.toMatchObject({ rt: 3 });
    await expect(login(db, { ...dup, rt: undefined })).rejects.toThrow(
      "RT_REQUIRED",
    );
    await expect(signup(db, { ...dup, rt: 1 })).rejects.toThrow();
    await expect(
      signup(db, { ...dup, rt: 4, password: "12345", confirm: "12345" }),
    ).rejects.toThrow();
    expect(JSON.stringify(await call("admin05", "export"))).not.toMatch(
      /Raka|warga03/,
    );
    for (const l of ["warga03", "rt01", "kader03", "puskesmas"]) {
      await expect(call(l, "export")).rejects.toThrow();
      await expect(call(l, "trash_list")).rejects.toThrow();
    }
    const trash = { id, note: "Duplikat" };
    for (const l of ["warga03", "rt01"])
      await expect(call(l, "trash", trash)).rejects.toThrow();
    await expect(call("admin05", "trash", { id, note: " " })).rejects.toThrow();
    await call("rt03", "trash", trash);
    expect(await call("admin05", "export")).toHaveLength(0);
    expect((await call("warga03")).inbox).toHaveLength(0);
    await expect(call("puskesmas", "detail", { id })).rejects.toThrow();
    await expect(call("rt03", "restore", { id })).rejects.toThrow();
    await db.exec("select purge_trash()");
    await call("admin05", "restore", { id });
    expect((await call("warga03")).inbox).toHaveLength(2);
    await call("kader03", "trash", trash);
    await db.exec(
      "update reports set deleted_at=now()-interval '31 days' where deleted_at is not null",
    );
    await expect(call("admin05", "restore", { id })).rejects.toThrow();
    await db.exec("select purge_trash()");
    expect((await db.query("select id from reports")).rows).toHaveLength(0);
  } finally {
    await db.close();
  }
}, 30000);
