// Only for synthetic examples in the single-browser preview. No privileged data.
import type { Detail, Home, User } from "./data";
import { accounts } from "../scripts/accounts.mjs";
const users: User[] = accounts.map(([login, name, rt, category, role]) => ({
  id: login,
  login,
  name,
  rt,
  category,
  role: role || null,
  area: role === "RT" || role === "Kader" ? rt : null,
}));
type Demo = {
  reports: (Detail & { owner: string })[];
  notes: (Home["inbox"][number] & { recipient: string })[];
  lessons: Record<string, number[]>;
  scores: Record<string, number[]>;
  audit: unknown[];
};
const key = "ktr.simulasi.1",
  session = "ktr.demo.user";
function initial(): Demo {
  const db: Demo = {
    reports: [],
    notes: [],
    lessons: {},
    scores: {},
    audit: [],
  };
  for (let i = 0; i < 14; i++) {
    const rt = [1, 3, 5, 2, 7, 4, 3, 6, 5, 1, 3, 2, 4, 3][i],
      status = [0, 1, 2, 1, 2, 0, 2, 0, 1, 2, 1, 2, 2, 2][i],
      anonymous = i % 3 === 1;
    const created = new Date(Date.now() - (i + 1) * 86400000).toISOString(),
      id = crypto.randomUUID();
    db.reports.push({
      id,
      rt,
      status,
      created,
      anonymous,
      code: "KTR-DEMO-" + (14 - i),
      name: anonymous ? "Anonim" : "Warga contoh",
      label: anonymous ? "Anonim" : "W.",
      kind: i % 5,
      mine: false,
      owner: "contoh",
      place: "Fasilitas bersama RT 0" + rt,
      story: "Contoh laporan untuk latihan petugas RW 05.",
      history: [
        { created, by: "Pelapor", note: "Laporan contoh diterima.", status: 0 },
        ...(status
          ? [
              {
                created,
                by: "Petugas",
                note:
                  status === 2
                    ? "Edukasi telah dilakukan."
                    : "Laporan telah diverifikasi.",
                status,
              },
            ]
          : []),
      ],
    });
  }
  return db;
}
export async function demo(action: string, p: Record<string, any>) {
  if (action === "logout") {
    sessionStorage.removeItem(session);
    return;
  }
  const login = action === "login" ? p.login : sessionStorage.getItem(session);
  const u = users.find((a) => a.login === login);
  if (!u) throw Error("Akun tidak ditemukan");
  if (action === "login") {
    if (p.password !== "DemoRW05!") throw Error("Sandi salah");
    sessionStorage.setItem(session, u.login);
    return;
  }
  const run = () => {
    const raw = localStorage.getItem(key);
    const db: Demo = raw ? JSON.parse(raw) : initial();
    const save = () => localStorage.setItem(key, JSON.stringify(db));
    if (!raw) save();
    const reports = db.reports.filter((r) => !u.area || r.rt === u.area);
    const created = new Date().toISOString();
    function notify(recipient: string, status: number, place: string) {
      db.notes.unshift({
        recipient,
        id: db.notes.length + 1,
        report: p.id,
        status,
        place,
        seen: false,
        created,
      });
    }
    if (action === "home")
      return {
        user: u,
        reports: reports.map(
          ({ id, rt, kind, status, code, created, label, owner }) => ({
            id,
            rt,
            kind,
            status,
            code,
            created,
            label,
            mine: owner === login,
          }),
        ),
        inbox: db.notes.filter((n) => n.recipient === login),
        scores: db.scores[login] || [],
        done: db.lessons[login] || [],
      };
    if (action === "lesson") {
      db.lessons[login] = Array.from(
        new Set([...(db.lessons[login] || []), p.lesson]),
      );
      save();
      return;
    }
    if (action === "quiz") {
      (db.scores[login] ??= []).unshift(p.score);
      save();
      return;
    }
    if (action === "create" && !u.role) {
      const prior = reports.find((r) => r.id === p.id);
      if (prior) return prior.code;
      const code =
        "KTR-" +
        new Date().getFullYear() +
        "-" +
        String(reports.length + 1).padStart(5, "0");
      db.reports.unshift({
        id: p.id,
        code,
        rt: +p.rt,
        kind: +p.kind,
        status: 0,
        created,
        mine: true,
        place: p.place,
        story: p.story,
        anonymous: p.anonymous,
        owner: login,
        name: p.anonymous ? "Anonim" : u.name,
        label: p.anonymous ? "Anonim" : u.name[0] + ".",
        history: [
          {
            created,
            by: "Pelapor",
            note: "Laporan diterima. Menunggu verifikasi petugas.",
            status: 0,
          },
        ],
      });
      users
        .filter((a) => a.role && (!a.area || a.area === +p.rt))
        .forEach((a) => notify(a.login, 0, p.place));
      save();
      return code;
    }
    const r = reports.find((a) => a.id === p.id);
    if (!r || (!u.role && r.owner !== login)) throw Error("Akses ditolak");
    if (action === "detail") {
      let changed = false;
      for (const n of db.notes)
        if (n.report === r.id && n.recipient === login && !n.seen) {
          n.seen = true;
          changed = true;
        }
      if (changed) save();
      return { ...r, name: r.owner === login ? u.name : r.name };
    }
    if (action === "reveal" && u.role && u.role !== "Admin") {
      db.audit.push({ created, login, id: p.id });
      save();
      const owner = users.find((a) => a.login === r.owner);
      return { name: owner?.name || "Warga contoh", rt: owner?.rt || r.rt };
    }
    if (action === "update" && u.role) {
      const status = +p.status;
      if (
        ![1, 2].includes(status) ||
        status < r.status ||
        status > r.status + 1 ||
        (r.status > 0 && !p.note.trim())
      )
        throw Error("Status tidak sesuai");
      r.status = status;
      r.history.push({
        created,
        by: u.name,
        note: p.note.trim() || "Laporan telah diverifikasi.",
        status,
      });
      notify(r.owner, status, r.place);
      save();
      return;
    }
    throw Error("Akses ditolak");
  };
  return navigator.locks ? navigator.locks.request(key, run) : run();
}
