"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import {
  Trophy,
  Settings,
  Volume2,
  VolumeX,
  UserRound,
  Pause,
  Play,
  X,
  RotateCcw,
  Home,
  ChevronsRight,
  ChevronRight,
  ChevronLeft,
  MapPin,
  Shirt,
} from "lucide-react";
import {
  get,
  useGame,
  save,
  go,
  start,
  keys,
  preview,
  restore,
} from "@/game/state";
import { powers, zones, config, colors } from "@/game/engine";
import { unlock, play, mix } from "@/game/audio";
const Scene = dynamic(() => import("@/game/Scene"), { ssr: false });
function useControls() {
  useEffect(() => {
    restore();
    let queued: string | undefined;
    function arrow(k: string) {
      const { ready, mode } = get();
      if (!["menu", "intro", "run", "over", "pause"].includes(mode)) return;
      if (!ready) {
        queued = k;
        return;
      }
      queued = undefined;
      if (mode !== "run") go("run");
      get().run.input(keys[k]);
    }
    const unsubscribe = useGame.subscribe((s) => {
      if (s.ready && queued) arrow(queued);
    });
    function key(e: KeyboardEvent) {
      const { mode, run, ready } = get(),
        k = e.key.toLowerCase();
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      if (mode === "settings" && k !== "escape") return;
      if (k.startsWith("arrow") && keys[k] && mode !== "runner") {
        e.preventDefault();
        if (!e.repeat) {
          unlock();
          arrow(k);
        }
        return;
      }
      if (e.key === "Escape") {
        if (mode === "run") go("pause");
        else if (mode === "pause") go("run");
        else if (mode === "runner" || mode === "settings") go("menu");
        else if (mode === "intro") go("run");
      }
      if (mode === "run" && keys[k]) {
        e.preventDefault();
        if (!e.repeat) run.input(keys[k]);
      } else if (
        e.key === " " &&
        !e.repeat &&
        !(e.target instanceof HTMLButtonElement)
      ) {
        e.preventDefault();
        if (mode === "intro") go("run");
        if (mode === "menu" && ready) start();
        if (mode === "over") go("run");
      }
    }
    function hide() {
      if (document.hidden && get().mode === "run") go("pause");
    }
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", hide);
    return () => {
      unsubscribe();
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", hide);
      mix(0, 0, true, false);
    };
  }, []);
}
function Menu() {
  const { prefs: p, ready } = useGame();
  return (
    <section className="cover absolute inset-0">
      <div className="art" />
      <div className="shade" />
      <div className="embers">
        {Array.from({ length: 25 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37) % 100) + "%",
              animationDelay: -i * 0.67 + "s",
              animationDuration: 4 + (i % 6) + "s",
            }}
          />
        ))}
      </div>
      <header className="top flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="stat">
            <Trophy color="#ffcc39" size={23} />
            <span>
              BEST <b>{p.best.toLocaleString("en-IN")}</b>
            </span>
          </div>
          <div className="stat">
            <i className="coin" />
            <span>
              TOTAL <b>{p.total.toLocaleString("en-IN")}</b>
            </span>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            aria-label={p.mute ? "Unmute" : "Mute"}
            className="icon"
            onClick={() => {
              unlock();
              save({ mute: !p.mute });
              if (p.mute) play("coin");
            }}
          >
            {p.mute ? <VolumeX /> : <Volume2 />}
          </button>
          <button
            aria-label="Settings"
            className="icon"
            onClick={() => {
              unlock();
              go("settings");
            }}
          >
            <Settings />
          </button>
        </div>
      </header>
      <div className="keyGuide">
        <span>
          <kbd>←</kbd>
          <kbd>→</kbd> Move
        </span>
        <span>
          <kbd>↑</kbd> Jump
        </span>
        <span>
          <kbd>↓</kbd> Slide
        </span>
      </div>
      <div className="menu">
        <h1 aria-label="Dilli Ki Daud">
          <span className="dilli">DILLI</span>
          <em>KI</em>
          <span className="daud">DAUD</span>
          <i />
        </h1>
        <div className="choices">
          <button className="primary" disabled={!ready} onClick={start}>
            <Play fill="currentColor" strokeWidth={3} />
            {ready ? "PLAY" : "LOADING…"}
            <ChevronsRight className="arrows" />
          </button>
          <button
            className="secondary"
            disabled={!ready}
            onClick={() => {
              preview.angle = 0;
              go("runner");
            }}
          >
            <UserRound size={22} />
            CHARACTER
          </button>
        </div>
      </div>
    </section>
  );
}
function CoinCount() {
  const coins = useGame((s) => s.run.coins);
  return (
    <div className="stat runCoins" aria-label={coins + " coins this run"}>
      <i className="coin" />
      <span>
        RUN <strong key={coins}>{coins}</strong>
      </span>
      {coins > 0 && <em key={"plus" + coins}>+1</em>}
    </div>
  );
}
function Hud() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function refresh() {
      const e = bar.current;
      if (!e) return;
      const r = get().run;
      const action = r.slide ? "Sliding" : r.y ? "Jumping" : "Running";
      e.setAttribute(
        "aria-label",
        action + " in " + ["left", "middle", "right"][r.lane + 1] + " lane",
      );
      const data = [
        Math.floor(r.points).toLocaleString("en-IN"),
        Math.floor(r.meters) + " m",
        zones[Math.floor(r.meters / config.zone) % 4],
        r.multiplier + "×",
      ];
      e.querySelectorAll("b").forEach(
        (el, i) => (el.textContent = String(data[i])),
      );
      e.querySelectorAll("progress").forEach((el, i) => {
        el.value = r.effects[i];
        el.parentElement!.style.opacity = String(Math.min(1, r.effects[i] * 2));
        el.parentElement!.hidden = !r.effects[i];
      });
    }
    refresh();
    const id = setInterval(refresh, 50);
    return () => clearInterval(id);
  }, []);
  return (
    <div role="group" className="top hud" ref={bar}>
      <div className="flex gap-2 items-center">
        <div className="stat">
          <Trophy size={20} color="#ffcc39" />
          <b />
        </div>
        <CoinCount />
        <div className="stat">
          <b />
        </div>
        <button
          className="icon ml-auto"
          aria-label="Pause"
          onClick={() => go("pause")}
        >
          <Pause fill="currentColor" />
        </button>
      </div>
      <div className="location flex gap-2 items-center">
        <MapPin size={17} />
        <b /> · <b />
      </div>
      {powers.map((s, i) => (
        <div key={s} hidden className="effect">
          {s}
          <progress max={config.duration} style={{ accentColor: colors[i] }} />
        </div>
      ))}
    </div>
  );
}
function Intro() {
  const text = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const id = setTimeout(() => {
      if (text.current) text.current.textContent = "“Chai ke paise toh de!”";
    }, 1650);
    return () => clearTimeout(id);
  }, []);
  return (
    <>
      <button className="stat skip" onClick={() => go("run")}>
        SKIP <ChevronsRight />
      </button>
      <p ref={text} className="caption">
        “But I paid for the chai next door!”
      </p>
    </>
  );
}
function Dialog() {
  const { mode, prefs: p, run: r, record } = useGame();
  const settings = mode === "settings",
    pause = mode === "pause";
  return (
    <section
      className={
        "backdrop absolute inset-0 grid place-items-center " +
        (mode === "over" ? "finished" : "")
      }
    >
      <div className="panel">
        <h2>
          {settings
            ? "Settings"
            : pause
              ? "Paused"
              : record
                ? "New best!"
                : "Caught!"}
        </h2>
        {settings ? (
          <>
            <button
              aria-label="Close"
              className="absolute right-4 top-4"
              onClick={() => go("menu")}
            >
              <X />
            </button>
            {(["music", "fx"] as const).map((k) => (
              <label key={k}>
                {k === "music" ? "Music" : "Sound effects"}
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={p[k]}
                  onChange={(e) => save({ [k]: +e.target.value })}
                  onPointerUp={() => {
                    if (k === "fx") play("coin");
                  }}
                />
              </label>
            ))}
            <label>
              Mute all
              <input
                type="checkbox"
                checked={p.mute}
                onChange={() => save({ mute: !p.mute })}
              />
            </label>
            <label>
              Graphics
              <select
                value={p.quality}
                onChange={(e) => save({ quality: e.target.value })}
              >
                {["Auto", "Low", "High"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Reduce camera shake
              <input
                type="checkbox"
                checked={p.steady}
                onChange={() => save({ steady: !p.steady })}
              />
            </label>
            <p className="instructions">
              Swipe or use arrow keys / WASD to move, jump and slide. Space
              jumps. Esc pauses or resumes.
            </p>
            <button className="primary" onClick={() => go("menu")}>
              Done
            </button>
          </>
        ) : (
          <>
            <div className="results grid grid-cols-2">
              {["Score", "Best", "Distance", "Run coins"].map((s, i) => (
                <div key={s}>
                  {s}
                  <b>
                    {
                      [
                        Math.floor(r.points),
                        p.best,
                        Math.floor(r.meters) + " m",
                        r.coins,
                      ][i]
                    }
                  </b>
                </div>
              ))}
            </div>
            <p className="wallet">
              <i className="coin" /> Total coins{" "}
              <strong>{p.total.toLocaleString("en-IN")}</strong>
            </p>
            <button className="primary" onClick={() => go("run")}>
              {pause ? <Play /> : <RotateCcw />}
              {pause ? "Resume" : "Run again"}
            </button>
            <button className="secondary" onClick={() => go("menu")}>
              <Home />
              Main menu
            </button>
          </>
        )}
      </div>
    </section>
  );
}
function Runner() {
  const { prefs: p } = useGame();
  return (
    <div className="absolute inset-0 runner">
      <header className="top flex justify-between items-center">
        <div className="stat">
          <Shirt /> VEER · SPRINTER
        </div>
        <button className="icon" onClick={() => go("menu")} aria-label="Close">
          <X />
        </button>
      </header>
      <div className="turn">
        <button
          className="icon"
          aria-label="Rotate left"
          onClick={() => (preview.angle -= 0.85)}
        >
          <ChevronLeft />
        </button>
        <button
          className="icon"
          aria-label="Rotate right"
          onClick={() => (preview.angle += 0.85)}
        >
          <ChevronRight />
        </button>
      </div>
      <footer>
        <div className="flex gap-2 justify-center">
          {["Mango", "Mint", "Rose"].map((s, i) => (
            <button
              key={s}
              aria-pressed={p.outfit === i}
              className="stat"
              onClick={() => save({ outfit: i })}
            >
              {s}
            </button>
          ))}
        </div>
        <button className="primary" onClick={() => go("menu")}>
          Select
        </button>
      </footer>
    </div>
  );
}
export default function Page() {
  useControls();
  const mode = useGame((s) => s.mode);
  const origin = useRef([0, 0]),
    ui = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const a = gsap.fromTo(
      ui.current,
      { opacity: 0.2 },
      { opacity: 1, duration: 0.23 },
    );
    return () => {
      a.kill();
    };
  }, [mode]);
  return (
    <main
      className="fixed inset-0 overflow-hidden select-none"
      style={{
        touchAction: mode === "run" || mode === "runner" ? "none" : "pan-y",
      }}
      onPointerDown={(e) => {
        if (mode !== "run" && mode !== "runner") return;
        if ((e.target as Element).closest("button,input,select")) return;
        origin.current = [e.clientX, e.clientY];
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (
          mode === "runner" &&
          e.currentTarget.hasPointerCapture(e.pointerId)
        ) {
          preview.angle += (e.clientX - origin.current[0]) * 0.014;
          origin.current[0] = e.clientX;
        }
      }}
      onPointerUp={(e) => {
        if (mode !== "run" || !e.currentTarget.hasPointerCapture(e.pointerId))
          return;
        const dx = e.clientX - origin.current[0],
          dy = e.clientY - origin.current[1];
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 22)
          get().run.input(
            Math.abs(dx) > Math.abs(dy)
              ? dx > 0
                ? "right"
                : "left"
              : dy < 0
                ? "jump"
                : "slide",
          );
      }}
    >
      <Scene />
      <div ref={ui} className="absolute inset-0">
        {mode === "menu" ? (
          <Menu />
        ) : mode === "run" ? (
          <Hud />
        ) : mode === "intro" ? (
          <Intro />
        ) : mode === "runner" ? (
          <Runner />
        ) : (
          <Dialog />
        )}
      </div>
    </main>
  );
}
