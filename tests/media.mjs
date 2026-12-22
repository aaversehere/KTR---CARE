import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import ffmpeg from "ffmpeg-static";
const portrait =
  existsSync("public/video/portrait/1.mp4") || process.argv.includes("--both");
for (const variant of portrait ? ["", "portrait/"] : [""])
  for (const [i, length] of [38, 39, 35, 37, 44].entries()) {
    if (Number(process.argv[2]) && i + 1 !== +process.argv[2]) continue;
    const path = "public/video/" + variant + (i + 1);
    assert(existsSync(path + ".png"));
    const duration =
      "00:0" +
      Math.floor(length / 60) +
      ":" +
      String(length % 60).padStart(2, "0");
    const { status, stdout, stderr } = spawnSync(
      ffmpeg,
      [
        "-hide_banner",
        "-i",
        path + ".mp4",
        "-map",
        "0:a",
        "-ar",
        "8000",
        "-ac",
        "1",
        "-f",
        "s16le",
        "pipe:1",
      ],
      { maxBuffer: 3e6 },
    );
    assert.equal(status, 0);
    const info = stderr.toString();
    assert.match(
      info,
      variant
        ? /Video: h264.+1080x1920.+30 fps/
        : /Video: h264.+1920x1080.+30 fps/,
    );
    assert.match(info, /Audio: aac/);
    assert(info.includes("Duration: " + duration));
    const audio = new Int16Array(
      stdout.buffer,
      stdout.byteOffset,
      stdout.length / 2,
    );
    const vtt = readFileSync("public/video/" + (i + 1) + ".vtt", "utf8");
    let prev = 0,
      lines = 0;
    function seconds(code) {
      const [h, m, s] = code.split(":").map(Number);
      return h * 3600 + m * 60 + s;
    }
    for (const [_, a, b] of vtt.matchAll(/([\d:.]+) --> ([\d:.]+)/g)) {
      const start = seconds(a),
        end = seconds(b);
      assert(start >= prev && end > start && end <= length);
      prev = end;
      lines++;
    }
    assert(lines >= 10);
    for (let j = 0; j < 6; j++) {
      const chunk = audio.subarray(
        (j * length * 8000) / 6,
        ((j + 1) * length * 8000) / 6,
      );
      assert(
        chunk.some((v) => Math.abs(v) > 4500),
        "No narration peak in scene " + j,
      );
    }
    console.log(
      path,
      duration,
      lines,
      "subtitles, six audible sections, 1080p30 H.264 AAC",
    );
  }
