import { createHash } from "node:crypto";
export const digest = (k) => createHash("sha256").update(k).digest("hex");
export function validate(p) {
  const { name, login, password, confirm, role, category, activation, rt } = p;
  if (
    typeof login !== "string" ||
    !/^[a-z0-9_-]{3,32}$/.test(login) ||
    typeof password !== "string" ||
    password.length < 10 ||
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
    handle: login,
    fullname: name.trim(),
    category_name: role ? "Petugas" : category,
    region: rt,
    requested: role || null,
    proof: role ? digest(activation.trim()) : null,
  };
}
