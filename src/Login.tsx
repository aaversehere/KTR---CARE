import { useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, UserRound, ShieldCheck } from "lucide-react";
import { api, available, rts, rt, type Home } from "./data";
export const brand = (
  <div className="logo">
    <img src="/logo.svg" alt="Logo KTR Care" /> KTR <em>Care</em>
  </div>
);
export function Login({ start }: { start: (h: Home) => void }) {
  const [needRt, askRt] = useState(false),
    [signup, S] = useState(true),
    [staff, A] = useState(false),
    [show, E] = useState(false),
    [showKey, setShowKey] = useState(false),
    [busy, B] = useState(false),
    [error, F] = useState(""),
    [message, M] = useState("");
  function switchTab(s: boolean) {
    askRt(false);
    S(s);
    F("");
    M("");
    E(false);
    setShowKey(false);
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!available || busy) return;
    const f = Object.fromEntries(new FormData(e.currentTarget));
    F("");
    M("");
    if (signup && f.password !== f.confirm)
      return F("Konfirmasi kata sandi belum sama.");
    if (signup && new TextEncoder().encode(String(f.password)).length > 72)
      return F("Sandi terlalu panjang. Gunakan maksimal 72 byte.");
    B(true);
    try {
      if (signup) {
        await api("signup", { ...f, rt: Number(f.rt) });
        switchTab(false);
        M(
          "Akun berhasil dibuat. Silakan masuk dengan nama lengkap dan kata sandi Anda.",
        );
      } else {
        await api("login", {
          name: f.name,
          rt: Number(f.rt) || undefined,
          password: f.password,
        });
        start(await api("home"));
      }
    } catch (err) {
      if (err instanceof Error && err.message === "Conflict") {
        if (!signup) askRt(true);
        return F(
          signup
            ? "Nama sudah dipakai di RT ini. Tambahkan nama pembeda, misalnya Siti Aisyah (Ibu Rina)."
            : "Nama sama terdaftar di beberapa RT. Pilih RT saat mendaftar.",
        );
      }
      F(
        signup
          ? "Pendaftaran gagal. Pastikan data diri dan kunci petugas sudah benar."
          : "Tidak bisa masuk. Periksa nama, sandi, dan koneksi.",
      );
    } finally {
      B(false);
    }
  }
  return (
    <main className="login">
      <section className="welcome">
        {brand}
        <div className="intro">
          <small>KAWASAN TANPA ROKOK · RW 05</small>
          <h1>Bersama Wujudkan Lingkungan Bebas Asap Rokok</h1>
          <p>
            Pelajari cara menjaga udara bersih dan pantau laporan di lingkungan
            kita.
          </p>
        </div>
        <img src="/kampung.svg" alt="Lingkungan RW 05" />
      </section>
      <form onSubmit={submit}>
        <div className="tabs">
          {["Daftar Akun", "Masuk"].map((s, i) => (
            <button
              type="button"
              key={s}
              aria-pressed={signup === !i}
              className={signup === !i ? "chosen" : ""}
              onClick={() => switchTab(!i)}
            >
              {s}
            </button>
          ))}
        </div>
        <h2 className="mt-5">
          {signup ? "Buat akun KTR Care" : "Selamat datang kembali"}
        </h2>
        {!available && (
          <p role="alert">
            Layanan akun belum tersedia. Pendaftaran dan login akan dibuka
            setelah database terhubung.
          </p>
        )}
        {message && (
          <p role="status" className="hint">
            {message}
          </p>
        )}
        <fieldset disabled={!available || busy} key={String(signup)}>
          {signup && (
            <>
              <div className="tabs mt-4">
                {["Warga", "Petugas"].map((s, i) => (
                  <button
                    key={s}
                    type="button"
                    className={staff === !!i ? "chosen" : ""}
                    onClick={() => {
                      A(!!i);
                      F("");
                      setShowKey(false);
                    }}
                  >
                    {i ? <ShieldCheck /> : <UserRound />}
                    {s}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label>
                  {staff ? "Jabatan" : "Kategori"}
                  {staff ? (
                    <select name="role">
                      <option value="Admin">Admin RW 05</option>
                      <option value="RT">Pengurus RT</option>
                      <option value="Kader">Kader resmi</option>
                      <option>Puskesmas</option>
                    </select>
                  ) : (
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
                  )}
                </label>
                <label>
                  {staff ? "RT terdaftar" : "Asal RT"} · RW 05
                  <select name="rt">
                    {rts.map((n) => (
                      <option value={n} key={n}>
                        {rt(n)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {staff && (
                <label>
                  Kunci aktivasi petugas
                  <div className="pass">
                    <input
                      type={showKey ? "text" : "password"}
                      name="activation"
                      minLength={16}
                      required
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      aria-label={
                        showKey
                          ? "Sembunyikan kunci aktivasi"
                          : "Tampilkan kunci aktivasi"
                      }
                      onClick={() => setShowKey(!showKey)}
                    >
                      {showKey ? <EyeOff /> : <Eye />}
                    </button>
                  </div>
                </label>
              )}
            </>
          )}
          <label>
            Nama lengkap
            <input
              name="name"
              required
              autoComplete={signup ? "name" : "username"}
              minLength={2}
              maxLength={80}
              onChange={() => askRt(false)}
            />
          </label>
          {!signup && needRt && (
            <label>
              RT terdaftar
              <select name="rt" required defaultValue="">
                <option value="">Pilih RT</option>
                {rts.map((n) => (
                  <option key={n} value={n}>
                    {rt(n)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Kata sandi
            <div className="pass">
              <input
                type={show ? "text" : "password"}
                name="password"
                autoComplete={signup ? "new-password" : "current-password"}
                minLength={6}
                maxLength={72}
                required
                placeholder="Minimal 6 karakter"
              />
              <button
                type="button"
                aria-label="Tampilkan sandi"
                onClick={() => E(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          {signup ? (
            <label>
              Konfirmasi kata sandi
              <input
                name="confirm"
                type="password"
                autoComplete="new-password"
                required
              />
            </label>
          ) : (
            <p className="hint">
              Lupa sandi? Hubungi pengelola RW 05 untuk verifikasi identitas dan
              pemulihan akun.
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          <button type="submit" className="primary">
            {busy ? "Memproses…" : signup ? "Buat akun" : "Masuk ke KTR Care"}
            <ArrowRight />
          </button>
        </fieldset>
      </form>
    </main>
  );
}
