import { useEffect, useRef, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { motion } from "motion/react";
import { Bar } from "react-chartjs-2";
import "chart.js/auto";
import {
  ShieldCheck,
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
} from "lucide-react";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import {
  api,
  cloud,
  simulation,
  listen,
  kinds,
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
const logo = (
  <div className="logo">
    <span>
      <ShieldCheck size={29} />
    </span>
    KTR <em>Care</em>
  </div>
);
const colors = ["#f5aa38", "#4896e7", "#13ad8c"];
const pill = (n: number) => <span className={"pill p" + n}>{states[n]}</span>;
const options = rts.map((n) => (
  <option key={n} value={n}>
    {rt(n)}
  </option>
));
function Login({ start }: { start: (h: Home) => void }) {
  const [staff, set] = useState(false),
    [show, toggle] = useState(false),
    [error, err] = useState(""),
    [busy, wait] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    wait(true);
    err("");
    const f = new FormData(e.currentTarget);
    try {
      await api("login", {
        login: String(f.get("login")).trim().toLowerCase(),
        password: f.get("password"),
      });
      const h: Home = await api("home");
      if (!!h.user.role !== staff) {
        await api("logout");
        throw Error("Pilih jenis akses sesuai akun Anda.");
      }
      start(h);
    } catch {
      err("Periksa jenis akses, ID pengguna, dan kata sandi Anda.");
    } finally {
      wait(false);
    }
  }
  return (
    <main className="login">
      <section className="welcome">
        {logo}
        <div className="intro">
          <small>PROGRAM KESEHATAN • RW 05</small>
          <h1>
            Udara bersih,
            <br />
            warga lebih sehat.
          </h1>
          <p>
            Belajar dan laporkan pelanggaran Kawasan Tanpa Rokok di lingkungan
            kita.
          </p>
        </div>
        <img src="/kampung.svg" alt="Lingkungan RW 05 bebas asap rokok" />
      </section>
      <form onSubmit={submit}>
        <h1>Selamat datang!</h1>
        <p>Masuk ke akun KTR Care Anda.</p>
        <div className="tabs">
          {["Warga", "Petugas"].map((s, i) => (
            <button
              key={s}
              type="button"
              className={staff === !!i ? "chosen" : ""}
              onClick={() => {
                set(!!i);
                err("");
              }}
            >
              {i ? <ShieldCheck /> : <UserRound />}
              {s}
            </button>
          ))}
        </div>
        <label>
          ID pengguna
          <input
            name="login"
            autoComplete="username"
            required
            placeholder={
              staff ? "ID admin atau petugas" : "ID warga atau remaja"
            }
          />
        </label>
        <label>
          Kata sandi
          <div className="pass">
            <input
              name="password"
              type={show ? "text" : "password"}
              required
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
            />
            <button
              type="button"
              aria-label="Tampilkan sandi"
              onClick={() => toggle(!show)}
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? "Memeriksa…" : "Masuk"}
          <ArrowRight />
        </button>
        {!cloud ? (
          <p className="hint">
            {simulation
              ? "Demo satu browser · Buka tab kedua untuk akun lain. Jangan gunakan data pribadi."
              : "Demo lokal"}{" "}
            Gunakan ID <b>{staff ? "admin05" : "warga01"}</b> dan sandi{" "}
            <b>DemoRW05!</b>. Gunakan data simulasi.
          </p>
        ) : (
          <p className="hint">
            Untuk mendapatkan ID atau mengatur ulang sandi, hubungi petugas RW
            05.
          </p>
        )}
      </form>
    </main>
  );
}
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
function Dashboard({ h, go, list }: { h: Home; go: Go; list: boolean }) {
  const u = h.user,
    staff = !!u.role,
    [region, R] = useState(0),
    [status, S] = useState(-1),
    [query, Q] = useState("");
  const items = h.reports.filter(
    (a) =>
      (!list || staff || a.mine) &&
      (!region || a.rt === region) &&
      (status < 0 || a.status === status) &&
      a.code.toLowerCase().includes(query.toLowerCase()),
  );
  const areas = rts.filter(
    (i) => (!u.area || i === u.area) && (!region || i === region),
  );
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
        <div className="flex gap-2">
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
        </div>
      </div>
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
              <h3>Laporan per RT</h3>
              <div className="legend">
                {states.map((s, i) => (
                  <span key={i}>
                    <i style={{ background: colors[i] }} />
                    {s}
                  </span>
                ))}
              </div>
            </div>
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
      await api(form.id, { ...f, rt: Number(f.rt), reset: f.reset === "on" });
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
          {u.login} · {u.role || u.category} · {rt(u.rt)} RW 05
        </p>
        <button onClick={() => go("Keluar")}>
          <LogOut />
          Keluar
        </button>
      </section>
      {cloud && (
        <form id="password" className="card" onSubmit={save}>
          <label>
            Sandi baru
            <input type="password" name="password" minLength={10} required />
          </label>
          <button className="primary">Ubah sandi</button>
        </form>
      )}
      {cloud && u.role === "Admin" && (
        <form className="card" id="accounts" onSubmit={save}>
          <h3>Akun warga</h3>
          <label>
            ID pengguna
            <input name="login" pattern="[a-z0-9_\\-]{3,32}" required />
          </label>
          <label>
            Nama warga
            <input name="name" />
          </label>
          <label>
            Asal RT<select name="rt">{options}</select>
          </label>
          <label>
            Peran
            <select name="category">
              {[
                "Warga umum",
                "Remaja",
                "Kader kesehatan",
                "Tenaga kesehatan",
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Sandi awal
            <input type="password" name="password" minLength={10} required />
          </label>
          <label className="check">
            <input type="checkbox" name="reset" />
            Atur ulang sandi akun yang ada
          </label>
          <button className="primary">Simpan akun</button>
        </form>
      )}
    </div>
  );
}
function App() {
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
    } catch {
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
          {simulation && (
            <small className="demo">
              <Info /> Simulasi satu browser · Gunakan data fiktif saja
            </small>
          )}
          {offline && (
            <p role="alert">Sinkronisasi terputus. Mencoba kembali…</p>
          )}
          {["Beranda", "Riwayat", "Laporan"].includes(page) ? (
            <Dashboard {...props} list={page !== "Beranda"} />
          ) : page === "Lapor" ? (
            <Submit {...props} />
          ) : page === "Edukasi" ? (
            <Learn {...props} />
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
                          {kinds[a.kind]} · {n.place}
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
