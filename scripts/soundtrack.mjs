// Render once at development time so the first input never has to synthesize music.
import { mkdirSync, writeFileSync } from "node:fs";
const rate = 24000,
  tau = 2 * Math.PI;
let seed = 103;
const rand = () =>
  ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296) * 2 - 1;
const note = (m) => 440 * 2 ** ((m - 69) / 12),
  sin = Math.sin,
  exp = Math.exp;
mkdirSync("public/audio", { recursive: true });
function track(name, duration, compose, level = 0.8) {
  const n = Math.round(rate * duration),
    l = new Float32Array(n),
    r = new Float32Array(n);
  function add(at, len, fn, gain = 1, pan = 0) {
    for (let j = 0; j < len * rate; j++) {
      const t = j / rate,
        i = (Math.round(at * rate) + j) % n;
      const a = gain * fn(t) * Math.min(1, t * 550, (len - t) * 90);
      l[i] += a * Math.sqrt(1 - pan);
      r[i] += a * Math.sqrt(1 + pan);
    }
  }
  compose(add);
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF");
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 4, 40);
  let energy = 0;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 2; c++) {
      const a = Math.tanh((c ? r : l)[i]) * level;
      energy += a * a;
      buf.writeInt16LE(Math.round(a * 32767), 44 + i * 4 + c * 2);
    }
  }
  console.log(name, "RMS dB", Math.round(10 * Math.log10(energy / (2 * n))));
  writeFileSync("public/audio/" + name + ".wav", buf);
}
function pluck(f) {
  return (t) => {
    const a = t * tau * f + 0.16 * exp(-30 * t);
    return (
      (sin(a) +
        0.28 * sin(a * 2.003) * exp(-7 * t) +
        0.21 * sin(a * 3.01) * exp(-11 * t) +
        0.12 * sin(a * 5.005) * exp(-18 * t) +
        0.2 * rand() * exp(-180 * t)) *
      exp(-7.4 * t)
    );
  };
}
function drum(f, snap) {
  return (t) =>
    (sin(tau * f * t + 3.1 * (1 - exp(-55 * t))) +
      0.34 * sin(tau * f * 2.018 * t) * exp(-16 * t)) *
      exp(-13 * t) +
    snap * rand() * exp(-64 * t);
}
function wind(f) {
  let air = 0;
  return (t) => {
    air += 0.12 * (rand() - air);
    const a = t * tau * f + 0.13 * sin(t * 32) + 0.45 * exp(-45 * t);
    return (
      (sin(a) + 0.12 * sin(2 * a) + 0.25 * air) *
      Math.min(1, t * 19) *
      exp(-2.7 * t)
    );
  };
}
function rustle(soft) {
  let low = 0,
    high = 0;
  return () => {
    low += soft * (rand() - low);
    high += 0.025 * (low - high);
    return low - high;
  };
}
// 16 bars in D with syncopated dhol strokes, plucked strings and flute responses.
track("chase", 32, (add) => {
  const motifs = [
    [62, 69, 74, 76, 74, 69, 65, 67],
    [69, 72, 74, 77, 76, 74, 72, 69],
    [65, 67, 69, 72, 69, 67, 65, 62],
    [60, 64, 67, 69, 72, 67, 64, 60],
  ];
  const fills = [
    [81, 79, 77, 76],
    [79, 76, 74, 72],
    [77, 76, 74, 69],
    [72, 74, 76, 74],
  ];
  for (let bar = 0; bar < 16; bar++) {
    const at = bar * 2,
      root = [38, 36, 34, 36][bar % 4],
      part = Math.floor(bar / 4);
    for (const p of [0, 0.75, 1, 1.625])
      add(at + p, 0.33, drum(73, 0.24), p === 0 ? 0.68 : 0.42, -0.09);
    for (const p of [
      0.375,
      0.5,
      1.25,
      1.5,
      ...(bar % 4 === 3 ? [1.75, 1.875] : []),
    ])
      add(
        at + p,
        0.21,
        drum(p % 1 === 0.5 ? 210 : 279, 0.61),
        p % 1 === 0.5 ? 0.31 : 0.17,
        0.2,
      );
    for (let j = 0; j < 16; j++) {
      const air = rustle(0.45);
      if (j % 2 || part === 2)
        add(
          at + j * 0.125,
          0.085,
          (t) => air() * exp(-38 * t),
          0.083 + 0.027 * rand(),
          0.49,
        );
    }
    for (const p of [0, 0.75, 1.25, 1.75]) {
      const f = note(root + (p === 1.75 ? 7 : 0));
      add(
        at + p,
        0.45,
        (t) =>
          Math.min(t * 66, 1) *
          exp(-6 * t) *
          (sin(tau * f * t) + 0.19 * sin(2 * tau * f * t)),
        0.38,
      );
    }
    const phrase = motifs[bar % 4];
    for (const [j, x] of [0, 0.25, 0.44, 0.75, 1, 1.375, 1.5, 1.75].entries()) {
      if (part === 2 && j % 2) continue;
      const f = note(phrase[(j + (part === 1 ? 2 : 0)) % 8]);
      add(at + x, 0.8, pluck(f), 0.22 + 0.036 * rand(), -0.35);
      add(at + x + 0.375, 0.75, pluck(f * 1.003), 0.052, 0.55);
    }
    if (part !== 0 || bar === 3)
      for (const [j, p] of [0, 0.625, 1, 1.5].entries()) {
        const f = note(fills[bar % 4][j] - (part === 2 ? 12 : 0));
        add(at + p, j % 2 ? 0.37 : 0.56, wind(f), 0.16, 0.18);
        add(at + p + 0.252, 0.48, wind(f), 0.033, -0.5);
      }
  }
});
track("coin", 0.38, (add) => {
  for (const [f, pan] of [
    [880, -0.12],
    [1318, 0.17],
  ])
    add(
      f === 880 ? 0 : 0.044,
      0.33,
      (t) =>
        (sin(t * tau * f) + 0.16 * sin(t * tau * f * 2.71) * exp(-25 * t)) *
        exp(-14 * t),
      0.37,
      pan,
    );
});
track("step", 0.14, (add) => {
  const sole = rustle(0.36);
  add(
    0,
    0.13,
    (t) => sole() * exp(-26 * t) + 0.55 * sin(580 * t) * exp(-49 * t),
    0.54,
  );
  add(0.037, 0.09, (t) => sole() * exp(-50 * t), 0.28);
});
for (const [name, len] of [
  ["jump", 0.34],
  ["slide", 0.56],
  ["crash", 0.68],
]) {
  track(name, len, (add) => {
    const air = rustle(name === "slide" ? 0.34 : 0.14);
    add(
      0,
      len,
      (t) => air() * sin((Math.PI * t) / len) ** 2,
      name === "jump" ? 0.73 : 1.03,
    );
    if (name === "jump")
      add(
        0.01,
        0.29,
        (t) =>
          sin(tau * (205 * t + 765 * t * t)) * sin((Math.PI * t) / 0.29) ** 2,
        0.108,
      );
    if (name === "crash") {
      add(0, 0.62, drum(55, 0.8), 0.94);
      for (let j = 0; j < 6; j++)
        add(
          0.045 * j,
          0.24,
          drum(120 + rand() * 67, 0.6),
          0.4 / (1 + j * 0.35),
          0.35 * rand(),
        );
    }
  });
}
track("horn", 0.45, (add) => {
  for (const p of [0, 0.19])
    add(
      p,
      0.144,
      (t) =>
        (sin(2420 * t) + 0.7 * sin(3020 * t) + 0.18 * sin(4830 * t)) *
        sin((Math.PI * t) / 0.144) ** 0.53,
      0.17,
      -0.33,
    );
});
for (const [name, seq] of Object.entries({
  win: [62, 66, 69, 74, 81],
  over: [69, 65, 62, 50],
  power: [67, 71, 74, 79],
})) {
  track(name, 1.45, (add) =>
    seq.forEach((m, i) =>
      add(
        i * (name === "over" ? 0.215 : 0.104),
        0.79,
        pluck(note(m)),
        0.48,
        (i - 2) * 0.11,
      ),
    ),
  );
}
track("market", 12, (add) => {
  const air = rustle(0.024);
  add(0, 12, () => air(), 0.49);
  for (let j = 0; j < 43; j++) {
    const f = 95 + 55 * rand(),
      pan = rand() * 0.8;
    add(
      (12 * j) / 43,
      1.6,
      (t) =>
        (sin(f * t * tau + 4 * sin(11 * t)) + 0.25 * sin(f * t * tau * 2)) *
        sin((Math.PI * t) / 1.6) ** 2,
      0.018,
      pan,
    );
  }
  for (const p of [1.3, 1.53, 7.8, 8.06, 8.24])
    add(
      p,
      0.16,
      (t) =>
        sin(tau * (1550 * t + 6600 * t * t)) * sin((Math.PI * t) / 0.16) ** 2,
      0.028,
      0.6,
    );
});
