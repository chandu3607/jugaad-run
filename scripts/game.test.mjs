import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import RAPIER from "@dimforge/rapier3d-compat";
const source = await readFile(
  new URL("../game/engine.ts", import.meta.url),
  "utf8",
);
const code = ts.transpile(source, {
  target: ts.ScriptTarget.ES2020,
  module: ts.ModuleKind.ESNext,
});
const { Run, config, sizes, overlap, physicsHit } = await import(
  "data:text/javascript;base64," + Buffer.from(code).toString("base64")
);
await RAPIER.init();
const hit = physicsHit(RAPIER);
function empty() {
  const r = new Run(undefined, hit);
  r.items.forEach((i) => (i.kind = -1));
  r.next = Infinity;
  return r;
}
function step(r, n = 1) {
  for (let i = 0; i < n; i++) r.advance(1 / 60);
}
test("all hazards use their own bounds and permit adjacent lanes", () => {
  for (let i = 0; i < sizes.length; i++) {
    const r = empty();
    r.spawn(i, 1, 0);
    const ob = r.items[0];
    for (const x of [0, config.lane])
      for (const y of [0, 0.5, 1.2, 1.66, 2.5]) {
        r.x = x;
        r.y = y;
        assert.equal(hit(ob, r), overlap(ob, r), "kind " + i);
      }
    r.x = r.y = 0;
    step(r);
    assert.ok(r.end);
  }
});
test("jump clears a barrier, slide clears a banner, moving traffic approaches", () => {
  const r = empty();
  r.spawn(7, 1, 3);
  r.input("jump");
  step(r, 55);
  assert.equal(r.y, 0);
  r.spawn(13, 1, 3);
  r.input("slide");
  step(r, 55);
  assert.equal(r.slide, 0);
  assert.ok(!r.end);
  r.spawn(1, 0, 10, true);
  r.spawn(1, 2, 10);
  step(r, 10);
  const cars = r.items.filter((i) => i.kind === 1);
  assert.ok(cars[0].z < cars[1].z);
});
test("five power-ups activate, affect play, expire and release pooled slots", () => {
  for (let n = 0; n < 5; n++) {
    const r = empty();
    r.spawn(15 + n, 1, 0.1);
    step(r, 2);
    assert.ok(r.effects[n] > 7);
    if (n === 0) assert.ok(r.speed > 12);
    if (n === 1) {
      r.spawn(14, 2, 5);
      step(r, 45);
      assert.equal(r.coins, 1);
    }
    if (n === 2) {
      r.spawn(0, 1, 1);
      step(r, 20);
      assert.ok(!r.end);
    }
    if (n === 3) assert.equal(r.multiplier, 2);
    if (n === 4) {
      r.input("jump");
      step(r, 29);
      assert.ok(r.y > 2.5);
    }
    step(r, 500);
    assert.equal(r.effects[n], 0);
    assert.ok(r.items.every((i) => i.kind < 0));
  }
});
test("fixed step progression is consistent at 30, 60 and 120 frames per second", () => {
  const runs = [30, 60, 120].map((fps) => {
    const r = empty();
    for (let i = 0; i < fps * 80; i++) r.advance(1 / fps);
    return r;
  });
  for (const r of runs) {
    assert.equal(r.meters, runs[0].meters);
    assert.equal(r.speed, config.top);
  }
});
test("follow a reachable route through every zone and into the next loop", () => {
  for (let trial = 0; trial < 20; trial++) {
    const r = new Run(undefined, hit);
    // Record safe lanes at generation time. Magnets can move the visible coins.
    const rows = [];
    const spawn = r.spawn.bind(r);
    r.spawn = (kind, l, z, moving) => {
      if (kind >= 14) rows.push({ lane: l - 1, at: r.meters + z });
      spawn(kind, l, z, moving);
    };
    for (const item of r.items)
      if (item.kind >= 14)
        rows.push({ lane: Math.round(item.x / config.lane), at: item.z });
    rows.sort((a, b) => a.at - b.at);
    const pool = r.items.slice();
    while (!r.end && r.meters < 2200) {
      while (rows[0].at < r.meters) rows.shift();
      const target = rows[0].lane;
      if (target !== r.lane) r.input(target < r.lane ? "left" : "right");
      r.advance(1 / 30);
    }
    assert.ok(!r.end);
    assert.ok(r.coins > 450);
    assert.equal(r.multiplier >= 5, true);
    assert.ok(r.items.every((v, i) => v === pool[i]));
  }
});
test("one credit per same-lane coin through jumps, slides and a changing multiplier", () => {
  for (const fps of [15, 30, 60, 120]) {
    const credits = [];
    const r = empty();
    r.onCoins = (n) => credits.push(n);
    r.effects[4] = 8;
    r.effects[3] = 8;
    for (let j = 1; j <= 14; j++) {
      r.spawn(14, 1, j * 2);
      r.spawn(14, 0, j * 2);
    }
    r.input("jump");
    for (let j = 0; j < fps * 4; j++) {
      if (j === fps) r.input("slide");
      r.advance(1 / fps);
    }
    assert.equal(r.coins, 14);
    assert.deepEqual(
      credits,
      Array.from({ length: 14 }, (_, i) => i + 1),
    );
  }
});
test("magnet grabs multiple coins in one tick without duplicate credit", () => {
  const r = empty();
  r.effects[1] = 2;
  for (let i = 0; i < 3; i++) r.spawn(14, i, 0.1);
  step(r, 60);
  assert.equal(r.coins, 3);
});
