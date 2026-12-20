import { createClient } from "@supabase/supabase-js";
export function client() {
  return createClient(
    process.env.VITE_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
export async function createUser(
  db,
  { login, password, name, category, rt, role },
) {
  if (
    !/^[a-z0-9_-]{3,32}$/.test(login) ||
    !name?.trim() ||
    password?.length < 10 ||
    !password ||
    ![1, 2, 3, 4, 5, 6, 7].includes(rt)
  )
    throw Error("Data tidak valid");
  const { data, error } = await db.auth.admin.createUser({
    email: login + "@akun.ktrcare.id",
    password,
    email_confirm: true,
  });
  if (error) throw error;
  const id = data.user.id;
  try {
    await db
      .from("profiles")
      .insert({ id, name, login, category, rt })
      .throwOnError();
    if (role)
      await db
        .from("staff_assignments")
        .insert({ id, role, rt: ["RT", "Kader"].includes(role) ? rt : null })
        .throwOnError();
  } catch (e) {
    await db.auth.admin.deleteUser(id);
    throw e;
  }
}
