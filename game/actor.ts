import * as T from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { Run, config } from "./engine";
const states = [
  "idle",
  "walk",
  "run",
  "sprint",
  "jump",
  "land",
  "slide",
  "left",
  "right",
  "stumble",
  "fall",
  "recover",
  "celebrate",
  "look",
  "ride",
] as const;
type Pose = (typeof states)[number];
function clip(state: Pose) {
  const tracks: T.KeyframeTrack[] = [];
  const times = Array.from({ length: 25 }, (_, i) => i / 24);
  const ride = state === "ride",
    walk = state === "walk",
    sprint = state === "sprint",
    slide = state === "slide",
    jump = state === "jump";
  const moving = ["walk", "run", "sprint", "left", "right", "look"].includes(
    state,
  );
  const lean = state === "left" ? -1 : state === "right" ? 1 : 0;
  const bend =
    state === "land"
      ? 0.7
      : state === "stumble"
        ? 1
        : state === "recover"
          ? 0.32
          : 0;
  const celebrate = state === "celebrate",
    fall = state === "fall";
  const swing = walk ? 0.41 : sprint ? 1.04 : 0.85;
  function rotate(name: string, angles: (p: number) => number[]) {
    tracks.push(
      new T.QuaternionKeyframeTrack(
        name + ".quaternion",
        times,
        times.flatMap((t) => {
          const [x, y, z] = angles(t * Math.PI * 2);
          return new T.Quaternion()
            .setFromEuler(new T.Euler(x, y, z))
            .toArray();
        }),
      ),
    );
  }
  rotate("chest", (p) => [
    slide
      ? -1.12
      : fall
        ? 1.38
        : bend * 0.7 + (moving && !walk ? 0.27 : 0.025 * Math.sin(p)),
    state === "look" ? 1 : moving ? 0.19 * Math.cos(p) : 0,
    lean * 0.22,
  ]);
  rotate("head", (p) => [
    moving ? -0.19 : slide ? 0.59 : 0,
    state === "look" ? 1.1 : Math.sin(p) * 0.08,
    0,
  ]);
  for (const s of [-1, 1]) {
    const id = s + 1;
    rotate("leg" + id, (p) => [
      ride
        ? -1.42
        : slide
          ? -1.54 + s * 0.16
          : jump
            ? -1 + s * 0.66
            : fall
              ? -0.24
              : moving
                ? -0.26 + s * swing * Math.cos(p)
                : -0.04 - bend,
      0,
      -s * (moving ? 0.024 : 0.064),
    ]);
    rotate("knee" + id, (p) => [
      ride
        ? 1.48
        : slide
          ? 0.15
          : jump
            ? 1.13
            : moving
              ? (walk ? 0.49 : 1.7) * Math.max(0, s * Math.sin(p)) + 0.1
              : bend * 1.6 + 0.07,
      0,
      0,
    ]);
    rotate("foot" + id, (p) => [
      moving ? 0.36 * Math.max(0, s * Math.sin(p)) : 0,
      0,
      0,
    ]);
    rotate("arm" + id, (p) => [
      ride
        ? -1.04
        : moving
          ? 0.25 - s * swing * Math.cos(p)
          : slide
            ? -0.4
            : jump
              ? s * 0.86
              : fall
                ? -1.56
                : 0.04 + Math.sin(p) * 0.048,
      0,
      s *
        (celebrate
          ? 2.35 + 0.27 * Math.cos(p)
          : jump
            ? 0.78
            : moving
              ? 0.16
              : 0.083),
    ]);
    rotate("elbow" + id, () => [
      moving ? (walk ? -0.48 : -1.37) : jump ? -1 : -0.36,
      0,
      0,
    ]);
  }
  tracks.push(
    new T.VectorKeyframeTrack(
      "hips.position",
      times,
      times.flatMap((t) => [
        0,
        slide
          ? 0.205
          : fall
            ? 0.48
            : 0.91 -
              bend * 0.28 +
              (moving
                ? (walk ? 0.023 : 0.071) * Math.cos(t * Math.PI * 2) ** 2 -
                  0.042
                : celebrate
                  ? 0.12 * Math.abs(Math.sin(t * 6.28))
                  : 0),
        0,
      ]),
    ),
  );
  return new T.AnimationClip(state, 1, tracks);
}
const clips = states.map(clip);
export function actor(
  source: T.Object3D,
  face: T.Texture,
  tint: string,
  tile = -1,
) {
  const body = clone(source);
  const mixer = new T.AnimationMixer(body);
  const mesh = body.getObjectByProperty("isSkinnedMesh", true) as T.SkinnedMesh;
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: tile < 0 ? 0.66 : 0.78,
    side: T.DoubleSide,
    map: face,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      "if(vMapUv.x > 0.01) diffuseColor *= texture2D(map, vMapUv);",
    );
  };
  mesh.material = mat;
  mesh.castShadow = true;
  mesh.geometry = mesh.geometry.clone();
  const col = mesh.geometry.getAttribute("color"),
    skin = mesh.geometry.getAttribute("skinIndex");
  const uvMap = mesh.geometry.attributes.uv;
  const base = new T.Color();
  function color(c: string) {
    base.set(c);
    for (let i = 0; i < col.count; i++) {
      if (tile < 0) {
        if (uvMap.getX(i) > 0.5) col.setXYZ(i, base.r, base.g, base.b);
        continue;
      }
      const j = skin.getX(i);
      if (
        [1, 3, 4, 8, 9].includes(j) &&
        mesh.geometry.attributes.position.getY(i) > 0.81 &&
        mesh.geometry.attributes.position.getY(i) < 1.46 &&
        mesh.geometry.attributes.position.getZ(i) < 0.14
      )
        col.setXYZ(i, base.r, base.g, base.b);
    }
    col.needsUpdate = true;
  }
  color(tint);
  if (tile < 0) body.scale.set(0.91, 0.87, 0.91);
  if (tile >= 0) {
    const uv = mesh.geometry.attributes.uv;
    const pos = mesh.geometry.attributes.position;
    const accent = new T.Color(
      tile === 0 ? "#ec4a16" : tile % 2 ? "#dda938" : "#7c2838",
    );
    for (let j = 0; j < uv.count; j++) {
      const y = pos.getY(j);
      if (uv.getX(j) > 0.01)
        uv.setXY(
          j,
          ((tile % 3) + 0.5 + pos.getX(j) * 4.65) / 3,
          (2 -
            Math.floor(tile / 3) +
            T.MathUtils.clamp((y - 1.55) * 4.81, 0.025, 0.97)) /
            3,
        );
      if (tile === 0 && y > 1.42 && y < 1.52 && skin.getX(j) === 1)
        col.setXYZ(j, accent.r, accent.g, accent.b);
      if (tile === 0 && y > 0.92 && y < 1.37 && skin.getX(j) === 1)
        pos.setXYZ(j, pos.getX(j) * 1.21, y, pos.getZ(j) * 1.24);
      if (
        tile === 0 &&
        y > 0.82 &&
        y < 1.4 &&
        [3, 4, 8, 9].includes(skin.getX(j))
      )
        col.setXYZ(j, 0.36, 0.13, 0.06);
      if (
        tile === 0 &&
        y < 0.91 &&
        skin.getX(j) !== 3 &&
        skin.getX(j) !== 4 &&
        skin.getX(j) !== 8 &&
        skin.getX(j) !== 9
      )
        col.setXYZ(j, 0.64, 0.52, 0.38);
      if (tile === 0 && y > 1.78) pos.setY(j, 1.78 + (y - 1.78) * 0.35);
    }
    body.scale.set(
      tile === 0 ? 1.13 : 1,
      tile === 0 ? 0.94 : 0.87 + 0.04 * (tile % 4),
      1,
    );
  }
  const actions = clips.map((c) => mixer.clipAction(c));
  let prev: T.AnimationAction | undefined;
  function update(state: Pose, dt: number, speed = 1) {
    const next = actions[states.indexOf(state)];
    if (prev !== next) {
      const fade =
        state === "slide" || state === "jump" || state === "land"
          ? 0.065
          : 0.13;
      next.reset().play();
      if (prev) {
        next.time = prev.time;
        prev.crossFadeTo(next, fade, false);
      }
      prev = next;
    }
    next.timeScale = speed;
    mixer.update(dt);
  }
  function dispose() {
    mixer.stopAllAction();
    mixer.uncacheRoot(body);
    mesh.geometry.dispose();
    mat.dispose();
    mesh.skeleton.dispose();
  }
  return { body, update, color, dispose };
}
export function pose(r: Run, dead: number): Pose {
  if (r.end) return dead < 0.32 ? "stumble" : dead < 1.18 ? "fall" : "recover";
  if (r.slide) return "slide";
  if (r.y) return "jump";
  if (r.land) return "land";
  if (Math.abs(r.lane * config.lane - r.x) > 0.1)
    return r.lane * config.lane > r.x ? "right" : "left";
  if (r.time > 3 && r.time % 24 < 0.66) return "look";
  return r.speed > 14 ? "sprint" : "run";
}
