import { validate } from "../scripts/registration.mjs";
import { client } from "../scripts/manage.mjs";
export default async function signup(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.status(405).end();
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.VITE_SUPABASE_URL)
    return res.status(503).end();
  try {
    const input = validate(req.body),
      db = client();
    const { data, error } = await db.auth.admin.createUser({
      email: input.handle + "@akun.ktrcare.invalid",
      password: req.body.password,
      email_confirm: true,
    });
    if (error) throw error;
    const profile = await db.rpc("register_profile", {
      ...input,
      uid: data.user.id,
    });
    if (profile.error) {
      if (profile.status >= 400 && profile.status < 500)
        await db.auth.admin.deleteUser(data.user.id);
      if (profile.error.code === "23505")
        return res.status(409).json({ error: "DUPLICATE" });
      throw profile.error;
    }
    res.status(201).json({ ok: true });
  } catch {
    res.status(400).json({ error: "Periksa data akun." });
  }
}
