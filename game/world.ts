import type { RunnerProfile } from "./roster";
import * as T from "three";
import { actor, pose } from "./actor";
import { block, horizon } from "./street";
import { prop } from "./geometry";
import { config, colors, physicsHit, Run } from "./engine";
import { get, go, preview } from "./state";
import { play, speak } from "./audio";
import type { RapierContext } from "@react-three/rapier";

const lines = [
  "ओ भाई रुक जा",
  "चाय के पैसे तो दे",
  "अरे भाई देख के",
  "क्या कर रहा है यार",
  "दिल्ली है संभल के",
  "भाग भाई भाग",
];
export function world(
  model: T.Object3D,
  hero: T.Object3D,
  face: T.Texture,
  rapier: RapierContext["rapier"],
  atlas: T.Texture,
  people: T.Texture,
  sky: T.Texture,
  paving: T.Texture,
  profile: RunnerProfile,
) {
  const outfits = profile.tints;
  const root = new T.Group();
  root.add(horizon(sky, profile));
  const player = actor(hero, face, outfits[0]),
    seller = actor(model, people, "#fff3dc", 0);
  const crowd = [
    "#ec6826",
    "#0f98ac",
    "#cb3475",
    "#ffeab4",
    "#325088",
    "#fac139",
    "#589157",
    "#e27262",
  ].map((c, i) => actor(model, people, c, i + 1));
  const drivers = [
    actor(model, people, "#e74b32", 5),
    actor(model, people, "#117595", 7),
  ];
  for (const a of [player, seller, ...crowd, ...drivers]) root.add(a.body);
  const ground = new T.Mesh(
    new T.PlaneGeometry(8, 16),
    new T.MeshStandardMaterial({
      map: paving,
      bumpMap: paving,
      bumpScale: 0.045,
      roughness: 0.77,
      color: profile.road,
    }),
  );
  // Soften the road under awnings and break up sunlight with a canopy shadow.
  ground.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
    vec2 p=vMapUv;
    float edge=smoothstep(0.23,0.5,abs(p.x-.5));
    float shade=smoothstep(.18,.23,p.x+.13*sin(p.y*6.28318));
    diffuseColor.rgb *= mix(vec3(.49,.57,.73),vec3(1.),shade)*(1.-edge*.49);
   `,
    );
  };
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  const blocks = Array.from({ length: 8 }, (_, i) =>
    block(i >> 1, i % 2, atlas, profile),
  );
  const roads = Array.from({ length: 8 }, () => {
    const road = ground.clone();
    root.add(road);
    const views = blocks.map((b) => b.clone());
    return { road, views, active: -1 };
  });
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
  });
  const geometries = Array.from({ length: 22 }, (_, i) => prop(i));
  const props = geometries.map((g, i) => {
    const mat =
      i === 14
        ? new T.MeshStandardMaterial({
            vertexColors: true,
            emissive: "#ffad00",
            emissiveIntensity: 0.22,
            roughness: 0.25,
            metalness: 0.25,
          })
        : material;
    const m = new T.InstancedMesh(g, mat, 64);
    m.count = 0;
    m.frustumCulled = false;
    m.castShadow = i < 14;
    root.add(m);
    return m;
  });
  const shade = document.createElement("canvas");
  shade.width = shade.height = 64;
  const ctx = shade.getContext("2d")!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(1, "#ffffff00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const shadow = new T.Mesh(
    new T.CircleGeometry(1, 24),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade),
      color: 0x180c22,
      depthWrite: false,
      transparent: true,
      opacity: 0.23,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(0.42, 0.59, 1);
  root.add(shadow);
  const dust = new T.InstancedMesh(
    new T.OctahedronGeometry(0.045),
    new T.MeshBasicMaterial({ color: "#ffce64" }),
    44,
  );
  dust.frustumCulled = false;
  root.add(dust);
  const dummy = new T.Object3D();
  function place(
    k: number,
    x: number,
    y: number,
    z: number,
    angle = 0,
    scale = 1,
  ) {
    const m = props[k];
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    m.setMatrixAt(m.count++, dummy.matrix);
  }
  const hit = physicsHit(rapier);
  let intro = 0,
    dead = 0,
    foot = 0,
    lastLine = 0,
    rotation = 0,
    old = -1,
    last: Run | undefined;
  const look = new T.Vector3(),
    target = new T.Vector3();
  function update(camera: T.PerspectiveCamera, dt: number) {
    const { mode, run: r, prefs: p } = get();
    if (mode === "pause") return;
    const dressing = mode === "runner",
      story = mode === "intro";
    const outfit = dressing ? get().draftOutfit : p.outfit;
    if (old !== outfit) {
      old = outfit;
      player.color(outfits[old]);
    }
    if (last !== r) {
      last = r;
      dead = intro = foot = lastLine = 0;
      r.hit = hit;
      camera.position.set(0, 3.55, 5);
    }
    if (story) {
      intro += dt;
      if (intro > 1.65 && !lastLine) {
        speak(lines[1]);
        lastLine = 1;
      }
      if (intro > 4.9) go("run");
    }
    if (mode === "run") {
      r.advance(dt);
      if (r.end) go("over");
      else if (r.time - lastLine > 16) {
        speak(
          lines[Math.floor(r.time / 16 + 1) % lines.length].replace(
            "दिल्ली",
            profile.voice,
          ),
        );
        lastLine = r.time;
      }
      if (r.meters - foot > 2.25 && !r.y && !r.slide && !r.effects[2]) {
        play("step");
        foot = r.meters;
      }
    }
    if (mode === "over") dead += dt;
    const t = r.time + intro + dead;
    const d = dressing ? 0 : r.meters;

    let rider = 0;
    drivers.forEach((a) => (a.body.visible = false));
    props.forEach((m) => (m.count = 0));
    for (let i = 0; i < roads.length; i++) {
      const index = Math.floor((d + 104 - i * 16) / 128) * 8 + i,
        z = d - index * 16;
      const which =
        (Math.max(0, Math.floor((index * 16) / config.zone)) % 4) * 2 + (i % 2);
      const slot = roads[i];
      if (which !== slot.active) {
        if (slot.active >= 0) root.remove(slot.views[slot.active]);
        root.add(slot.views[which]);
        slot.active = which;
      }
      slot.views[which].position.z = slot.road.position.z = z;
      const side = i % 2 ? -1 : 1;
      if (z > -54 && z < 10)
        place(
          i === 2 ? 0 : i % 3 === 0 ? 6 : i % 3 === 1 ? 5 : 2,
          side * 4.46,
          0.2,
          z - 5,
          side * -0.6,
        );
      const npc = crowd[i];
      npc.body.visible = z > -36 && z < 9;
      if (npc.body.visible) {
        const vendor = i % 3 === 1;
        npc.body.position.set(
          vendor ? side * 4.79 : -side * 4.34,
          0.15,
          vendor ? z - 6.24 : z + Math.sin(t + i),
        );
        if (i === 2 || i === 3)
          place(
            20,
            npc.body.position.x + 0.22,
            0.53,
            npc.body.position.z + 0.24,
          );
        if (i === 5)
          place(21, npc.body.position.x, 1.18, npc.body.position.z - 0.22);
        npc.body.rotation.y = (vendor ? -1 : 1) * side * 1.1;
        npc.update(Math.abs(z) < 3 ? "celebrate" : "idle", dt, 0.65);
      }
    }
    if (!dressing && !story)
      for (const i of r.items) {
        if (i.kind < 0 || i.z > 65) continue;
        if (
          i.kind < 4 &&
          i.moving &&
          i.z < 31 &&
          i.z > -4 &&
          rider < drivers.length
        ) {
          const a = drivers[rider++];
          const bike = i.kind >= 2;
          a.body.visible = true;
          a.body.scale.setScalar(bike ? 0.85 : 0.88);
          a.body.position.set(
            i.x,
            bike ? 0.13 : 0,
            -i.z + (bike ? -0.29 : 0.36),
          );
          a.update("ride", dt);
        }
        const pick = i.kind >= 14;
        place(
          i.kind,
          i.x,
          pick
            ? 0.89 +
                0.075 * Math.sin(t * 4 + i.z * 0.5) +
                (i.kind === 14
                  ? r.y *
                    Math.max(0, 1 - Math.abs(i.x - r.x)) *
                    Math.max(0, 1 - Math.abs(i.z) / 5)
                  : 0)
            : 0,
          -i.z,
          pick ? Math.sin(t * 3 + i.z * 0.18) * 0.76 : 0,
          i.kind === 17 ? 0.38 : i.kind === 14 ? 1.13 : 1,
        );
      }
    const x = dressing ? 0 : r.x,
      y = dressing ? 0 : r.y;
    player.body.visible = !r.effects[2] || dressing;
    if (!player.body.visible)
      place(0, x, y, 0, Math.PI, Math.min(1, 0.72 + r.effects[2]));
    player.body.position.set(x, y, story ? Math.min(0, intro - 1.8) : 0);
    rotation = T.MathUtils.damp(rotation, preview.angle, 11, dt);
    player.body.rotation.y = dressing
      ? rotation
      : story
        ? (Math.max(0, (intro - 2.5) * 2.4) * Math.PI) / 5
        : Math.PI + (r.lane * config.lane - x) * 0.155;
    player.update(
      dressing
        ? "idle"
        : story
          ? intro < 1.9
            ? "walk"
            : "look"
          : pose(r, dead),
      dt,
      dressing ? 0.35 : story ? 0.91 : Math.min(2.65, r.speed * 0.16),
    );
    shadow.position.set(x, 0.024, player.body.position.z);
    shadow.material.opacity = 0.62 / (1 + y);
    seller.body.visible = !dressing && (story || r.time < 2.5 || r.end);
    if (seller.body.visible) {
      seller.body.position.set(
        story ? -1.33 : x - 1.03,
        0,
        story ? -0.5 : r.end ? Math.max(-0.7, 3 - dead * 3) : 2.55 + r.time,
      );
      seller.body.rotation.y = story ? 0.53 : Math.PI;
      seller.update(
        story ? (intro > 1.5 ? "celebrate" : "idle") : r.end ? "idle" : "run",
        dt,
        1.5,
      );
    }
    if (story) {
      place(6, -2.69, 0, -1);
      place(15, -2.09, 1.01, -0.63, 0, 0.52);
    }
    props.forEach((m) => {
      if (m.count) m.instanceMatrix.needsUpdate = true;
    });
    dust.visible =
      !dressing && !story && !r.end && (r.flash > 0 || r.effects[0] > 0);
    dust.material.color.set(
      r.flash > 0 && r.last > 14 ? colors[r.last - 15] : "#ffcf66",
    );
    for (let i = 0; i < 44; i++) {
      const u = (i * 0.618 + t * 2 + Math.sin(i * 46) * 0.21 + 1) % 1,
        s = i % 2 ? -1 : 1;
      dummy.position.set(
        x + s * (0.1 + u * (r.flash ? 1 : 0.3) * Math.sin(i * 5.8)),
        y +
          Math.sin(u * 3.14) *
            (r.flash ? 1.8 : 0.23) *
            Math.abs(Math.sin(i * 8)),
        u * (0.8 + 0.65 * Math.sin(i * 0.65)),
      );
      dummy.scale.setScalar((1 - u) * (r.flash || r.effects[0] ? 1.1 : 0.45));
      if (r.effects[0] && i % 2 === 0) {
        dummy.position.set(
          x + (i % 4 ? 1 : -1) * 2.9,
          1 + (i % 5) * 0.6,
          8 * u - 4,
        );
        dummy.scale.set(0.16, 0.16, 12 * u);
      }
      dummy.updateMatrix();
      dust.setMatrixAt(i, dummy.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
    const narrow = camera.aspect < 0.84;
    const fov =
      (narrow ? 65 : 54) + (dressing ? 0 : Math.min(1, r.effects[0]) * 9);
    camera.fov = T.MathUtils.damp(camera.fov, fov, 7, dt);
    camera.updateProjectionMatrix();
    const back = narrow ? 5.85 : 4.32;
    target.set(x * 0.69, 2.78 + y * 0.29 - r.land * 0.45, back);
    look.set(x * 0.54, 1.07 + y * 0.21, -3.2);
    if (dressing) {
      target.set(0, 1.05, camera.aspect <= 1 ? (narrow ? 2.78 : 3.12) : 2.32);
      look.set(0, camera.aspect <= 1 ? 0.34 : 0.82, 0);
    }
    if (story) {
      target.set(0.55, 1.48, (narrow ? 4.4 : 3) + intro * 0.3);
      look.set(-0.6, 1, -0.5);
    }
    if (r.end && !dressing) {
      target.set(x + Math.min(dead * 1.2, 2), 1.7, 3.32);
      look.set(x, 0.65, 0);
    }
    if (!p.steady && r.end && dead < 0.32 && !dressing)
      target.y += Math.sin(dead * 112) * 0.16;
    camera.position.lerp(target, dressing || story ? 1 : 1 - Math.exp(-dt * 8));
    camera.lookAt(look);
  }
  function dispose() {
    const resources = new Set<T.BufferGeometry | T.Material | T.Texture>();
    for (const a of [player, seller, ...crowd, ...drivers]) {
      root.remove(a.body);
      a.dispose();
    }
    for (const g of [root, ...blocks])
      g.traverse((o) => {
        if (o instanceof T.Mesh) {
          resources.add(o.geometry);
          resources.add(o.material);
          if (o.material.map) resources.add(o.material.map);
          if (o instanceof T.InstancedMesh) o.dispose();
        }
      });
    resources.forEach((o) => o.dispose());
  }
  return { root, update, dispose };
}
