import { createClient } from "@supabase/supabase-js";
export const cloud = import.meta.env.VITE_SUPABASE_URL
  ? createClient(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_ANON_KEY,
    )
  : null;
export const simulation = !cloud && import.meta.env.VITE_DEMO === "1";
export async function api(action: string, payload: Record<string, any> = {}) {
  if (simulation) return (await import("./demo")).demo(action, payload);
  if (!cloud) {
    const r = await fetch("/api/local", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
    });
    if (!r.ok) throw Error("Periksa akun atau data Anda.");
    return r.json();
  }
  if (action === "login") {
    const { error } = await cloud.auth.signInWithPassword({
      email: payload.login + "@akun.ktrcare.id",
      password: payload.password,
    });
    if (error) throw Error("ID atau kata sandi salah.");
    return;
  }
  if (action === "logout") {
    await cloud.auth.signOut({ scope: "local" });
    return;
  }
  if (action === "password") {
    const { error } = await cloud.auth.updateUser({
      password: payload.password,
    });
    if (error) throw Error("Gagal mengubah sandi. Silakan masuk kembali.");
    return;
  }
  if (action === "accounts") {
    const r = await fetch("/api/accounts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization:
          "Bearer " +
          (await cloud.auth.getSession()).data.session?.access_token,
      },
      body: JSON.stringify(payload),
    });
    if (!r.ok) throw Error("Periksa ID, nama, dan sandi warga.");
    return;
  }
  const { data, error } = await cloud.rpc("ktr", { action, payload });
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
  const sync = (e: StorageEvent) => {
    if (e.key === "ktr.simulasi.1") refresh();
  };
  if (simulation) window.addEventListener("storage", sync);
  const stream = cloud || simulation ? null : new EventSource("/api/events");
  if (stream) stream.onmessage = refresh;
  return () => {
    clearInterval(timer);
    window.removeEventListener("storage", sync);
    window.removeEventListener("online", refresh);
    window.removeEventListener("focus", refresh);
    stream?.close();
    if (channel) cloud?.removeChannel(channel);
  };
}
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
  login: string;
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
};
