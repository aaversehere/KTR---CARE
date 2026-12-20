import { createCanvas } from "@napi-rs/canvas";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import ff from "ffmpeg-static";
const dir = "public/video/";
mkdirSync(dir, { recursive: true });
mkdirSync(".local", { recursive: true });
const C = createCanvas(960, 540),
  c = C.getContext("2d"),
  ink = "#11394a",
  green = "#007d70",
  red = "#ef6952",
  yellow = "#ffbf45",
  skin = "#f3ac76",
  white = "#fff",
  sin = Math.sin;
function box(x, y, w, h, color, r = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}
function dot(x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}
function line(x, y, a, b, color, w) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(a, b);
  c.stroke();
}
function label(s, x, y, n, color = ink) {
  c.fillStyle = color;
  c.font = "bold " + n + "px Arial";
  c.textAlign = "center";
  c.fillText(s, x, y, 900);
}
function person(x, y, k, col, t, walk, talk) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  const step = walk ? sin(6 * t) : 0;
  for (let d of [-1, 1]) {
    let foot = d * (17 + 24 * step),
      fy = -8 - Math.max(0, d * step) * 13;
    line(d * 14, -80, foot, fy, ink, 19);
    line(foot, fy, foot + 11, fy, green, 14);
  }
  c.translate(0, -Math.abs(step) * 6 + sin(3 * t) * 2);
  for (let d of [-1, 1]) {
    const a = walk ? step * d : talk && d === 1 ? 1.9 + 0.32 * sin(5 * t) : 0.2;
    let ex = d * (29 + 27 * sin(a)),
      ey = -137 + 31 * Math.cos(a);
    line(d * 22, -141, ex, ey, col, 20);
    line(
      ex,
      ey,
      ex + d * 21 * sin(a + 0.45),
      ey + 32 * Math.cos(a + 0.45),
      skin,
      14,
    );
  }
  box(-32, -158, 64, 91, col, 19);
  dot(0, -155, 13, skin);
  dot(-4, -201, 47, ink);
  box(-39, -225, 80, 67, skin, 29);
  dot(-38, -188, 9, skin);
  dot(-21, -225, 19, ink);
  box(-31, -245, 70, 26, ink, 13);
  for (let d of [-1, 1]) dot(7 + d * 16, -197, t % 3 < 0.13 ? 1 : 4, ink);
  box(0, -180, 16, talk ? 6 + 4 * sin(14 * t) : 4, "#873e37", 4);
  c.restore();
}
function sign(x, y, k) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  dot(0, 0, 70, red);
  dot(0, 0, 60, white);
  box(-42, 0, 67, 12, ink);
  box(28, 0, 13, 12, yellow);
  line(32, -10, 27, -25, ink, 4);
  line(-45, -45, 45, 45, red, 12);
  c.restore();
}
function scene(v, i, t, title, caption) {
  const smoky = (v === 2 && i < 3) || (v === 1 && i > 0 && i < 5);
  box(0, 0, 960, 540, smoky ? "#e3e9ef" : "#d9f6f8");
  dot(800 - 3 * t, 105, 43, yellow);
  for (let j = 0; j < 4; j++) {
    let x = ((j * 290 + t * 8) % 1160) - 100;
    dot(x, 115, 28, white);
    box(x - 53, 115, 106, 22, white, 12);
  }
  for (let j = 0; j < 6; j++) {
    let x = j * 190 - 50;
    box(x, 210, 160, 160, j % 2 ? "#aadadd" : "#bee6ea", 15);
    for (let h = 0; h < 3; h++) box(x + 18 + 45 * h, 230, 30, 56, white, 5);
  }
  box(0, 329, 960, 211, "#92d8b1");
  box(0, 370, 960, 170, "#eaf1df");
  for (let x of [60, 900]) {
    box(x, 235, 14, 130, "#99604c");
    dot(x + 7 + sin(t) * 3, 204, 58, green);
    dot(x - 10, 226, 36, "#22ad85");
  }
  const walk = t < 3,
    x = 160 + Math.min(t, 3) * 44;
  if (v === 0) {
    box(402, 156, 374, 198, white, 12);
    box(380, 142, 418, 36, green, 9);
    label(
      [
        "RW 05",
        "KAWASAN TANPA ROKOK",
        "PUSKESMAS",
        "HALTE BUS",
        "TEMPAT KERJA",
        "RW 05",
      ][i],
      590,
      209,
      20,
    );
    for (let j = 0; j < 4; j++) box(425 + j * 86, 232, 66, 120, "#83cfdf", 6);
    sign(585, 288, 0.9 + 0.06 * sin(t * 3));
  } else if (v === 1) {
    dot(590, 246, 147, white);
    line(590, 127, 590, 211, ink, 15);
    for (let d of [-1, 1]) {
      line(590, 199, 590 + d * 48, 242, ink, 12);
      c.save();
      c.translate(590 + d * 59, 260);
      c.scale(1 + 0.08 * sin(3 * t), 1 + 0.08 * sin(3 * t));
      box(-48, -79, 96, 163, smoky ? "#b37681" : "#ff8279", 41);
      line(0, -25, 0, 39, white, 6);
      for (let j = 0; j < 3; j++)
        line(0, -18 + j * 19, 20 * d, j * 19, white, 4);
      c.restore();
    }
    if (i === 2 || i === 3) label("NIKOTIN", 590, 374, 21, red);
  } else if (v === 2) {
    box(387, 231, 400, 130, "#3987a0", 35);
    box(357, 302, 460, 66, "#57b9bb", 23);
    person(669, 389, 1, "#3973be", t, false, i > 3);
    if (smoky) {
      box(562, 287, 62, 8, white);
      box(559, 287, 9, 8, red);
    } else sign(484, 223, 0.82);
  } else {
    person(450, 380, 0.93, yellow, t, false, i === 1);
    person(742, 382, 1.04, "#327cc0", t, false, i === 5);
    if (i >= 3) {
      box(505, 116, 152, 250, ink, 22);
      box(514, 133, 134, 211, white, 14);
      label("KTR Care", 581, 170, 19, green);
      for (let a = 0; a < 4; a++)
        box(
          530,
          189 + 28 * a,
          Math.min(102, Math.max(1, (t - a) * 80)),
          14,
          "#a0dfd4",
          7,
        );
      box(529, 300, 104, 32, green, 8);
      label(["Lapor", "Anonim", "Selesai"][i - 3], 581, 321, 16, white);
    } else sign(585, 201, 1);
  }
  person(
    x,
    391,
    v === 2 ? 0.68 : 0.94,
    v === 2 ? yellow : green,
    t,
    walk,
    !walk,
  );
  if (smoky)
    for (let a = 0; a < 28; a++) {
      let z = (a / 28 + t * 0.21) % 1;
      dot(
        564 - z * 265 + sin(z * 18) * 12,
        285 - z * 129 + sin(a) * 18,
        5 + z * 27,
        "#50607938",
      );
    }
  if (v === 3 && i === 2) label("“Permisi, Pak…”", 284, 124, 23);
  box(0, 0, 960, 71, green);
  label(title, 480, 44, 27, white);
  box(0, 409, 960, 131, ink);
  caption.split("\n").forEach((s, j) => label(s, 480, 454 + j * 33, 23, white));
  box(0, 531, (960 * (i + t / (v % 2 ? 17.5 : 15))) / 6, 9, yellow);
}
const stamp = (n) => new Date(Math.round(n * 1000)).toISOString().slice(11, 23);
for (const [v, part] of readFileSync("media/naskah.md", "utf8")
  .replaceAll("\r", "")
  .split("\n## ")
  .slice(1)
  .entries()) {
  const id = v + 1,
    D = v % 2 ? 105 : 90,
    [title, ...lines] = part.trim().split("\n").filter(Boolean);
  let music = Buffer.alloc(2 * 22050 * D);
  const notes = [0, 4, 7, 11, 9, 7, 4, 2, 5, 9, 12, 9, 7, 4, 2, 4];
  for (let i = 0; i < music.length / 2; i++) {
    let t = i / 22050,
      p = t % 0.5,
      f = 261.63 * 2 ** ((notes[(Math.floor(t * 2) + v * 4) % 16] + v) / 12);
    music.writeInt16LE(
      Math.round(
        (sin(6.283185 * f * p) + 0.25 * sin(12.56637 * f * p)) *
          1400 *
          Math.min(1, p * 60) *
          Math.exp(-6 * p) *
          Math.min(1, D - t),
      ),
      i * 2,
    );
  }
  writeFileSync(".local/music.raw", music);
  const voice = ["wav", "mp3", "m4a"]
    .map((e) => ".recordings/" + id + "." + e)
    .find(existsSync);
  let captions = [],
    vtt = "WEBVTT\n\n";
  lines.forEach((s, j) => {
    let rows = [""];
    for (let word of s.split(" ")) {
      if (rows.at(-1).length + word.length > 68) rows.push("");
      rows[rows.length - 1] += word + " ";
    }
    let a = [];
    while (rows.length) a.push(rows.splice(0, 2).join("\n"));
    captions.push(a);
    a.forEach((z, k) => {
      vtt +=
        stamp(((j + k / a.length) * D) / 6) +
        " --> " +
        stamp(((j + (k + 1) / a.length) * D) / 6) +
        "\n" +
        z +
        "\n\n";
    });
  });
  writeFileSync(dir + id + ".vtt", vtt);
  let proc = spawn(
    ff,
    [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgba",
      "-s",
      "960x540",
      "-r",
      "12",
      "-i",
      "pipe:0",
      "-f",
      "s16le",
      "-ar",
      "22050",
      "-ac",
      "1",
      "-i",
      ".local/music.raw",
      ...(voice
        ? [
            "-i",
            voice,
            "-filter_complex",
            "[1:a][2:a]amix=inputs=2:duration=first:weights=0.45 1:normalize=0[a]",
            "-map",
            "0:v",
            "-map",
            "[a]",
          ]
        : []),
      "-vf",
      "scale=1280:720,fps=30",
      "-pix_fmt",
      "yuv420p",
      "-c:v",
      "libx264",
      "-threads",
      "3",
      "-preset",
      "veryfast",
      "-crf",
      "23",
      "-c:a",
      "aac",
      "-movflags",
      "+faststart",
      dir + id + ".mp4",
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  let end = once(proc, "exit");
  for (let f = 0; f < D * 12; f++) {
    let t = f / 12,
      j = Math.floor((t * 6) / D),
      a = captions[j];
    scene(
      v,
      j,
      t - (j * D) / 6,
      title,
      a[Math.floor(((t * 6) / D - j) * a.length)],
    );
    if (f === 53) writeFileSync(dir + id + ".png", C.toBuffer("image/png"));
    if (!proc.stdin.write(Buffer.from(C.data())))
      await once(proc.stdin, "drain");
  }
  proc.stdin.end();
  if ((await end)[0]) throw Error("Render gagal");
  console.log(id, title, voice || "pratinjau");
}
