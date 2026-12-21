import { client } from "../scripts/manage.mjs";
import { choose, cleanName } from "../scripts/registration.mjs";
import { createClient } from "@supabase/supabase-js";
export default async function login(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json")
  )
    return res.status(405).end();
  try {
    const { name, rt, password } = req.body;
    if (
      typeof password !== "string" ||
      password.length < 6 ||
      Buffer.byteLength(password) > 72 ||
      (rt !== undefined && (!Number.isInteger(rt) || rt < 1 || rt > 7))
    )
      throw Error();
    const { data } = await client()
      .rpc("account_matches", { fullname: cleanName(name) })
      .throwOnError();
    const account = choose(data, rt);
    const auth = createClient(
      process.env.VITE_SUPABASE_URL,
      process.env.VITE_SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const {
      data: { session },
      error,
    } = await auth.auth.signInWithPassword({
      email: account.login + "@akun.ktrcare.invalid",
      password,
    });
    if (error || !session) throw Error();
    return res
      .status(200)
      .json({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      });
  } catch (e) {
    return res.status(e.message === "RT_REQUIRED" ? 409 : 401).end();
  }
}
