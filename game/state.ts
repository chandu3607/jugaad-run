import { runners } from "./roster";
import { create } from "zustand";
import { Run, type Action } from "./engine";
import { play, unlock, mix } from "./audio";
export type Mode =
  "menu" | "intro" | "run" | "pause" | "over" | "runner" | "settings";
const defaults = {
  best: 0,
  total: 0,
  outfit: 0,
  runner: 0,
  music: 0.45,
  fx: 0.7,
  mute: false,
  steady: false,
  quality: "Auto",
};
export type Prefs = typeof defaults;
export const useGame = create(() => ({
  mode: "menu" as Mode,
  prefs: defaults,
  ready: false,
  mounted: "",
  draft: 0,
  draftOutfit: 0,
  run: new Run(play),
  record: false,
}));
export const get = useGame.getState;
export function restore() {
  try {
    const v = JSON.parse(localStorage.getItem("daud") || "{}"),
      p = { ...defaults };
    for (const k of ["best", "total"] as const)
      if (Number.isSafeInteger(v[k]) && v[k] >= 0) p[k] = v[k];
    for (const k of ["music", "fx"] as const)
      if (Number.isFinite(v[k]) && v[k] >= 0 && v[k] <= 1) p[k] = v[k];
    for (const k of ["mute", "steady"] as const)
      if (typeof v[k] === "boolean") p[k] = v[k];
    if (Number.isInteger(v.runner) && runners[v.runner]) p.runner = v.runner;
    if (v.runnerVersion === 3 && [0, 1, 2].includes(v.outfit))
      p.outfit = v.outfit;
    if (["Auto", "Low", "High"].includes(v.quality)) p.quality = v.quality;
    useGame.setState({ prefs: p });
  } catch {}
}
function persist(prefs: Prefs) {
  try {
    localStorage.setItem(
      "daud",
      JSON.stringify({ ...prefs, runnerVersion: 3 }),
    );
  } catch {}
}
export function save(change: Partial<Prefs>) {
  const prefs = { ...get().prefs, ...change };
  persist(prefs);
  useGame.setState({ prefs });
  sync();
}
// Freeze the opening balance so pickup notifications and end-of-run saves
// cannot credit the same coins twice.
function newRun(opening: number) {
  return new Run(play, undefined, (earned) => {
    const prefs = { ...get().prefs, total: opening + earned };
    persist(prefs);
    useGame.setState({ prefs });
  });
}
function sync() {
  const { mode, prefs: p } = get();
  mix(
    p.music,
    p.fx,
    p.mute,
    mode === "run" || mode === "intro" || mode === "settings",
  );
}
export function go(mode: Mode) {
  const { run, mode: prev, prefs: p } = get();
  if (mode === "over" || (mode === "menu" && prev === "pause")) {
    const score = Math.floor(run.points);
    save({ best: Math.max(p.best, score) });
    useGame.setState({ record: score > p.best });
  }
  if (
    mode === "intro" ||
    (mode === "run" && prev !== "intro" && prev !== "pause")
  )
    useGame.setState({ run: newRun(p.total) });
  if (mode === "menu" && prev === "runner" && get().draft !== p.runner)
    useGame.setState({ ready: get().mounted === runners[p.runner].id });
  useGame.setState(
    mode === "runner"
      ? { mode, draft: p.runner, draftOutfit: p.outfit }
      : { mode },
  );
  sync();
  if (mode === "over") play(get().record ? "win" : "over");
}
export function start() {
  unlock();
  go("intro");
}
export const keys: Record<string, Action> = {
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
  arrowup: "jump",
  w: "jump",
  " ": "jump",
  arrowdown: "slide",
  s: "slide",
};
export const preview = { angle: 0 };

export function chooseRunner(index: number) {
  const { prefs } = get();
  preview.angle = 0;
  useGame.setState({
    ready: get().mounted === runners[index].id,
    draft: index,
    draftOutfit: index === prefs.runner ? prefs.outfit : 0,
  });
}
export function confirmRunner() {
  const { draft, draftOutfit } = get();
  save({ runner: draft, outfit: draftOutfit });
  go("menu");
}
export function currentProfile(state: ReturnType<typeof get>) {
  return runners[state.mode === "runner" ? state.draft : state.prefs.runner];
}
