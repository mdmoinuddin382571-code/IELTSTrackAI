// Offline only. Copy into a private tools directory containing kokoro-js 1.2.1 and
// model/ (onnx-community/Kokoro-82M-v1.0-ONNX, model_quantized.onnx). Run from the repo root.
// node /path/to/render-practice.mjs course. Rerun to reuse completed voice turns.
import { KokoroTTS } from "kokoro-js";
import { env } from "@huggingface/transformers";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const home = new URL("./", import.meta.url).pathname;
env.localModelPath = home;
env.allowRemoteModels = false;
const t = await KokoroTTS.from_pretrained("model", { dtype: "q8", device: "cpu" });
const id = process.argv[2];
if (!/^[a-z][a-z0-9-]*$/.test(id)) throw Error("Supply a topic slug");
const data = fs.readFileSync(`src/topics/${id}.txt`, "utf8").trim().split("\n");
if (data.length !== 40) throw Error(data.length);
let times = [];
const manifest = [];
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
for (let j = 0; j < 4; j++) {
  let pcm = [];
  let seconds = 0;
  for (const line of data.slice(10 * j, 10 * j + 10)) {
    times.push(Math.floor(seconds));
    let k = 0;
    for (const text of line.split("~")[0].split("/")) {
      const voice = [
        ["af_heart", "bm_george"],
        ["bf_emma"],
        ["am_michael", "bf_emma"],
        ["bm_george"],
      ][j][k++];
      const file =
        home +
        createHash("sha256")
          .update(voice + text)
          .digest("hex") +
        ".raw";
      if (!fs.existsSync(file)) {
        const a = await t.generate(text, { voice, speed: 0.94 });
        fs.writeFileSync(file + ".part", Buffer.from(a.audio.buffer));
        fs.renameSync(file + ".part", file);
      }
      const buf = fs.readFileSync(file);
      pcm.push(buf, Buffer.alloc(48000));
      seconds += buf.length / 96000 + 0.5;
    }
  }
  console.log(id, j, seconds);
  execFileSync(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "f32le",
      "-ar",
      "24000",
      "-ac",
      "1",
      "-i",
      "-",
      "-b:a",
      "56k",
      `public/practice/${id}-${j}.mp3`,
    ],
    { input: Buffer.concat(pcm) },
  );
  manifest.push({
    script: digest(
      data
        .slice(10 * j, 10 * j + 10)
        .map((l) => l.split("~")[0])
        .join("\n"),
    ),
    audio: digest(fs.readFileSync(`public/practice/${id}-${j}.mp3`)),
  });
}
fs.writeFileSync(`src/topics/${id}.manifest.json`, JSON.stringify(manifest));
fs.writeFileSync(`src/topics/${id}.json`, JSON.stringify(times));
