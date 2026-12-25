import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import ffmpeg from "ffmpeg-static";

assert.equal(
  existsSync("public/video/portrait"),
  false,
  "Old portrait video folder should be removed",
);

const length = 10;
for (let i = 1; i <= 5; i++) {
  if (Number(process.argv[2]) && i !== +process.argv[2]) continue;
  const path = "public/video/" + i;
  assert(existsSync(path + ".png"), path + ".png missing");
  assert(existsSync(path + ".mp4"), path + ".mp4 missing");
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
  assert.match(info, /Video: h264.+1024x576.+24 fps/, path + " video format mismatch");
  assert.match(info, /Audio: aac/, path + " audio format mismatch");
  assert(info.includes("Duration: 00:00:10"), path + " duration mismatch");
  const audio = new Int16Array(
    stdout.buffer,
    stdout.byteOffset,
    stdout.length / 2,
  );
  const vtt = readFileSync(path + ".vtt", "utf8");
  let prev = 0,
    lines = 0;
  function seconds(code) {
    const [h, m, s] = code.split(":").map(Number);
    return h * 3600 + m * 60 + s;
  }
  for (const [_, a, b] of vtt.matchAll(/([\d:.]+) --> ([\d:.]+)/g)) {
    const start = seconds(a),
      end = seconds(b);
    assert(start >= prev && end > start && end <= length, path + " invalid cue " + a + " -> " + b);
    prev = end;
    lines++;
  }
  assert(lines >= 3, path + " expected at least 3 subtitle cues");
  for (let j = 0; j < 3; j++) {
    const chunk = audio.subarray(
      Math.floor((j * audio.length) / 3),
      Math.floor(((j + 1) * audio.length) / 3),
    );
    assert(
      chunk.some((v) => Math.abs(v) > 1000),
      path + " no audible peak in section " + j,
    );
  }
  console.log(
    path,
    "00:00:10",
    lines,
    "subtitles, 3 audible sections, 1024x576 24fps H.264 AAC",
  );
}
