import { AdminTools, TrashAction, Welcome } from "./Tools";
import { Login, brand as logo } from "./Login";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "motion/react";
import { Bar } from "react-chartjs-2";
import type { Plugin } from "chart.js";
import "chart.js/auto";
import {
  House,
  BookOpen,
  Plus,
  History,
  UserRound,
  LogOut,
  Bell,
  ClipboardList,
  Clock3,
  LoaderCircle,
  CheckCheck,
  ArrowRight,
  ChevronRight,
  MapPin,
  LockKeyhole,
  Eye,
  EyeOff,
  MessageSquareText,
  Send,
  ArrowLeft,
  Volume2,
  Inbox,
  ChartColumn,
  Check,
  Info,
  Lightbulb,
} from "lucide-react";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import {
  api,
  available,
  listen,
  kinds,
  settings,
  settingName,
  states,
  rts,
  rt,
  date,
  type Home,
  type Report,
  type Detail,
  type User,
} from "./data";
import { Learn } from "./learn";
type Go = (s: string) => void;
const colors = ["#f5aa38", "#4896e7", "#13ad8c"];
const pill = (n: number) => <span className={"pill p" + n}>{states[n]}</span>;
const options = rts.map((n) => (
  <option key={n} value={n}>
    {rt(n)}
  </option>
));
function Rows({
  items,
  staff,
  go,
}: {
  items: Report[];
  staff: boolean;
  go: Go;
}) {
  return (
    <>
      {!items.length && (
        <div className="empty">
          <Inbox />
          Belum ada laporan yang sesuai.
        </div>
      )}
      {items.map((a) => (
        <button
          key={a.id}
          className="row"
          disabled={!a.mine && !staff}
          onClick={() => go(a.id)}
        >
          <span className="rt">{rt(a.rt)}</span>
          <div>
            <b>{kinds[a.kind]}</b>
            <small>{settingName(a.setting)}</small>
            <p>
              {date(a.created, false)} · {a.mine ? "Saya" : a.label}
            </p>
          </div>
          {pill(a.status)}
          {(a.mine || staff) && <ChevronRight />}
        </button>
      ))}
    </>
  );
}
function Dashboard({ h, go, list, refresh, say }: Props & { list: boolean }) {
  const u = h.user,
    staff = !!u.role,
    [setting, pickSetting] = useState(0),
    [region, R] = useState(0),
    [status, S] = useState(-1),
    [query, Q] = useState("");
  const filtered = h.reports.filter(
    (a) =>
      (!list || staff || a.mine) &&
      (!region || a.rt === region) &&
      (status < 0 || a.status === status) &&
      a.code.toLowerCase().includes(query.toLowerCase()),
  );
  const items = filtered.filter((a) => !setting || a.setting === setting);
  const areas = rts.filter(
    (i) => (!u.area || i === u.area) && (!region || i === region),
  );
  const byArea = areas.map((id) => ({
    id,
    count: items.filter((r) => r.rt === id).length,
  }));
  const peak = Math.max(0, ...byArea.map((a) => a.count));
  const counts = states.map(
    (_, i) => items.filter((a) => a.status === i).length,
  );
  return (
    <>
      {!list && !staff && (
        <div className="hero">
          <div>
            <small>
              <MapPin /> RW 05 · {rt(u.rt)}
            </small>
            <h1>Halo, {u.name.split(" ")[0]}!</h1>
            <p>
              Mari jaga lingkungan kita
              <br />
              tetap bebas asap rokok.
            </p>
            <button className="primary" onClick={() => go("Lapor")}>
              <Plus />
              Buat laporan
            </button>
          </div>
        </div>
      )}
      {staff && !list && (
        <div className="section">
          <div>
            <h1>Ringkasan wilayah</h1>
            <p>{u.area ? rt(u.area) : "Semua RT"} · RW 05</p>
          </div>
          <button className="primary" onClick={() => go("Laporan")}>
            Kelola laporan <ArrowRight />
          </button>
        </div>
      )}
      <div className="section filter">
        <h2>
          {list
            ? staff
              ? "Kelola laporan"
              : "Laporan saya"
            : "Statistik laporan"}
        </h2>
        <div className="flex flex-wrap gap-2">
          {!u.area && (
            <select
              aria-label="Filter RT"
              value={region}
              onChange={(e) => R(+e.target.value)}
            >
              <option value="0">Semua RT</option>
              {options}
            </select>
          )}
          <select
            aria-label="Filter status"
            value={status}
            onChange={(e) => S(+e.target.value)}
          >
            <option value="-1">Semua status</option>
            {states.map((s, i) => (
              <option value={i} key={i}>
                {s}
              </option>
            ))}
          </select>
          {u.role === "Admin" && (
            <select
              aria-label="Filter tatanan"
              value={setting}
              onChange={(e) => pickSetting(+e.target.value)}
            >
              <option value={0}>Semua tatanan</option>
              {settings.map((s, i) => (
                <option key={s} value={i + 1}>
                  {s}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      {u.role === "Admin" && (
        <AdminTools
          {...{ setting, region, status, refresh, say, query }}
          onSetting={pickSetting}
          version={h.reports.map((x) => x.id).join()}
        />
      )}
      {!list && (
        <>
          <div className="stats">
            {["Total laporan", ...states].map((s, i) => {
              let I = [ClipboardList, Clock3, LoaderCircle, CheckCheck][i];
              return (
                <div className={"card stat s" + i} key={s}>
                  <span>
                    <I />
                  </span>
                  <div>
                    <p>{s}</p>
                    <strong>{i ? counts[i - 1] : items.length}</strong>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="card chart">
            <div className="section">
              <h3>
                Laporan per RT {setting > 0 && " · " + settingName(setting)}
              </h3>
              <div className="legend">
                {states.map((s, i) => (
                  <span key={i}>
                    <i style={{ background: colors[i] }} />
                    {s}
                  </span>
                ))}
              </div>
            </div>
            <p aria-live="polite">
              {peak
                ? "Laporan terbanyak di " +
                  byArea
                    .filter((a) => a.count === peak)
                    .map((a) => rt(a.id))
                    .join(", ") +
                  " (" +
                  peak +
                  " laporan per RT)"
                : "Belum ada laporan untuk pilihan ini."}
            </p>
            <div style={{ height: 195 }}>
              <Bar
                aria-label="Grafik laporan per RT"
                data={{
                  labels: areas.map(rt),
                  datasets: states.map((label, i) => ({
                    label,
                    backgroundColor: colors[i],
                    borderRadius: 6,
                    maxBarThickness: 38,
                    data: areas.map(
                      (n) =>
                        items.filter((a) => a.rt === n && a.status === i)
                          .length,
                    ),
                  })),
                }}
                options={{
                  responsive: true,
                  animation: false,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    x: { stacked: true, grid: { display: false } },
                    y: {
                      stacked: true,
                      beginAtZero: true,
                      suggestedMax: 4,
                      ticks: { precision: 0 },
                      border: { display: false },
                      grid: { color: "#eaf0f2" },
                    },
                  },
                }}
              />
            </div>
          </div>
          {u.role === "Admin" && (
            <SettingsChart
              reports={filtered}
              selected={setting}
              onSelect={pickSetting}
            />
          )}
        </>
      )}
      <div className="card">
        <div className="section">
          <h3>
            {list
              ? "Daftar laporan"
              : staff
                ? "Laporan terbaru"
                : "Monitoring warga"}
          </h3>
          {!list && staff && (
            <button onClick={() => go("Laporan")}>
              Lihat semua <ChevronRight />
            </button>
          )}
        </div>
        {list && (
          <input
            type="search"
            placeholder="Cari nomor laporan"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
        )}
        <Rows items={items} staff={staff} go={go} />
      </div>
    </>
  );
}
type Props = { h: Home; go: Go; refresh: () => Promise<void>; say: Go };
function Submit({ h, go, refresh, say }: Props) {
  const [busy, B] = useState(false),
    [id] = useState(() => crypto.randomUUID()),
    [code, C] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    B(true);
    const f = Object.fromEntries(new FormData(e.currentTarget));
    try {
      C(await api("create", { ...f, id, anonymous: f.anon === "on" }));
      await refresh();
    } catch {
      say("Pengiriman belum terkonfirmasi. Periksa koneksi lalu coba lagi.");
    } finally {
      B(false);
    }
  }
  return code ? (
    <section className="card narrow">
      <CheckCheck />
      <h2>Laporan berhasil dikirim</h2>
      <p>Nomor laporan Anda</p>
      <h3>{code}</h3>
      <button className="primary" onClick={() => go(id)}>
        Pantau laporan <ArrowRight />
      </button>
    </section>
  ) : (
    <form className="card narrow" onSubmit={submit}>
      <h2>Laporkan pelanggaran</h2>
      <p>
        Gunakan fakta yang Anda amati. Hindari nama pribadi dan utamakan
        keselamatan.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <label>
          Wilayah
          <input value="RW 05" readOnly />
        </label>
        <label>
          RT kejadian
          <select name="rt" defaultValue={h.user.rt}>
            {options}
          </select>
        </label>
      </div>
      <label>
        Tatanan KTR
        <select required name="setting" defaultValue="">
          <option disabled value="">
            Pilih tatanan KTR
          </option>
          {settings.map((s, i) => (
            <option key={s} value={i + 1}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <label>
        Jenis pelanggaran
        <select required name="kind" defaultValue="">
          <option disabled value="">
            Pilih jenis pelanggaran
          </option>
          {kinds.map((s, i) => (
            <option key={i} value={i}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <label>
        Titik lokasi
        <input
          required
          name="place"
          minLength={2}
          maxLength={200}
          placeholder="Contoh, sekitar pos ronda"
        />
      </label>
      <label>
        Kronologi
        <textarea
          required
          minLength={5}
          maxLength={2000}
          name="story"
          placeholder="Apa yang terjadi? Kapan Anda melihatnya?"
        />
      </label>
      <label className="check">
        <input type="checkbox" name="anon" />
        Kirim secara anonim
      </label>
      <p className="hint">
        <LockKeyhole /> Dalam mode anonim, hanya pengurus RT dan kader yang
        ditugaskan di RT kejadian serta Puskesmas yang dapat membuka identitas
        Anda. Warga lain melihat label Anonim.
      </p>
      <button className="primary" disabled={busy}>
        <Send />
        {busy ? "Mengirim…" : "Kirim laporan"}
      </button>
    </form>
  );
}
function View({ id, h, go, refresh, say }: Props & { id: string }) {
  const [d, D] = useState<Detail>(),
    [owner, O] = useState(""),
    [busy, B] = useState(false);
  const u = h.user;
  async function load() {
    try {
      if (!h.reports.some((a) => a.id === id)) {
        D(undefined);
        go(h.user.role ? "Laporan" : "Riwayat");
        return;
      }
      D(await api("detail", { id }));
      await refresh();
    } catch {
      say("Detail tidak dapat dimuat.");
    }
  }
  const key = h.inbox.filter((n) => n.report === id).length;
  const status = h.reports.find((a) => a.id === id)?.status;
  useEffect(() => {
    void load();
  }, [id, key, status]);
  async function update(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    B(true);
    try {
      await api("update", { id, ...Object.fromEntries(new FormData(form)) });
      form.reset();
      await load();
      say("Tindak lanjut tersimpan.");
    } catch {
      say("Periksa status dan catatan tindak lanjut.");
    } finally {
      B(false);
    }
  }
  return (
    <div className="narrow">
      <button onClick={() => go(u.role ? "Laporan" : "Riwayat")}>
        <ArrowLeft />
        Kembali ke daftar
      </button>
      {d && (
        <>
          <section className="card">
            <div className="section">
              <b>{d.code}</b>
              {pill(d.status)}
            </div>
            <h2>{kinds[d.kind]}</h2>
            <p>Tatanan KTR · {settingName(d.setting)}</p>
            <p>
              {rt(d.rt)} · RW 05 · {date(d.created)}
            </p>
            <h3>
              <MapPin /> {d.place}
            </h3>
            <p>{d.story}</p>
            <hr />
            <p>Pelapor · {owner || d.name}</p>
            {d.anonymous && u.role && u.role !== "Admin" && !owner && (
              <button
                onClick={async () => {
                  try {
                    const x = await api("reveal", { id });
                    O(x.name + " · " + rt(x.rt));
                  } catch {
                    say("Akses ditolak");
                  }
                }}
              >
                <Eye />
                Buka identitas (akses dicatat)
              </button>
            )}
          </section>
          <section className="card">
            <h3>Riwayat tindak lanjut</h3>
            {d.history.map((a, i) => (
              <div className="event" key={i}>
                {pill(a.status)}
                <p>{a.note}</p>
                <small>
                  {date(a.created)} · {a.by}
                </small>
              </div>
            ))}
          </section>
          {u.role && (
            <form className="card" key={d.status} onSubmit={update}>
              <h3>Verifikasi dan tindak lanjut</h3>
              <label>
                Status
                <select name="status" defaultValue={Math.min(2, d.status + 1)}>
                  {d.status < 2 && <option value="1">Diproses</option>}
                  {d.status > 0 && <option value="2">Selesai</option>}
                </select>
              </label>
              <label>
                Catatan untuk pelapor
                <textarea
                  name="note"
                  required={d.status > 0}
                  maxLength={1000}
                />
              </label>
              <button disabled={busy} className="primary">
                <Check />
                {d.status ? "Simpan perubahan" : "Verifikasi dan proses"}
              </button>
            </form>
          )}
          {u.role && (
            <TrashAction {...{ id, refresh, say, go }} code={d.code} />
          )}
        </>
      )}
    </div>
  );
}
function Profile({ h, say, go }: Props) {
  const u = h.user;
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form));
    try {
      if (f.password !== f.confirm) {
        say("Konfirmasi kata sandi belum sama.");
        return;
      }
      await api("password", { password: f.password });
      form.reset();
      say("Perubahan berhasil disimpan.");
    } catch {
      say("Gagal menyimpan. Periksa data akun.");
    }
  }
  return (
    <div className="narrow">
      <section className="card">
        <h2>{u.name}</h2>
        <p>
          {u.role || u.category} · {rt(u.rt)} RW 05
        </p>
        <button onClick={() => go("Keluar")}>
          <LogOut />
          Keluar
        </button>
      </section>
      {available && (
        <form id="password" className="card" onSubmit={save}>
          <label>
            Sandi baru
            <input
              type="password"
              name="password"
              minLength={6}
              maxLength={72}
              autoComplete="new-password"
              required
            />
          </label>
          <label>
            Konfirmasi sandi baru
            <input
              type="password"
              name="confirm"
              minLength={6}
              maxLength={72}
              autoComplete="new-password"
              required
            />
          </label>
          <button className="primary">Ubah sandi</button>
        </form>
      )}
    </div>
  );
}
function App() {
  const [welcome, W] = useState(false),
    [firstLesson, first] = useState(false);
  const [h, H] = useState<Home>(),
    [page, P] = useState("Beranda"),
    [toast, T] = useState(""),
    [loading, L] = useState(true),
    [offline, F] = useState(false);
  const audio = useRef<AudioContext | null>(null),
    last = useRef<number | null>(null),
    generation = useRef(0),
    version = useRef(0);
  async function refresh() {
    const v = ++version.current,
      g = generation.current;
    try {
      const a: Home = await api("home");
      if (g !== generation.current || v !== version.current) return;
      const newest = a.inbox[0]?.id || 0;
      if (last.current !== null && newest > last.current) {
        const msg = a.user.role
          ? "Laporan baru diterima"
          : "Ada tindak lanjut baru";
        T(msg);
        const ctx = audio.current;
        if (ctx) {
          const osc = ctx.createOscillator(),
            gain = ctx.createGain();
          gain.gain.value = 0.06;
          osc.frequency.value = 740;
          osc.connect(gain).connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.2);
        }
        if ("Notification" in window && Notification.permission === "granted")
          try {
            new Notification("KTR Care", { body: msg });
          } catch {}
      }
      last.current = newest;
      H(a);
      F(false);
    } catch (e) {
      if (e instanceof Error && e.message === "SessionEnded") {
        H(undefined);
        P("Beranda");
        W(false);
        last.current = null;
        return;
      }
      F(true);
    } finally {
      L(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  useEffect(() => {
    if (h) return listen(refresh);
  }, [h?.user.id]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => T(""), 4000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (loading) return <div className="empty">Memuat KTR Care…</div>;
  if (!h)
    return (
      <Login
        start={(a) => {
          W(!a.user.role && !a.done.includes(0));
          last.current = a.inbox[0]?.id || 0;
          F(false);
          H(a);
        }}
      />
    );
  const u = h.user,
    staff = !!u.role,
    unread = h.inbox.filter((n) => !n.seen).length;
  const nav = staff
    ? ["Beranda", "Laporan", "Notifikasi", "Profil"]
    : ["Beranda", "Edukasi", "Lapor", "Riwayat", "Profil"];
  const icons = staff
    ? [ChartColumn, ClipboardList, Bell, UserRound]
    : [House, BookOpen, Plus, History, UserRound];
  async function go(s: string) {
    first(false);
    W(false);
    if (s === "Keluar") {
      generation.current++;
      await api("logout");
      last.current = null;
      H(undefined);
      P("Beranda");
      T("");
      return;
    }
    P(s);
    window.scrollTo(0, 0);
  }
  const props = { h, go, refresh, say: T };
  return (
    <div className={staff ? "app staff" : "app"}>
      {welcome && !h.done.includes(0) && (
        <Welcome
          close={() => W(false)}
          learn={() => {
            W(false);
            first(true);
            P("Edukasi");
            window.scrollTo(0, 0);
          }}
        />
      )}
      <aside>
        {logo}
        <small>{staff ? "RUANG PETUGAS" : "MENU UTAMA"}</small>
        <nav>
          {nav.map((s, i) => {
            const I = icons[i];
            return (
              <button
                key={s}
                className={
                  (page === s ? "active " : "") + (s === "Lapor" ? "add" : "")
                }
                onClick={() => go(s)}
              >
                <I />
                {s}
              </button>
            );
          })}
        </nav>
        <div className="sidefoot">
          <p>
            <MapPin /> RW 05 · {u.role || rt(u.rt)}
          </p>
          <button onClick={() => go("Keluar")}>
            <LogOut />
            Keluar
          </button>
        </div>
      </aside>
      <main>
        <header>
          <h2>
            {page === "Beranda" && staff
              ? "Dashboard petugas"
              : page.length === 36
                ? "Detail laporan"
                : page}
          </h2>
          {logo}
          <button
            className="bell"
            aria-label={"Notifikasi " + unread}
            onClick={() => go("Notifikasi")}
          >
            <Bell />
            {unread > 0 && <sup>{unread}</sup>}
          </button>
          <button className="profile" onClick={() => go("Profil")}>
            <span>{u.name.slice(0, 1)}</span>
            <div>
              {u.name}
              <p>{u.role || u.category}</p>
            </div>
          </button>
        </header>
        <motion.div
          className="content"
          key={page}
          initial={{ opacity: 0, y: 7 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {offline && (
            <p role="alert">Sinkronisasi terputus. Mencoba kembali…</p>
          )}
          {["Beranda", "Riwayat", "Laporan"].includes(page) ? (
            <Dashboard {...props} list={page !== "Beranda"} />
          ) : page === "Lapor" ? (
            <Submit {...props} />
          ) : page === "Edukasi" ? (
            <Learn {...props} first={firstLesson} />
          ) : page === "Profil" ? (
            <Profile {...props} />
          ) : page === "Notifikasi" ? (
            <div className="card">
              <div className="section">
                <h2>Notifikasi</h2>
                <button
                  onClick={async () => {
                    audio.current ??= new AudioContext();
                    await audio.current.resume();
                    if ("Notification" in window)
                      await Notification.requestPermission();
                    T("Suara aktif untuk sesi ini.");
                  }}
                >
                  <Volume2 />
                  Aktifkan suara
                </button>
              </div>
              {!h.inbox.length && (
                <div className="empty">
                  <Bell />
                  Belum ada notifikasi.
                </div>
              )}
              {h.inbox.map((n) => {
                let a = h.reports.find((x) => x.id === n.report);
                return (
                  a && (
                    <button
                      className={"row " + (!n.seen ? "unseen" : "")}
                      key={n.id}
                      onClick={() => go(n.report)}
                    >
                      <MessageSquareText />
                      <div>
                        <b>
                          {n.status ? "Pembaruan laporan" : "Laporan baru"} ·{" "}
                          {rt(a.rt)} RW 05
                        </b>
                        <p>
                          {settingName(a.setting)} · {kinds[a.kind]} · {n.place}
                        </p>
                        <p>
                          {date(n.created)} · {states[n.status]}
                        </p>
                        <em>Lihat detail laporan</em>
                      </div>
                      <ChevronRight />
                    </button>
                  )
                );
              })}
            </div>
          ) : (
            <View {...props} id={page} />
          )}
        </motion.div>
      </main>
      {toast && (
        <div role="status" className="toast">
          <Info />
          {toast}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

const tatananMeta = [
  {
    color: "#10B981",
    bg: "#DCFCE7",
    fg: "#059669",
    lines: ["Fasilitas", "Pelayanan", "Kesehatan"],
  },
  {
    color: "#06C2C2",
    bg: "#CFFAFE",
    fg: "#0E7490",
    lines: ["Tempat Proses", "Belajar Mengajar"],
  },
  {
    color: "#FF9838",
    bg: "#FFEDD5",
    fg: "#C2410C",
    lines: ["Tempat", "Bermain Anak"],
  },
  {
    color: "#9B7CE8",
    bg: "#EDE9FE",
    fg: "#6D28D9",
    lines: ["Tempat", "Ibadah"],
  },
  {
    color: "#44AEFC",
    bg: "#E0F2FE",
    fg: "#0369A1",
    lines: ["Transportasi", "Umum"],
  },
  {
    color: "#14C8A6",
    bg: "#CCFBF1",
    fg: "#0F766E",
    lines: ["Tempat", "Kerja"],
  },
  {
    color: "#FF7BA9",
    bg: "#FCE7F3",
    fg: "#9D174D",
    lines: ["Tempat", "Umum"],
  },
  {
    color: "#FFD659",
    bg: "#FEF3C7",
    fg: "#B45309",
    lines: ["Tempat Lain", "yang Ditetapkan"],
  },
];

function drawTatananIcon(
  ctx: CanvasRenderingContext2D,
  idx: number,
  cx: number,
  cy: number,
  fg: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fg;
  ctx.strokeStyle = fg;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (idx === 0) {
    // Plus badge (health facility)
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-1.6, -4.5, 3.2, 9);
    ctx.fillRect(-4.5, -1.6, 9, 3.2);
  } else if (idx === 1) {
    // Graduation cap (school)
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(8.5, -1.5);
    ctx.lineTo(0, 3);
    ctx.lineTo(-8.5, -1.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-5, 1);
    ctx.lineTo(-5, 5);
    ctx.quadraticCurveTo(0, 7.5, 5, 5);
    ctx.lineTo(5, 1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(8, -1.5);
    ctx.lineTo(8, 4.5);
    ctx.stroke();
  } else if (idx === 2) {
    // Two smiling kids heads (playground)
    for (const dx of [-4, 4]) {
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(dx, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(dx - 1.4, -0.6, 0.7, 0, Math.PI * 2);
      ctx.arc(dx + 1.4, -0.6, 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(dx, 0.8, 1.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  } else if (idx === 3) {
    // Mosque dome (place of worship)
    ctx.beginPath();
    ctx.moveTo(-7, 6);
    ctx.lineTo(-7, 1);
    ctx.arc(0, 1, 5.5, Math.PI, 0, false);
    ctx.lineTo(7, 1);
    ctx.lineTo(7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-1, -7.5, 2, 3.5);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-1.8, 2.5, 3.6, 3.5);
  } else if (idx === 4) {
    // Bus (public transport)
    ctx.beginPath();
    ctx.roundRect(-6.5, -6, 13, 10.5, 2.2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-4.6, -4, 9.2, 4.2);
    ctx.beginPath();
    ctx.arc(-3.5, 2.2, 1.1, 0, Math.PI * 2);
    ctx.arc(3.5, 2.2, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.fillRect(-5, 4.5, 2.5, 2.2);
    ctx.fillRect(2.5, 4.5, 2.5, 2.2);
  } else if (idx === 5) {
    // Briefcase (workplace)
    ctx.beginPath();
    ctx.roundRect(-7, -3.5, 14, 9.5, 1.8);
    ctx.fill();
    ctx.strokeRect(-3, -6.5, 6, 3);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-1.6, 0.2, 3.2, 2);
  } else if (idx === 6) {
    // People group (public place)
    for (const [dx, dy, r] of [
      [-4.8, -1.5, 2.2],
      [4.8, -1.5, 2.2],
      [0, -3.2, 2.7],
    ]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(-4.8, 5.2, 3.5, Math.PI, 0, false);
    ctx.arc(4.8, 5.2, 3.5, Math.PI, 0, false);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 5.8, 4.5, Math.PI, 0, false);
    ctx.fill();
  } else {
    // Star (other designated place)
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? 7.5 : 3.2;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

const tatananDecorations: Plugin<"bar"> = {
  id: "tatananDecorations",
  afterDatasetsDraw(chart) {
    const { ctx, scales } = chart;
    const meta = chart.getDatasetMeta(0);
    const values = chart.data.datasets[0]?.data || [];
    ctx.save();
    ctx.font = '700 13px "Plus Jakarta Sans Variable", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = "#163346";
    meta.data.forEach((bar, i) => {
      const val = Number(values[i] ?? 0);
      ctx.fillText(String(val), bar.x, bar.y - 6);
    });
    const xScale = scales.x;
    if (xScale) {
      tatananMeta.forEach((m, i) => {
        const cx = xScale.getPixelForValue(i);
        const cy = xScale.top + 22;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.fillStyle = m.bg;
        ctx.fill();
        ctx.restore();
        drawTatananIcon(ctx, i, cx, cy, m.fg);
      });
    }
    ctx.restore();
  },
};

function SettingsChart({
  reports,
  selected,
  onSelect,
}: {
  reports: Report[];
  selected: number;
  onSelect: (id: number) => void;
}) {
  const [period, setPeriod] = useState(0);
  const cutoff = period > 0 ? Date.now() - period * 86400000 : 0;
  const scoped = period > 0 ? reports.filter((r) => Date.parse(r.created) >= cutoff) : reports;
  const rows = settings.map((label, i) => ({
    id: i + 1,
    label,
    count: scoped.filter((r) => r.setting === i + 1).length,
    ...tatananMeta[i],
  }));
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  const peak = Math.max(0, ...rows.map((r) => r.count));
  const peakRows = peak ? rows.filter((r) => r.count === peak) : [];
  return (
    <section
      className="card settingsChart"
      aria-label="Grafik laporan per tatanan"
    >
      <div className="settings-chart-head">
        <div className="settings-title">
          <span className="settings-badge" aria-hidden="true">
            <ChartColumn />
          </span>
          <h3>Laporan Berdasarkan Tatanan KTR</h3>
        </div>
        <div className="settings-controls">
          <select
            aria-label="Filter periode tatanan"
            value={period}
            onChange={(e) => setPeriod(+e.target.value)}
          >
            <option value={0}>Semua periode</option>
            <option value={7}>7 Hari Terakhir</option>
            <option value={30}>30 Hari Terakhir</option>
          </select>
          <button disabled={!selected} onClick={() => onSelect(0)}>
            Reset
          </button>
        </div>
      </div>
      <div className="settings-chart-scroll">
        <div style={{ minWidth: 660, height: 320 }}>
          <Bar
            aria-label="Grafik laporan berdasarkan tatanan KTR"
            plugins={[tatananDecorations]}
            data={{
              labels: rows.map((r) => r.lines),
              datasets: [
                {
                  label: "Jumlah Laporan",
                  data: rows.map((r) => r.count),
                  backgroundColor: rows.map((r) =>
                    !selected || selected === r.id ? r.color : r.color + "55",
                  ),
                  borderRadius: { topLeft: 8, topRight: 8 },
                  borderSkipped: "bottom",
                  maxBarThickness: 56,
                },
              ],
            }}
            options={{
              responsive: true,
              animation: false,
              maintainAspectRatio: false,
              layout: { padding: { top: 24, bottom: 4 } },
              onClick: (_event, elements) => {
                if (!elements.length) return;
                const id = elements[0].index + 1;
                onSelect(selected === id ? 0 : id);
              },
              onHover: (event, elements) => {
                const target = event.native?.target as HTMLElement | null;
                if (target) target.style.cursor = elements.length ? "pointer" : "default";
              },
              plugins: {
                legend: { display: false },
                tooltip: {
                  callbacks: {
                    title: (items) => {
                      const idx = items[0]?.dataIndex ?? 0;
                      return settings[idx] || "";
                    },
                    label: (item) => " " + item.formattedValue + " laporan",
                  },
                },
              },
              scales: {
                x: {
                  grid: { display: false },
                  ticks: {
                    padding: 42,
                    color: "#163346",
                    font: { size: 11, weight: 600 },
                  },
                },
                y: {
                  beginAtZero: true,
                  suggestedMax: Math.max(4, peak + 2),
                  ticks: { precision: 0, color: "#163346" },
                  title: {
                    display: true,
                    text: "Jumlah Laporan",
                    color: "#163346",
                    font: { weight: 700, size: 12 },
                  },
                  border: { display: false },
                  grid: { color: "#eaf0f2" },
                },
              },
            }}
          />
        </div>
      </div>
      <div className="settings-chips" role="group" aria-label="Filter tatanan KTR">
        {rows.map(({ label, id, count, color }) => (
          <button
            key={id}
            aria-pressed={id === selected}
            onClick={() => onSelect(selected === id ? 0 : id)}
          >
            <i style={{ background: color }} aria-hidden="true" />
            <span>{label}</span>
            <strong>{count}</strong>
          </button>
        ))}
      </div>
      <div className="settings-summary">
        <div className="settings-summary-item">
          <span className="summary-icon" aria-hidden="true">
            <ClipboardList />
          </span>
          <div>
            <span>Total Laporan</span>
            <strong>{total} Laporan</strong>
          </div>
        </div>
        <div className="settings-summary-item highlight">
          <span className="summary-icon bulb" aria-hidden="true">
            <Lightbulb />
          </span>
          <div>
            <span>Tatanan dengan laporan terbanyak:</span>
            <strong>
              {peak
                ? peakRows.map((r) => r.label).join(", ") + " (" + peak + " laporan)"
                : "Belum ada laporan"}
            </strong>
          </div>
        </div>
      </div>
    </section>
  );
}
