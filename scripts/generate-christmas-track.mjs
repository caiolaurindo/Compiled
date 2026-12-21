// Gera a trilha de Natal (Jingle Bells, domínio público, em arranjo lofi) em public/audio.
// Tudo é sintetizado aqui: piano elétrico, celesta, baixo, bateria, guizos e vinil.
// Uso: node scripts/generate-christmas-track.mjs (precisa do ffmpeg no PATH)
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = join(root, "public", "audio", "retrospectiva-natal.m4a");

// Mesmo formato da trilha lofi: 90 s, 44,1 kHz, -22,3 LUFS, pico -4 dBTP.
const SR = 44100;
const SECONDS = 90;
const BARS = 32;
const N = SR * SECONDS;
const BEAT = SECONDS / (BARS * 4); // ≈ 85 BPM
const TAU = Math.PI * 2;

// Aleatório com semente: a trilha sai igual a cada geração.
let seed = 20261225;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const jitter = ms => (rand() - 0.5) * 2 * ms / 1000;

const L = new Float32Array(N);
const R = new Float32Array(N);
const send = new Float32Array(N); // envio para o reverb
const hz = midi => 440 * 2 ** ((midi - 69) / 12);

/** Soma uma amostra em volta do loop: as caudas do fim reaparecem no começo, sem emenda. */
function put(i, value, pan, reverb) {
  const k = ((i % N) + N) % N;
  L[k] += value * Math.cos((pan + 1) * Math.PI / 4);
  R[k] += value * Math.sin((pan + 1) * Math.PI / 4);
  send[k] += value * reverb;
}

function epiano(time, midi, dur, vel, pan = 0, reverb = 0.22) {
  const f = hz(midi);
  const start = Math.round(time * SR);
  const len = Math.round((dur + 1.4) * SR);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const index = 1.1 * Math.exp(-t * 3) + 0.25;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 1.1) * (t > dur ? Math.exp(-(t - dur) * 7) : 1);
    const tine = Math.sin(TAU * f * 14 * t) * 0.05 * Math.exp(-t * 28);
    const v = (Math.sin(TAU * f * t + index * Math.sin(TAU * f * t)) + tine) * env * vel;
    put(start + i, v, pan, reverb);
  }
}

function celesta(time, midi, dur, vel, pan = 0.15, reverb = 0.38) {
  const f = hz(midi);
  const start = Math.round(time * SR);
  const len = Math.round((dur + 2.2) * SR);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.002) * Math.exp(-t * 2.4) * (t > dur + 0.3 ? Math.exp(-(t - dur - 0.3) * 4) : 1);
    const v = (Math.sin(TAU * f * t)
      + 0.3 * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 3)
      + 0.08 * Math.sin(TAU * f * 4.2 * t) * Math.exp(-t * 14)) * env * vel;
    put(start + i, v, pan, reverb);
  }
}

function bass(time, midi, dur, vel) {
  const f = hz(midi);
  const start = Math.round(time * SR);
  const len = Math.round((dur + 0.15) * SR);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.012) * Math.exp(-t * 1.6) * (t > dur ? Math.exp(-(t - dur) * 40) : 1);
    const v = (Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * f * 2 * t)) * env * vel;
    put(start + i, v, 0, 0.02);
  }
}

function kick(time, vel) {
  const start = Math.round(time * SR);
  let phase = 0;
  for (let i = 0; i < SR * 0.45; i++) {
    const t = i / SR;
    phase += TAU * (46 + 70 * Math.exp(-t * 28)) / SR;
    put(start + i, Math.sin(phase) * Math.exp(-t * 8) * vel, 0, 0);
  }
}

function snare(time, vel) {
  const start = Math.round(time * SR);
  let lp = 0;
  let prev = 0;
  for (let i = 0; i < SR * 0.3; i++) {
    const t = i / SR;
    const n = rand() * 2 - 1;
    lp += 0.35 * (n - lp);
    const band = lp - prev; // passa-faixa simples
    prev = lp;
    const v = (band * 1.6 * Math.exp(-t * 16) + Math.sin(TAU * 185 * t) * 0.35 * Math.exp(-t * 30)) * vel;
    put(start + i, v, -0.05, 0.18);
  }
}

function hat(time, vel) {
  const start = Math.round(time * SR);
  let prev = 0;
  for (let i = 0; i < SR * 0.06; i++) {
    const n = rand() * 2 - 1;
    put(start + i, (n - prev) * 0.5 * Math.exp(-(i / SR) * 70) * vel, 0.3, 0.03);
    prev = n;
  }
}

/** Uma sacudida de guizos: vários sininhos metálicos curtos em poucos milissegundos. */
function sleighBells(time, vel, pan = 0.4) {
  const hits = 7 + Math.floor(rand() * 5);
  for (let h = 0; h < hits; h++) {
    const start = Math.round((time + rand() * 0.035) * SR);
    const partials = [0, 1, 2].map(() => ({ f: 4200 + rand() * 4600, p: rand() * TAU, a: 0.4 + rand() * 0.6 }));
    const amp = vel * (0.4 + rand() * 0.6) / hits * 2.2;
    for (let i = 0; i < SR * 0.12; i++) {
      const t = i / SR;
      let v = 0;
      for (const part of partials) v += Math.sin(TAU * part.f * t + part.p) * part.a;
      put(start + i, v * amp * Math.exp(-t * 38), pan, 0.25);
    }
  }
}

// --- Harmonia (voicings sem a fundamental; o baixo toca a raiz) ---
const CHORDS = {
  Gmaj7: { notes: [55, 59, 62, 66], root: 43 },
  "Gmaj7/B": { notes: [55, 59, 62, 66], root: 47 },
  Em7: { notes: [52, 55, 59, 62], root: 40 },
  Am7: { notes: [55, 60, 64, 69], root: 45 },
  D13: { notes: [54, 60, 64, 71], root: 38 },
  D9: { notes: [54, 60, 64, 69], root: 38 },
  Cmaj7: { notes: [52, 55, 59, 64], root: 36 },
  Bm7: { notes: [54, 57, 62, 66], root: 47 },
  G69: { notes: [55, 59, 64, 69], root: 43 },
};

// Refrão de Jingle Bells (James Lord Pierpont, 1857). [batida, nota MIDI, duração em batidas]
const HALF = [
  [0, 71, 1], [1, 71, 1], [2, 71, 2],
  [4, 71, 1], [5, 71, 1], [6, 71, 2],
  [8, 71, 1], [9, 74, 1], [10, 67, 1.5], [11.5, 69, 0.5],
  [12, 71, 4],
];
const MELODY = [
  ...HALF,
  [16, 72, 1], [17, 72, 1], [18, 72, 1.5], [19.5, 72, 0.5],
  [20, 72, 1], [21, 71, 1], [22, 71, 1], [23, 71, 0.5], [23.5, 71, 0.5],
  [24, 71, 1], [25, 69, 1], [26, 69, 1], [27, 71, 1],
  [28, 69, 2], [30, 74, 2],
  ...HALF.map(([b, n, d]) => [b + 32, n, d]),
  [48, 72, 1], [49, 72, 1], [50, 72, 1.5], [51.5, 72, 0.5],
  [52, 72, 1], [53, 71, 1], [54, 71, 1], [55, 71, 0.5], [55.5, 71, 0.5],
  [56, 74, 1], [57, 74, 1], [58, 72, 1], [59, 69, 1],
  [60, 67, 4],
];
const PHRASE_CHORDS = [
  ["Gmaj7"], ["Em7"], ["Am7"], ["D13"], ["Cmaj7"], ["Gmaj7/B"], ["Am7"], ["D9"],
  ["Gmaj7"], ["Em7"], ["Am7"], ["D13"], ["Cmaj7"], ["Bm7"], ["Am7", "D9"], ["G69"],
];

// --- Arranjo: 4 de introdução, 16 de tema, 8 de variação, 4 de saída ---
// O tema começa em 11,25 s: SOUNDTRACKS.christmas.videoStart, em src/lib/video.ts, depende disso.
const bars = [];
const INTRO = [["Gmaj7"], ["Em7"], ["Am7"], ["D13"]];
const OUTRO = [["Cmaj7"], ["Bm7"], ["Am7"], ["D13"]];
INTRO.forEach(c => bars.push({ chords: c, section: "intro" }));
PHRASE_CHORDS.forEach(c => bars.push({ chords: c, section: "theme" }));
PHRASE_CHORDS.slice(8).forEach(c => bars.push({ chords: c, section: "variation" }));
OUTRO.forEach(c => bars.push({ chords: c, section: "outro" }));
if (bars.length !== BARS) throw new Error(`arranjo com ${bars.length} compassos`);

const at = (bar, beat) => (bar * 4 + beat) * BEAT;

function comp(bar, name, from, to, vel) {
  const chord = CHORDS[name];
  // Ataque no tempo e outro no contratempo do 2, como um piano lofi preguiçoso.
  const hits = to - from >= 4 ? [[from, 1.5], [from + 1.5 + 0.08, 2.3]] : [[from, to - from - 0.1]];
  for (const [beat, dur] of hits) {
    chord.notes.forEach((note, i) => {
      epiano(at(bar, beat) + i * 0.014 + jitter(6), note, dur * BEAT, vel * (0.75 + rand() * 0.25), (i - 1.5) * 0.25);
    });
  }
  bass(at(bar, from) + jitter(4), chord.root, Math.min(1.5, to - from) * BEAT, 0.55);
  if (to - from >= 4) {
    bass(at(bar, from + 2) + jitter(4), chord.root + (rand() < 0.5 ? 7 : 12), 1 * BEAT, 0.42);
    bass(at(bar, from + 3.5) + jitter(4), chord.root + 7, 0.4 * BEAT, 0.32);
  }
}

bars.forEach((bar, index) => {
  const split = bar.chords.length === 2;
  bar.chords.forEach((name, i) => comp(index, name, split ? i * 2 : 0, split ? i * 2 + 2 : 4, bar.section === "intro" ? 0.13 : 0.15));

  const drums = bar.section === "theme" || bar.section === "variation" || (bar.section === "outro" && index < BARS - 2);
  if (drums) {
    kick(at(index, 0) + jitter(3), 0.9);
    kick(at(index, 2.5) + jitter(3), 0.6);
    if (bar.section !== "outro") kick(at(index, 3.5) + jitter(3), 0.35);
    snare(at(index, 1) + jitter(5), 0.32);
    snare(at(index, 3) + jitter(5), 0.32);
  }
  if (drums || (bar.section === "intro" && index >= 2) || bar.section === "outro") {
    for (let e = 0; e < 8; e++) {
      const swing = e % 2 ? 0.16 : 0; // colcheias com swing
      hat(at(index, e / 2 + swing) + jitter(4), e % 2 ? 0.12 : 0.2);
    }
  }

  // Guizos de trenó: nas batidas, com colcheias fantasmas na variação.
  const bellVel = bar.section === "intro" ? 0.1 : bar.section === "outro" ? 0.08 : 0.14;
  for (let b = 0; b < 4; b++) {
    if (bar.section === "intro" && b % 2 === 0) continue;
    sleighBells(at(index, b) + jitter(4), bellVel);
    if (bar.section === "variation") sleighBells(at(index, b + 0.58), bellVel * 0.45);
  }
});

// Melodia: celesta no tema; piano elétrico com celesta duas oitavas acima na variação.
for (const [beat, note, dur] of MELODY) {
  celesta(at(4, beat) + jitter(7), note + 12, dur * BEAT, 0.42);
}
for (const [beat, note, dur] of MELODY.filter(([beat]) => beat >= 32)) {
  const time = at(20, beat - 32) + jitter(7);
  epiano(time, note, dur * BEAT, 0.38, 0.1, 0.3);
  celesta(time + 0.01, note + 24, dur * BEAT, 0.12, -0.25, 0.45);
}
// Na saída, o "jingle bells, jingle bells" volta baixinho e leva de volta ao começo.
for (const [beat, note, dur] of HALF.slice(0, 6)) celesta(at(28, beat) + jitter(7), note + 12, dur * BEAT, 0.28);

// --- Vinil: chiado e estalos ---
{
  let hiss = 0;
  for (let i = 0; i < N; i++) {
    hiss += 0.05 * ((rand() * 2 - 1) - hiss);
    L[i] += hiss * 0.02;
    R[i] += hiss * 0.02;
  }
  for (let c = 0; c < SECONDS * 7; c++) {
    const start = Math.floor(rand() * N);
    const amp = (rand() < 0.15 ? 0.09 : 0.03) * (rand() < 0.5 ? -1 : 1);
    for (let i = 0; i < 40; i++) put(start + i, amp * Math.exp(-i / 6) * (i % 2 ? -0.6 : 1), rand() - 0.5, 0);
  }
}

// --- Reverb (Freeverb simplificado), processado em duas voltas para o loop fechar sem emenda ---
function reverb(input, offset) {
  const out = new Float32Array(N);
  const combs = [1116, 1188, 1277, 1356, 1422, 1491].map(d => ({ buf: new Float32Array(d + offset), i: 0, lp: 0 }));
  const allpasses = [556, 441, 341].map(d => ({ buf: new Float32Array(d + offset), i: 0 }));
  for (let n = 0; n < N * 2; n++) {
    const x = input[n % N] * 0.12;
    let y = 0;
    for (const c of combs) {
      const v = c.buf[c.i];
      c.lp = v * 0.7 + c.lp * 0.3;
      c.buf[c.i] = x + c.lp * 0.86;
      c.i = (c.i + 1) % c.buf.length;
      y += v;
    }
    for (const a of allpasses) {
      const v = a.buf[a.i];
      a.buf[a.i] = y + v * 0.5;
      a.i = (a.i + 1) % a.buf.length;
      y = v - y;
    }
    if (n >= N) out[n - N] = y;
  }
  return out;
}
const wetL = reverb(send, 0);
const wetR = reverb(send, 23);

// --- Mixagem: reverb, filtro passa-baixa lofi (também em duas voltas) e saturação leve ---
function lowpass(buf, cutoff) {
  const a = 1 - Math.exp(-TAU * cutoff / SR);
  let s1 = 0;
  let s2 = 0;
  const out = new Float32Array(N);
  for (let n = 0; n < N * 2; n++) {
    s1 += a * (buf[n % N] - s1);
    s2 += a * (s1 - s2);
    if (n >= N) out[n - N] = s2;
  }
  return out;
}
for (let i = 0; i < N; i++) {
  L[i] += wetL[i];
  R[i] += wetR[i];
}
const outL = lowpass(L, 7500);
const outR = lowpass(R, 7500);
let peak = 0;
for (let i = 0; i < N; i++) {
  outL[i] = Math.tanh(outL[i] * 1.3) / 1.3;
  outR[i] = Math.tanh(outR[i] * 1.3) / 1.3;
  peak = Math.max(peak, Math.abs(outL[i]), Math.abs(outR[i]));
}

// --- WAV float 32 temporário e codificação AAC com loudness igual à trilha lofi ---
const dir = mkdtempSync(join(tmpdir(), "recompiled-xmas-"));
const wav = join(dir, "natal.wav");
{
  const data = Buffer.alloc(N * 2 * 4);
  for (let i = 0; i < N; i++) {
    data.writeFloatLE(outL[i] / peak * 0.7, i * 8);
    data.writeFloatLE(outR[i] / peak * 0.7, i * 8 + 4);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(3, 20); // float
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(SR, 24);
  header.writeUInt32LE(SR * 8, 28);
  header.writeUInt16LE(8, 32);
  header.writeUInt16LE(32, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  writeFileSync(wav, Buffer.concat([header, data]));
}

try {
  // Duas passadas de loudnorm: mede, depois aplica de forma linear (sem compressão).
  const target = "I=-22.3:TP=-4:LRA=8";
  const first = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", wav, "-af", `loudnorm=${target}:print_format=json`, "-f", "null", "-"], { encoding: "utf8" });
  if (first.status !== 0) throw new Error(first.stderr);
  const json = first.stderr.slice(first.stderr.lastIndexOf("{"));
  const m = JSON.parse(json.slice(0, json.indexOf("}") + 1));
  const measured = `measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  execFileSync("ffmpeg", [
    "-hide_banner", "-v", "error", "-y", "-i", wav,
    "-af", `loudnorm=${target}:${measured}`, "-ar", String(SR),
    "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", OUTPUT,
  ], { stdio: "inherit" });
  console.log(`Trilha de Natal gerada em ${OUTPUT}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
