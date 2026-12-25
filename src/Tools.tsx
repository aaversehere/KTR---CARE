import { useState, useEffect, useRef } from "react";
import { Trash2, FileSpreadsheet, BookOpen, Undo2 } from "lucide-react";
import { api, date, rt, settings, settingName, kinds, states } from "./data";
type Actions = { say: (s: string) => void; refresh: () => Promise<void> };
export function Welcome({
  close,
  learn,
}: {
  close: () => void;
  learn: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog className="invitation" ref={dialog} onCancel={close}>
      <img src="/kampung.svg" alt="" />
      <section>
        <small>MODUL 01 · EDUKASI KTR</small>
        <h2>Yuk, kenali Kawasan Tanpa Rokok!</h2>
        <p>
          Temukan tujuh kawasan yang perlu dijaga agar warga terlindungi dari
          asap rokok.
        </p>
        <button className="primary" onClick={learn}>
          <BookOpen />
          Mulai Belajar
        </button>
        <button onClick={close}>Lanjut ke Beranda</button>
      </section>
    </dialog>
  );
}
export function TrashAction({
  id,
  code,
  go,
  say,
  refresh,
}: Actions & { id: string; code: string; go: (s: string) => void }) {
  const [open, set] = useState(false),
    [busy, B] = useState(false);
  if (!open)
    return (
      <button className="danger" onClick={() => set(true)}>
        <Trash2 />
        Hapus laporan
      </button>
    );
  return (
    <form
      className="card"
      onSubmit={async (e) => {
        e.preventDefault();
        const note = String(new FormData(e.currentTarget).get("reason")).trim();
        if (!note) return say("Isi alasan penghapusan.");
        B(true);
        try {
          await api("trash", { id, note });
          go("Laporan");
          await refresh();
          say("Laporan dipindahkan ke Sampah.");
        } catch {
          say("Gagal menghapus laporan.");
          B(false);
        }
      }}
    >
      <h3>Hapus {code}?</h3>
      <p>
        Admin RW bisa memulihkan laporan selama 30 hari. Setelah itu laporan
        dihapus permanen.
      </p>
      <label>
        Alasan penghapusan
        <textarea required name="reason" maxLength={500} />
      </label>
      <div className="actions">
        <button type="button" onClick={() => set(false)}>
          Batal
        </button>
        <button className="danger" disabled={busy}>
          Pindahkan ke Sampah
        </button>
      </div>
    </form>
  );
}
type Bin = {
  id: string;
  code: string;
  kind: number;
  setting: number;
  rt: number;
  reason: string;
  by: string;
  expires: string;
};
export function AdminTools({
  setting,
  onSetting,
  region,
  status,
  query,
  version,
  refresh,
  say,
}: Actions & {
  setting: number;
  onSetting?: (id: number) => void;
  region: number;
  status: number;
  query: string;
  version: string;
}) {
  const [panel, P] = useState(""),
    [busy, B] = useState(false),
    [rows, R] = useState<Bin[]>(),
    [kind, K] = useState(-1),
    [start, S] = useState(""),
    [end, E] = useState("");
  useEffect(() => {
    if (panel !== "bin") return;
    let current = true;
    R(undefined);
    api("trash_list")
      .then((x) => {
        if (current) R(x);
      })
      .catch(() => {
        P("");
        say("Sampah gagal dimuat.");
      });
    return () => {
      current = false;
    };
  }, [panel, version]);
  async function download(all: boolean) {
    if (!all && end && start > end) return say("Periksa urutan tanggal.");
    B(true);
    try {
      const { save } = await import("./workbook");
      const reports = await api("export");
      const result = reports.filter(
        (r: Bin & { status: number; created: string }) => {
          const day = new Date(Date.parse(r.created) + 7 * 3600000)
            .toISOString()
            .slice(0, 10);
          return (
            all ||
            ((!setting || setting === r.setting) &&
              (!region || region === r.rt) &&
              (status < 0 || status === r.status) &&
              (kind < 0 || kind === r.kind) &&
              day >= start &&
              (!end || day <= end) &&
              r.code.toLowerCase().includes(query.toLowerCase()))
          );
        },
      );
      save(result);
      say("Rekap Excel siap · " + result.length + " laporan");
    } catch {
      say("Rekap gagal dibuat.");
    } finally {
      B(false);
    }
  }
  return (
    <div className="admin-tools">
      <div className="actions">
        <button
          className="primary"
          onClick={() => P(panel === "excel" ? "" : "excel")}
        >
          <FileSpreadsheet />
          Unduh Excel
        </button>
        <button onClick={() => P(panel === "bin" ? "" : "bin")}>
          <Trash2 />
          Sampah
        </button>
      </div>
      {panel === "excel" && (
        <section className="card">
          <h3>Rekap laporan RW 05</h3>
          <p>
            {region ? rt(region) : "Semua RT"} ·{" "}
            {setting ? settingName(setting) : "Semua tatanan"} ·{" "}
            {states[status] || "Semua status"} · Tanggal laporan (WIB)
          </p>
          <div className="range">
            <label>
              Mulai
              <input
                type="date"
                value={start}
                onChange={(e) => S(e.target.value)}
              />
            </label>
            <label>
              Sampai
              <input
                type="date"
                value={end}
                onChange={(e) => E(e.target.value)}
              />
            </label>
          </div>
          {onSetting && (
            <label>
              Tatanan KTR
              <select
                value={setting}
                onChange={(e) => onSetting(+e.target.value)}
              >
                <option value={0}>Semua tatanan</option>
                {settings.map((s, i) => (
                  <option key={s} value={i + 1}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Jenis pelanggaran
            <select value={kind} onChange={(e) => K(+e.target.value)}>
              <option value="-1">Semua jenis</option>
              {kinds.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <div className="actions">
            <button
              disabled={busy}
              className="primary"
              onClick={() => download(false)}
            >
              Unduh sesuai filter
            </button>
            <button disabled={busy} onClick={() => download(true)}>
              Unduh semua laporan
            </button>
          </div>
        </section>
      )}
      {panel === "bin" && (
        <section className="card">
          <h3>Sampah · 30 hari</h3>
          <p>
            {!rows
              ? "Memuat…"
              : rows.length
                ? "Laporan dihapus permanen saat masa pemulihan berakhir."
                : "Sampah kosong."}
          </p>
          {rows?.map((r) => (
            <article key={r.id}>
              <strong>
                {r.code} · {rt(r.rt)}
              </strong>
              <p>
                {settingName(r.setting)} · {kinds[r.kind]}
              </p>
              <p>
                {r.by} — {r.reason}
              </p>
              <small>Batas pemulihan {date(r.expires)}</small>
              <button
                disabled={busy}
                onClick={async () => {
                  B(true);
                  try {
                    await api("restore", { id: r.id });
                    R(rows.filter((x) => x.id !== r.id));
                    await refresh();
                    say("Laporan dipulihkan.");
                  } catch {
                    say("Laporan gagal dipulihkan.");
                  } finally {
                    B(false);
                  }
                }}
              >
                <Undo2 />
                Pulihkan
              </button>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
