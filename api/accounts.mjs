import { client, createUser } from "../scripts/manage.mjs";
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  try {
    const db = client();
    const {
      data: { user },
    } = await db.auth.getUser(
      req.headers.authorization?.replace(/^Bearer /, "") || "invalid",
    );
    if (!user) return res.status(401).end();
    const { data } = await db
      .from("staff_assignments")
      .select("role")
      .eq("id", user.id)
      .single();
    if (data?.role !== "Admin") return res.status(403).end();
    const { login, password, name, rt, category, reset } = req.body;
    if (typeof password !== "string" || password.length < 10) throw Error();
    if (reset) {
      const { data: profile } = await db
        .from("profiles")
        .select("id")
        .eq("login", login)
        .single()
        .throwOnError();
      const { data: staff } = await db
        .from("staff_assignments")
        .select("role")
        .eq("id", profile.id)
        .throwOnError();
      if (staff.length) throw Error();
      const { error } = await db.auth.admin.updateUserById(profile.id, {
        password,
      });
      if (error) throw error;
    } else await createUser(db, { login, password, name, category, rt });
    res.json({ ok: true });
  } catch {
    res.status(400).json({ error: "Periksa ID, nama, dan sandi warga." });
  }
}
