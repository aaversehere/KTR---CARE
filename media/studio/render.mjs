import { createCanvas, loadImage, GlobalFonts } from "@napi-rs/canvas";
import fs from "node:fs";
import { once } from "node:events";
import { spawn } from "node:child_process";
import ffmpeg from "ffmpeg-static";
const dir = "media/studio/",
  work = ".local/studio/";
const [clinic, doctor, atlas, logo, ...screens] = await Promise.all(
  [
    "clinic.png",
    "doctor.png",
    "atlas.png",
    "ppni.avif",
    ...Array.from({ length: 6 }, (_, i) => "screen" + i + ".png"),
  ].map((f) => loadImage(dir + f)),
);
GlobalFonts.registerFromPath(
  "node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  "Jakarta",
);
const { sin, cos, PI } = Math;
function canvas(w, h) {
  return createCanvas(w, h).getContext("2d");
}
function box(g, x, y, w, h, r, color, edge) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = color;
  g.fill();
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = 2;
    g.stroke();
  }
}
function label(g, s, x, y, n, color = "#fff", align = "center", max = 980) {
  g.fillStyle = color;
  g.textAlign = align;
  g.font = "bold " + n + "px Jakarta, Arial";
  g.fillText(s, x, y, max);
}
function ellipse(g, x, y, w, h, color) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, 2 * PI);
  g.fillStyle = color;
  g.fill();
}
// Key the three separate animation poses in the supplied sprite sheet.
const sprites = [0, 1, 2].map((i) => {
  const g = canvas(512, 1024);
  g.drawImage(doctor, -512 * i, 0);
  const im = g.getImageData(0, 0, 512, 1024),
    a = im.data;
  for (let k = 0; k < a.length; k += 4) {
    const spill = a[k + 1] - Math.max(a[k], a[k + 2]);
    if (spill > 12) {
      a[k + 3] = Math.max(0, 255 - (spill - 12) * 1.7);
      a[k + 1] -= Math.round(spill * 0.95);
    }
  }
  g.putImageData(im, 0, 0);
  return g.canvas;
});
function face(g, pose, t, phoneme) {
  g.save();
  g.translate([269, 258, 243][pose], 318);
  const blink = Math.min(
    1,
    Math.max(0, 1 - Math.abs(((t + 0.2) % 3.74) - 2.48) / 0.105),
  );
  if (blink > 0.1) {
    for (const x of [-36, 35]) {
      g.save();
      g.translate(x, -73);
      const eye = g.createLinearGradient(0, -9, 0, 9);
      eye.addColorStop(0, "#8e5039");
      eye.addColorStop(1, "#de9d78");
      ellipse(g, 0, -8 + 8 * blink, 18, 9 * blink, eye);
      g.beginPath();
      g.moveTo(-18, -6 + blink * 6);
      g.quadraticCurveTo(0, -3 + blink * 13, 17, -6 + blink * 6);
      g.strokeStyle = "#4b271c";
      g.lineWidth = 2;
      g.stroke();
      g.restore();
    }
  }
  if (phoneme && !"bmp ".includes(phoneme)) {
    const round = "uʊoɔw".includes(phoneme);
    const h = round
      ? 10
      : "aɑɐ".includes(phoneme)
        ? 13
        : "əɛeɜ".includes(phoneme)
          ? 8
          : "iɪj".includes(phoneme)
            ? 5
            : 3.5;
    const w = round ? 15 : h >= 10 ? 29 : 28;
    const lip = g.createLinearGradient(0, -7, 0, h + 9);
    lip.addColorStop(0, "#924736");
    lip.addColorStop(0.65, "#ba584c");
    lip.addColorStop(0.9, "#e58b77");
    lip.addColorStop(1, "#c26752");
    g.beginPath();
    g.moveTo(-w, -2);
    g.quadraticCurveTo(0, -h * 0.6 - 6, w, -2);
    g.bezierCurveTo(0.6 * w, 1.8 * h + 9, -0.6 * w, 1.8 * h + 9, -w, -2);
    g.fillStyle = lip;
    g.fill();
    g.beginPath();
    g.moveTo(-w + 1, -2);
    g.quadraticCurveTo(0, -h * 0.54 - 2, w - 1, -2);
    g.bezierCurveTo(0.6 * w, h * 1.45 + 2, -0.6 * w, h * 1.45 + 2, -w + 1, -2);
    g.fillStyle = "#4d1c1b";
    g.fill();
    g.clip();
    ellipse(g, 0, h + 3, w * 0.75, h * 0.6, "#bb615f");
    if (!round) ellipse(g, 0, -5, w * 0.81, 7, "#fff2de");
  }
  g.restore();
}
function tile(g, id, x, y, size) {
  const col = id % 3,
    row = Math.floor(id / 3),
    xs = [0, 414, 831, 1254],
    ys = [0, 405, 798, 1254];
  const art = canvas(480, 480);
  art.drawImage(
    atlas,
    xs[col],
    ys[row],
    xs[col + 1] - xs[col],
    ys[row + 1] - ys[row],
    0,
    0,
    480,
    480,
  );
  const im = art.getImageData(0, 0, 480, 480);
  for (let n = 0; n < im.data.length; n += 4) {
    const [r, b, c] = [im.data[n], im.data[n + 1], im.data[n + 2]];
    if (r < 32 && b < 86 && c < 99 && c > b && b > r + 18)
      im.data[n + 3] = Math.min(255, Math.max(0, (r - 9) * 11, (b - 65) * 10));
  }
  art.putImageData(im, 0, 0);
  g.drawImage(art.canvas, x - size / 2, y - size / 2, size, size);
}
function panel(g, s, i, v, x, y, w, h) {
  const cx = x + w / 2,
    cy = y + h * 0.55;
  const grad = g.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, "#145668f5");
  grad.addColorStop(0.6, "#043647f5");
  grad.addColorStop(1, "#0c4658f2");
  g.shadowColor = "#14394560";
  g.shadowBlur = 32;
  g.shadowOffsetY = 16;
  box(g, x, y, w, h, 45, grad, "#b6f7ff");
  g.shadowBlur = 0;
  g.shadowOffsetY = 0;
  box(g, x + 15, y + 15, w - 30, h - 30, 32, "#00000000", "#8deef22e");
  for (let k = 0; k < 44; k++)
    for (let j = 0; j < 23; j++)
      ellipse(
        g,
        x + 45 + ((w - 90) * k) / 43,
        y + 105 + ((h - 160) * j) / 22,
        1.3,
        1.3,
        "#99e8eb37",
      );
  label(g, s.name, cx, y + 84, v ? 47 : 51, "#f4ffff", "center", w - 100);
  box(g, cx - 36, y + 111, 72, 5, 2, "#79e0df");
  if (s.art < 9) {
    const size = Math.min(h - 185, w - 130);
    tile(g, s.art, cx, cy + 15, size);
  } else {
    const n = s.art - 9,
      screen = screens[n];
    const sy = [185, 349, 35, 167, 477, 91][n];
    const sw = w - 130,
      sh = h - 202;
    const scale = Math.min(1.62, sw / 390, sh / 265);
    const tw = 390 * scale,
      th = Math.min(sh, (844 - sy) * scale);
    const left = cx - tw / 2,
      top = y + 136;
    box(g, left - 7, top - 7, tw + 14, th + 14, 26, "#93e2e9");
    g.save();
    g.beginPath();
    g.roundRect(left, top, tw, th, 20);
    g.clip();
    g.drawImage(screen, 0, sy, 390, th / scale, left, top, tw, th);
    g.restore();
    const focus = [345, 455, 235, 330, 745, 320][n];
    const fy = top + (focus - sy) * scale;
    if (n !== 4)
      box(g, left + 14, fy - 32, tw - 28, 69, 16, "#0fcebb12", "#14a998");
  }
}
function compose(data, j, v, num) {
  const W = v ? 1080 : 1920,
    H = v ? 1920 : 1080,
    g = canvas(W, H),
    s = data.scenes[j];
  const zoom =
    Math.max(W / clinic.width, H / clinic.height) * (1 + 0.04 * (j % 2));
  g.drawImage(
    clinic,
    (W - clinic.width * zoom) / 2,
    (H - clinic.height * zoom) / 2,
    clinic.width * zoom,
    clinic.height * zoom,
  );
  const pose = [0, 0, 1, 0, 1, 2][j];
  const scale = v ? 1.61 : 1.52 + (j % 2) * 0.14;
  const ox = (v ? 540 : 1450) - [269, 258, 243][pose] * scale,
    oy = v ? -30 : -44;
  const x = v ? 91 : 106,
    y = v ? 867 : 153,
    w = v ? 898 : 938,
    h = v ? 786 : 735;
  g.drawImage(sprites[pose], ox, oy, 512 * scale, 1024 * scale);
  panel(g, s, j, v, x, y, w, h);
  const lx = v ? 824 : 1680,
    ly = v ? 80 : 64,
    lw = v ? 139 : 128;
  g.shadowColor = "#4e2a1944";
  g.shadowBlur = 13;
  g.drawImage(logo, lx, ly, lw, (lw * logo.height) / logo.width);
  g.shadowBlur = 0;
  const bx = v ? 106 : 112,
    by = v ? 111 : 60;
  box(g, bx, by, 292, 62, 31, "#08394b");
  ellipse(g, bx + 33, by + 31, 8, 8, "#81eee3");
  label(g, "KTR CARE   /   0" + num, bx + 59, by + 41, 26, "#effffe", "left");
  const aim = g.canvas;
  return (c, t, p) => {
    c.drawImage(aim, 0, 0);
    c.save();
    c.translate(ox, oy);
    c.scale(scale, scale);
    face(c, pose, t, p);
    c.restore();
    const a = t - s.start;
    const end = data.scenes[j + 1]?.start ?? data.length;
    const ratio = Math.min(1, a / (end - s.start));
    // Perspective projection of moving lights on two tilted orbits.
    if (s.art < 9) {
      for (let k = 0; k < 60; k++) {
        const angle = k * 0.82 + t * 0.52,
          depth = sin(angle) * 0.28,
          proj = 1 / (1 + depth);
        const px = x + w * 0.5 + cos(angle) * w * 0.36 * proj;
        const py =
          y +
          h * 0.56 +
          (sin(angle) * h * 0.24 + cos(angle) * h * (k % 2 ? -0.16 : 0.16)) *
            proj;
        ellipse(
          c,
          px,
          py,
          (1.4 + (k % 4) * 0.42) * proj,
          (1.4 + (k % 4) * 0.42) * proj,
          depth < 0 ? "#c2ffffad" : "#94f5ff48",
        );
      }
    }

    if (s.art === 4 || s.art === 5) {
      c.save();
      c.beginPath();
      const pace = (t * 0.76) % 1;
      for (let k = 0; k <= 180; k++) {
        const u = k / 180,
          beat = (u * 3) % 1;
        const pulse =
          8 * Math.exp(-((beat - 0.23) ** 2) / 0.002) -
          20 * Math.exp(-((beat - 0.38) ** 2) / 0.0009) +
          64 * Math.exp(-((beat - 0.44) ** 2) / 0.00085) -
          24 * Math.exp(-((beat - 0.51) ** 2) / 0.0008) +
          13 * Math.exp(-((beat - 0.74) ** 2) / 0.005);
        const px = x + 80 + u * (w - 160),
          py = y + h - 96 - pulse;
        if (u < pace) c.lineTo(px, py);
      }
      c.lineWidth = 4;
      c.strokeStyle = "#a5feff";
      c.shadowColor = "#10eaff";
      c.shadowBlur = 10;
      c.stroke();
      c.restore();
    }
    if (s.art === 3 || s.art === 6) {
      for (let k = 0; k < 25; k++) {
        const phase = (t * 0.61 + 0.127 * k) % 1;
        const px =
          x +
          w * (s.art === 3 ? (k % 2 ? 0.4 : 0.59) : 0.49) +
          26 * sin(k + t * 3) * phase;
        const py = y + h * (0.49 - 0.28 * phase);
        ellipse(
          c,
          px,
          py,
          3 + phase * 16,
          6 + phase * 20,
          "rgba(249,252,255," + 0.076 * sin(PI * phase) + ")",
        );
      }
    }
    if (s.art >= 9) {
      const n = s.art - 9;
      const yy =
        y +
        136 +
        ([345, 455, 235, 330, 745, 320][n] - [185, 349, 35, 167, 477, 91][n]) *
          1.62;
      const px = x + w * 0.5 + [-150, -162, -140, 184, -253, 201][n];
      const pulse = (a * 0.7) % 1;
      ellipse(
        c,
        px,
        yy,
        9 + pulse * 35,
        9 + pulse * 35,
        "rgba(2,158,152," + 0.55 * (1 - pulse) + ")",
      );
      ellipse(c, px, yy, 10, 10, "#028782");
      ellipse(c, px, yy, 5, 5, "white");
    }
    for (let k = 0; k < 6; k++)
      box(
        c,
        x + 55 + k * ((w - 110) / 6),
        y + h - 41,
        (w - 110) / 6 - 8,
        6,
        3,
        k < j ? "#9ff6ed" : "#a1d9db48",
      );
    if (ratio > 0.03)
      box(
        c,
        x + 55 + j * ((w - 110) / 6),
        y + h - 41,
        ((w - 110) / 6 - 8) * ratio,
        6,
        3,
        "#91fff2",
      );
    if (a < 0.35)
      box(c, x, y, w, h, 42, "rgba(154,255,251," + 0.34 * (1 - a / 0.35) + ")");
  };
}
async function produce(i, v, still) {
  const data = JSON.parse(fs.readFileSync(work + i + ".json", "utf8"));
  data.events = data.events.filter((e) => !["ˈ", "ˌ", "ː"].includes(e[1]));
  const W = v ? 1080 : 1920,
    H = v ? 1920 : 1080;
  const path = work + (v ? "portrait/" : "wide/") + i;
  const out = canvas(W, H);
  let frame = compose(data, 0, v, i);
  frame(out, 1, "");
  fs.writeFileSync(path + ".png", out.canvas.toBuffer("image/png"));
  if (still) {
    frame(out, 2, "a");
    const small = canvas(W / 2, H / 2);
    small.drawImage(out.canvas, 0, 0, W / 2, H / 2);
    fs.writeFileSync(
      path + "-preview.jpg",
      small.canvas.toBuffer("image/jpeg", 90),
    );
    return;
  }
  const fps = 15;
  const enc = spawn(
    ffmpeg,
    [
      "-y",
      "-v",
      "error",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgba",
      "-s",
      W + "x" + H,
      "-r",
      "" + fps,
      "-i",
      "pipe:0",
      "-i",
      work + i + ".wav",
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-threads",
      "4",
      "-crf",
      "19",
      "-r",
      "30",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-ar",
      "44100",
      "-b:a",
      "96k",
      "-movflags",
      "+faststart",
      path + ".mp4",
    ],
    { stdio: ["pipe", "ignore", "inherit"], windowsHide: true },
  );
  const done = once(enc, "close");
  let j = 0,
    ph = -1;
  for (let f = 0; f < data.length * fps; f++) {
    const t = f / fps;
    if (t >= data.scenes[j + 1]?.start) frame = compose(data, ++j, v, i);
    while (data.events[ph + 1]?.[0] <= t + 0.035) ph++;
    frame(out, t, data.events[ph]?.[1] || "");
    if (!enc.stdin.write(out.canvas.data())) await once(enc.stdin, "drain");
  }
  enc.stdin.end();
  if ((await done)[0] !== 0) throw Error("Encoding gagal");
  console.log(new Date().toISOString(), path, "siap");
}
for (const folder of ["wide", "portrait"])
  fs.mkdirSync(work + folder, { recursive: true });
for (const i of (process.argv[2] || "12345").split(""))
  for (const v of [false, true])
    await produce(+i, v, process.argv.includes("--preview"));
