import { spawnSync } from "node:child_process";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import assert from "node:assert/strict";
import ffmpeg from "ffmpeg-static";
const logo = await loadImage("media/studio/ppni.avif");
const g = createCanvas(32, 32).getContext("2d");
g.drawImage(logo, 0, 0, 32, 32);
const ref = g.getImageData(0, 0, 32, 32).data;
function check(data, path) {
  let total = 0,
    n = 0;
  for (let p = 0; p < ref.length; p += 4) {
    if (ref[p + 3] < 252) continue;
    for (let k = 0; k < 3; k++) total += Math.abs(ref[p + k] - data[p + k]);
    n += 3;
  }
  assert(total / n < 34, path + " logo error " + (total / n).toFixed(1));
}
for (const portrait of [false, true]) {
  const [x, y, w, h] = portrait ? [824, 80, 139, 136] : [1680, 64, 128, 125];
  for (let i = 1; i <= 5; i++) {
    const path = "public/video/" + (portrait ? "portrait/" : "") + i;
    const poster = await loadImage(path + ".png");
    g.drawImage(poster, x, y, w, h, 0, 0, 32, 32);
    check(g.getImageData(0, 0, 32, 32).data, path + ".png");
    const result = spawnSync(
      ffmpeg,
      [
        "-loglevel",
        "error",
        "-i",
        path + ".mp4",
        "-vf",
        "crop=" + [w, h, x, y].join(":") + ":exact=1,scale=32:32",
        "-an",
        "-pix_fmt",
        "rgba",
        "-f",
        "rawvideo",
        "pipe:1",
      ],
      { maxBuffer: 8e6 },
    );
    assert.equal(result.status, 0, result.stderr.toString());
    const bytes = 32 * 32 * 4;
    assert(result.stdout.length > bytes * 900);
    for (let j = 0; j < result.stdout.length; j += bytes)
      check(result.stdout.subarray(j, j + bytes), path + " frame " + j / bytes);
    console.log(path, result.stdout.length / bytes, "frames + poster OK");
  }
}
