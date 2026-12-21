import { test, expect, vi } from "vitest";
import signup from "../api/signup.mjs";
import { client } from "../scripts/manage.mjs";
import { digest } from "../scripts/registration.mjs";
vi.mock("../scripts/manage.mjs", () => ({ client: vi.fn() }));
test("Signup uses server-only profile transaction without storing the raw activation", async () => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "fixture");
  vi.stubEnv("VITE_SUPABASE_URL", "https://unit.test");
  const admin = {
    createUser: vi.fn().mockResolvedValue({ data: { user: { id: "uid" } } }),
    deleteUser: vi.fn(),
  };
  const rpc = vi.fn().mockResolvedValue({ error: null });
  client.mockReturnValue({ auth: { admin }, rpc });
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn(),
    end: vi.fn(),
    setHeader: vi.fn(),
  };
  const password = crypto.randomUUID();
  const body = {
    login: "petugas",
    password,
    confirm: password,
    name: "Pengurus RT",
    rt: 3,
    role: "RT",
    activation: crypto.randomUUID(),
  };
  const req = {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  };
  await signup(req, res);
  expect(res.status).toHaveBeenCalledWith(201);
  expect(rpc).toHaveBeenCalledWith("register_profile", {
    uid: "uid",
    handle: expect.stringMatching(/^[a-f0-9]{32}$/),
    fullname: body.name,
    category_name: "Petugas",
    region: 3,
    requested: "RT",
    proof: digest(body.activation),
  });
  rpc.mockResolvedValueOnce({
    error: { message: "activation rejected" },
    status: 400,
  });
  await signup(req, res);
  expect(admin.deleteUser).toHaveBeenCalledWith("uid");
  expect(res.status).toHaveBeenLastCalledWith(400);
  for (const f of [
    { confirm: "" },
    { name: "" },
    { rt: 8 },
    { activation: "" },
    { password: "12345", confirm: "12345" },
  ]) {
    await signup({ ...req, body: { ...body, ...f } }, res);
    expect(res.status).toHaveBeenLastCalledWith(400);
  }
  expect(admin.createUser).toHaveBeenCalledTimes(2);
  vi.unstubAllEnvs();
});
