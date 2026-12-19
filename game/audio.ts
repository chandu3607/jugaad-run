import { Howl, Howler } from "howler";
const sounds = new Map<string, Howl>();
let level = 0.6;
// Original 8-bar plucked loop and percussion, synthesized once as PCM.
function wave(duration: number, sample: (t: number) => number) {
  const n = Math.round(duration * 16000),
    buf = new ArrayBuffer(n * 2 + 44),
    v = new DataView(buf);
  for (const [i, s] of [
    [0, "RIFF"],
    [8, "WAVEfmt "],
    [36, "data"],
  ] as const)
    for (let j = 0; j < s.length; j++) v.setUint8(i + j, s.charCodeAt(j));
  for (const [i, x] of [
    [4, n * 2 + 36],
    [16, 16],
    [24, 16000],
    [28, 32000],
    [40, n * 2],
  ])
    v.setUint32(i, x, true);
  for (const [i, x] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    v.setUint16(i, x, true);
  for (let i = 0; i < n; i++)
    v.setInt16(44 + i * 2, Math.tanh(sample(i / 16000)) * 24000, true);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}
const tone = (f: number, t: number) => Math.sin(6.283185 * f * t);
const noise = () => Math.random() * 2 - 1;
export function unlock() {
  if (sounds.size) return;
  const add = (
    k: string,
    d: number,
    fn: (t: number) => number,
    loop = false,
  ) => {
    const src = wave(d, fn);
    sounds.set(
      k,
      new Howl({
        src: [src],
        format: ["wav"],
        loop,
        volume: 0,
        onload: () => URL.revokeObjectURL(src),
      }),
    );
  };
  const notes = [
    0, 7, 12, 14, 15, 14, 12, 7, 10, 7, 5, 3, 5, 7, 3, 2, 0, 3, 7, 12, 19, 17,
    15, 14, 12, 10, 7, 3, 2, 3, 2, -2,
  ];
  add(
    "music",
    16,
    (t) => {
      const b = Math.floor(t * 8),
        a = t % 0.125,
        p = t % 0.25,
        f =
          220 *
          2 ** ((notes[(b + (b >= 64 ? 8 : 0)) % 32] + (b >= 64 ? 5 : 0)) / 12);
      return (
        (0.45 * tone(f, a) + 0.19 * tone(2.006 * f, a) + 0.1 * tone(3 * f, a)) *
          Math.exp(-23 * a) +
        (0.83 * tone((b % 8 < 4 ? 91 : 164) + 80 * Math.exp(-40 * p), p) +
          noise() * 0.26) *
          Math.exp(-16 * p) +
        noise() * 0.13 * Math.exp(-65 * a)
      );
    },
    true,
  );
  add(
    "market",
    6,
    (t) =>
      noise() * 0.07 +
      tone(177 + Math.sin(t * 4) * 7, t) * 0.018 +
      noise() * 0.08 * Math.max(0, Math.cos(t * 2)),
    true,
  );
  const pitches: Record<string, number[]> = {
    coin: [987, 1480],
    jump: [290, 430, 610],
    horn: [389, 389, 349],
    win: [523, 659, 784, 1047],
    over: [330, 247, 196, 131],
  };
  for (let j = 0; j < 5; j++)
    pitches["power" + j] = [392, 523, 659 + j * 90, 784 + j * 110];
  for (const [k, list] of Object.entries(pitches)) {
    const beat = k === "coin" ? 0.065 : k === "jump" ? 0.055 : 0.125;
    add(k, beat * list.length, (t) => {
      const f = list[Math.floor(t / beat)];
      return (
        (tone(f, t) + 0.34 * tone(f * (k === "horn" ? 1.21 : 2), t)) *
        0.52 *
        Math.exp(-(t % beat) * 9)
      );
    });
  }
  for (const [k, d] of [
    ["step", 0.085],
    ["slide", 0.45],
    ["crash", 0.55],
  ] as const)
    add(
      k,
      d,
      (t) =>
        (noise() * 0.52 + tone(88, t) * (k === "slide" ? 0 : 0.55)) *
        Math.exp((-4 * t) / d),
    );
}
export function speak(s: string) {
  if (!level || !window.speechSynthesis || speechSynthesis.speaking) return;
  const u = new SpeechSynthesisUtterance(s);
  u.lang = "hi-IN";
  u.volume = level;
  u.rate = 1.14;
  speechSynthesis.speak(u);
}
export function play(k: string) {
  sounds.get(k)?.play();
}
export function mix(
  music: number,
  fx: number,
  mute: boolean,
  running: boolean,
) {
  level = mute ? 0 : fx;
  Howler.mute(mute);
  if (!level || !running) window.speechSynthesis?.cancel();
  sounds.forEach((s, k) => {
    s.volume(k === "music" ? music * 0.55 : k === "step" ? fx * 0.28 : fx);
    if (k === "music" || k === "market") {
      if (running && !s.playing()) s.play();
      else if (!running) s.pause();
    }
  });
}
