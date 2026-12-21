import { createHash } from "node:crypto";
export const digest = (k) => createHash("sha256").update(k).digest("hex");
export function validate(p) {
  const { name, password, confirm, role, category, activation, rt } = p;
  if (
    typeof password !== "string" ||
    password.length < 6 ||
    Buffer.byteLength(password) > 72 ||
    password !== confirm ||
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.length > 80 ||
    !Number.isInteger(rt) ||
    rt < 1 ||
    rt > 7
  )
    throw Error();
  if (
    role
      ? !["Admin", "Kader", "Puskesmas", "RT"].includes(role) ||
        typeof activation !== "string" ||
        activation.trim().length < 16
      : ![
          "Remaja",
          "Warga umum",
          "Kader kesehatan",
          "Tenaga kesehatan",
        ].includes(category)
  )
    throw Error();
  return {
    handle: crypto.randomUUID().replaceAll("-", ""),
    fullname: cleanName(name),
    category_name: role ? "Petugas" : category,
    region: rt,
    requested: role || null,
    proof: role ? digest(activation.trim()) : null,
  };
}

export function cleanName(name) {
  if (typeof name !== "string") throw Error();
  const n = name.normalize("NFKC").trim().replace(/\s+/gu, " ");
  if (n.length < 2 || n.length > 80) throw Error();
  return n;
}
export function choose(rows, rt) {
  if (rows.length > 1 && !rt) throw Error("RT_REQUIRED");
  const user = rows.find((x) => !rt || x.rt === rt);
  if (!user) throw Error();
  return user;
}
