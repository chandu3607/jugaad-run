import { Howl, Howler } from "howler";

const sounds = new Map<string, Howl>();
const gains: Record<string, number> = {
  chase: 0.63,
  market: 0.53,
  coin: 0.65,
  step: 0.26,
  jump: 0.65,
  slide: 0.39,
  crash: 0.66,
  horn: 0.48,
  power: 0.61,
  win: 0.76,
  over: 0.71,
};
let level = 0.6,
  lastCoin = -Infinity,
  phrase = 0,
  step = 0;
const scale = [0, 2, 5, 7, 9, 12, 9, 7];
export function unlock() {
  if (sounds.size) return;
  for (const name of Object.keys(gains)) {
    sounds.set(
      name,
      new Howl({
        src: ["/audio/" + name + ".wav"],
        loop: name === "chase" || name === "market",
        volume: 0,
      }),
    );
  }
}

export function speak(s: string) {
  if (!level || !window.speechSynthesis || speechSynthesis.speaking) return;
  const u = new SpeechSynthesisUtterance(s);
  u.lang = "hi-IN";
  u.volume = level * 0.67;
  u.rate = 1.04;
  speechSynthesis.speak(u);
}

export function play(key: string) {
  const power = key.startsWith("power");
  const sound = sounds.get(power ? "power" : key);
  if (!sound || !level) return;
  let pitch = 1;
  if (key === "coin") {
    const now = performance.now();
    phrase = now - lastCoin < 420 ? (phrase + 1) % scale.length : 0;
    lastCoin = now;
    pitch = 2 ** (scale[phrase] / 12);
  } else if (key === "step") pitch = ++step % 2 ? 1.04 : 0.94;
  else if (power) pitch = 2 ** ((Number(key.slice(-1)) - 2) / 12);
  const id = sound.play();
  sound.rate(pitch, id);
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
    s.volume((k === "chase" ? music : fx) * gains[k]);
    if (k === "chase" || k === "market") {
      if (running && !s.playing()) s.play();
      else if (!running) s.pause();
    } else if (!running) s.stop();
  });
}
