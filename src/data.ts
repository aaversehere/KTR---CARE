import { createClient } from "@supabase/supabase-js";
export const cloud =
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
    ? createClient(
        import.meta.env.VITE_SUPABASE_URL,
        import.meta.env.VITE_SUPABASE_ANON_KEY,
      )
    : null;
const local =
  import.meta.env.VITE_LOCAL === "1" &&
  ["127.0.0.1", "localhost"].includes(location.hostname);
export const available = !!cloud || local;
export async function api(action: string, payload: Record<string, any> = {}) {
  if (!available) throw Error("Layanan belum tersedia");
  if (!cloud) {
    const r = await fetch("/api/local", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
    });
    if (r.status === 409) throw Error("Conflict");
    if (!r.ok) throw Error("Periksa akun atau data Anda.");
    return r.json();
  }
  if (action === "signup" || action === "login") {
    const r = await fetch("/api/" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (r.status === 409) throw Error("Conflict");
    if (!r.ok) throw Error("Gagal");
    if (action === "login") {
      const { error } = await cloud.auth.setSession(await r.json());
      if (error) throw error;
    }
    return;
  }
  if (action === "logout") {
    await cloud.auth.signOut({ scope: "local" });
    return;
  }
  if (action === "password") {
    if (new TextEncoder().encode(payload.password).length > 72)
      throw Error("Kata sandi terlalu panjang.");
    const { error } = await cloud.auth.updateUser({
      password: payload.password,
    });
    if (error) throw Error("Gagal mengubah sandi. Silakan masuk kembali.");
    return;
  }
  const { data, error } = await cloud.rpc("ktr", { action, payload });
  if (
    error &&
    action === "home" &&
    (error.code === "P0002" || error.code === "PGRST301")
  ) {
    await cloud.auth.signOut({ scope: "local" });
    throw Error("SessionEnded");
  }
  if (error) throw Error("Data gagal diproses. Periksa koneksi dan hak akses.");
  return data;
}
export function listen(refresh: () => void) {
  const timer = setInterval(refresh, 10000);
  window.addEventListener("online", refresh);
  window.addEventListener("focus", refresh);
  const channel = cloud
    ?.channel("rw05")
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "updates" },
      refresh,
    )
    .subscribe();
  const stream = cloud ? null : new EventSource("/api/events");
  if (stream) stream.onmessage = refresh;
  return () => {
    clearInterval(timer);

    window.removeEventListener("online", refresh);
    window.removeEventListener("focus", refresh);
    stream?.close();
    if (channel) cloud?.removeChannel(channel);
  };
}
export const settings = [
  "Fasilitas pelayanan kesehatan",
  "Tempat proses belajar mengajar",
  "Tempat bermain anak",
  "Tempat ibadah",
  "Transportasi umum",
  "Tempat kerja",
  "Tempat umum",
  "Tempat lain yang ditetapkan",
];
export const settingName = (id: number) =>
  settings[id - 1] ?? "Belum dikategorikan";
export const kinds = [
  "Merokok di area umum atau fasilitas bersama",
  "Penggunaan vape oleh remaja",
  "Merokok dekat anak, ibu hamil, atau sekolah",
  "Penjualan rokok kepada anak usia sekolah",
  "Belum tersedia tanda KTR di area publik",
];
export const states = ["Menunggu", "Diproses", "Selesai"];
export const rts = [1, 2, 3, 4, 5, 6, 7];
export const rt = (n: number) => "RT 0" + n;
export const date = (s: string, time = true) =>
  new Date(s).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
    ...(time ? { hour: "2-digit", minute: "2-digit" } : {}),
  }) + (time ? " WIB" : "");
export type User = {
  id: string;

  name: string;
  rt: number;
  category: string;
  role: string | null;
  area: number | null;
};
export type Report = {
  id: string;
  rt: number;
  kind: number;
  setting: number;
  status: number;
  code: string;
  mine: boolean;
  created: string;
  label: string;
};
export type Detail = Report & {
  name: string;
  anonymous: boolean;
  place: string;
  story: string;
  history: { note: string; created: string; by: string; status: number }[];
};
export type Home = {
  user: User;
  reports: Report[];
  inbox: {
    id: number;
    report: string;
    seen: boolean;
    place: string;
    created: string;
    status: number;
  }[];
  done: number[];
  scores: number[];
  lastQuiz: number[];
};
