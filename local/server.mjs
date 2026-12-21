import { setStaffKey, signup, login, password } from "./auth.mjs";
import { open } from "./db.mjs";
import { createServer } from "node:http";
import { existsSync, createReadStream, statSync, mkdirSync } from "node:fs";
import { resolve, sep, extname } from "node:path";
import { build } from "vite";
mkdirSync(".local", { recursive: true });
process.env.VITE_LOCAL = "1";
if (!process.env.SKIP_BUILD) await build();
const { db, rpc } = await open(
  process.env.TEST_DB ? "memory://" : ".local/mandiri",
);
if (process.env.TEST_DB) await setStaffKey(db, process.env.TEST_INVITE);
const sessions = new Map(),
  streams = new Set(),
  root = resolve("dist");
const port = Number(process.env.PORT || 4173);
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname.startsWith("/api/")) {
      const token = req.headers.cookie?.match(/(?:^|; )ktr=([a-f0-9-]+)/)?.[1],
        id = sessions.get(token);
      if (url.pathname === "/api/events" && id) {
        res.writeHead(200, {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
        });
        streams.add(res);
        res.write("data: ready\n\n");
        res.on("close", () => streams.delete(res));
        return;
      }
      if (
        req.method !== "POST" ||
        req.headers["content-type"] !== "application/json" ||
        req.headers.origin !== "http://" + req.headers.host
      )
        throw Error();
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 15000) throw Error();
      }
      const { action, payload = {} } = JSON.parse(body);
      res.setHeader("Content-Type", "application/json");

      if (action === "signup") {
        await signup(db, payload);
        return res.end("true");
      }
      if (action === "password" && id) {
        await password(db, id, payload.password);
        return res.end("true");
      }
      if (action === "login") {
        const user = await login(db, payload);
        const key = crypto.randomUUID();
        sessions.set(key, user.id);
        res.setHeader(
          "Set-Cookie",
          "ktr=" + key + "; HttpOnly; SameSite=Strict; Path=/",
        );
        return res.end("true");
      }
      if (action === "logout") {
        sessions.delete(token);
        return res.end("true");
      }
      if (!id) throw Error();
      const data = await rpc(id, action, payload);
      if (["create", "update", "trash", "restore"].includes(action))
        for (let client of streams) client.write("data: sync\n\n");
      return res.end(JSON.stringify(data));
    }
    const file = resolve(
      root,
      "." +
        decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname),
    );
    if (
      !file.startsWith(root + sep) ||
      !existsSync(file) ||
      !statSync(file).isFile()
    ) {
      res.writeHead(404);
      return res.end();
    }
    const size = statSync(file).size,
      range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    const start = Number(range?.[1] || 0),
      end = Math.min(Number(range?.[2] || size - 1), size - 1);
    if (start > end) {
      res.writeHead(416);
      return res.end();
    }
    const type = {
      ".html": "text/html",
      ".css": "text/css",
      ".js": "text/javascript",
      ".mp4": "video/mp4",
      ".woff2": "font/woff2",
      ".png": "image/png",
      ".vtt": "text/vtt",
      ".svg": "image/svg+xml",
      ".webmanifest": "application/manifest+json",
    }[extname(file)];
    res.writeHead(range ? 206 : 200, {
      "Content-Type": type || "application/octet-stream",
      "Content-Length": end - start + 1,
      "Accept-Ranges": "bytes",
      ...(range
        ? { "Content-Range": "bytes " + start + "-" + end + "/" + size }
        : {}),
    });
    createReadStream(file, { start, end }).pipe(res);
  } catch (e) {
    if (e.message === "RT_REQUIRED" || e.code === "23505") {
      res.writeHead(409);
      return res.end("Conflict");
    }
    res.writeHead(403);
    res.end("Akses atau data tidak valid");
  }
}).listen(port, process.env.HOST || "127.0.0.1", () =>
  console.log("KTR Care http://127.0.0.1:" + port),
);
