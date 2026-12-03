#!/usr/bin/env node
// Narrate a Markdown story into a mono MP3 with Kokoro TTS.
// Usage: node tools/narrate.mjs <story.md> <out.mp3> [voice]
// Needs kokoro-js and @breezystack/lamejs in node_modules (see README).
import { readFileSync, writeFileSync } from "node:fs";
import { KokoroTTS } from "kokoro-js";
import { Mp3Encoder } from "@breezystack/lamejs";

const [, , input, output, voice = "af_heart"] = process.argv;
if (!input || !output) {
  console.error("usage: narrate.mjs <story.md> <out.mp3> [voice]");
  process.exit(2);
}


function toParagraphs(md) {
  const body = md.replace(/^---\n[\s\S]*?\n---\n/, "");
  return body
    .replace(/<!--[\s\S]*?-->/g, "")
    .split(/\n\s*\n/)
    .map((p) => p
      .replace(/^#+\s*/gm, "")
      .replace(/^>\s?/gm, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[*_`]/g, "")
      .replace(/^\s*([-*]|\d+\.)\s+/gm, "")
      .replace(/\s+/g, " ")
      .trim())
    .filter((p) => p && !/^(—|-|\*){3,}$/.test(p));
}

// Keep each request well under Kokoro's token window.
function chunks(paragraph, max = Number(process.env.CHUNK_CHARS || 900)) {
  const sentences = paragraph.match(/[^.!?…]+[.!?…]+["'”’)]*\s*|[^.!?…]+$/g) || [paragraph];
  const out = [];
  let cur = "";
  for (const s of sentences) {
    if ((cur + s).length > max && cur) { out.push(cur.trim()); cur = ""; }
    cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: process.env.KOKORO_DTYPE || "fp32", device: "cpu" });
const paragraphs = toParagraphs(readFileSync(input, "utf8"));
let rate = 24000;
const parts = [];
for (const [i, p] of paragraphs.entries()) {
  for (const c of chunks(p)) {
    const audio = await tts.generate(c, { voice });
    rate = audio.sampling_rate;
    parts.push(audio.audio, new Float32Array(Math.round(rate * 0.12)));
  }
  parts.push(new Float32Array(Math.round(rate * (i === 0 ? 1.2 : 0.5))));
}
const total = parts.reduce((n, a) => n + a.length, 0);
const pcm = new Int16Array(total);
let o = 0;
for (const a of parts) for (const v of a) pcm[o++] = Math.max(-1, Math.min(1, v)) * 32767;

const enc = new Mp3Encoder(1, rate, Number(process.env.MP3_KBPS || 128));
const mp3 = [];
for (let i = 0; i < pcm.length; i += 1152) {
  const b = enc.encodeBuffer(pcm.subarray(i, i + 1152));
  if (b.length) mp3.push(Buffer.from(b));
}
const end = enc.flush();
if (end.length) mp3.push(Buffer.from(end));
const buf = Buffer.concat(mp3);
writeFileSync(output, buf);
console.log(JSON.stringify({ output, bytes: buf.length, seconds: Math.round(total / rate), voice }));
