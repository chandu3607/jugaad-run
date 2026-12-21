import type { RunnerProfile } from "./roster";
import * as T from "three";
import { Batch, cream, dark, gold, green, red } from "./geometry";
const paints = [
  "#a72f26",
  "#087068",
  "#2b4260",
  "#813323",
  "#b1254a",
  "#196071",
  "#214677",
  "#a41c29",
];
function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return { ctx, map };
}
function sign(i: number, profile: RunnerProfile) {
  const { ctx, map } = canvas(512, 96);
  ctx.fillStyle = paints[i];
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = ctx.fillStyle = cream;
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, 500, 84);
  ctx.font = "900 46px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(profile.signs[i], 256, 51, 460);
  return new T.MeshBasicMaterial({ map });
}
const palette = [red, gold, "#00a593", "#faead0", "#eb5270", "#187eb0"];
export function block(
  zone: number,
  variant: number,
  atlas: T.Texture,
  profile: RunnerProfile,
) {
  const delhi = profile.id === "devansh";
  const root = new T.Group(),
    b = new Batch();
  for (const s of [-1, 1]) {
    const offset = (zone === 1 ? 1 : 0) + (profile.id === "hitesh" ? 0.65 : 0);
    const x = s * (5.9 + offset);
    for (let n = 0; n < 16; n++) {
      b.box(
        ["#947962", "#997f67", "#aa937e"][(n + variant) % 3],
        s * 5,
        0.03,
        n - 7.5,
        2.6 + offset * 2,
        0.24,
        0.985,
      );
    }
    // Planters, trellises and flower stalls along the shopfronts.
    for (const z of [-7, 1]) {
      const wall = x - s * 0.63;
      b.box("#472f28", wall, 0.54, z, 1, 0.75, 1.8);
      for (let n = 0; n < 5; n++)
        b.box("#a25f32", wall - s * 0.51, 0.31 + n * 0.14, z, 0.05, 0.1, 1.82);
      for (let n = 0; n < 18; n++) {
        const flower = new T.IcosahedronGeometry(0.14, 0);
        b.add(
          flower,
          ["#ffb321", "#f26213", "#e43836"][(n + variant) % 3],
          wall + s * (Math.floor(n / 6) - 1) * 0.28,
          0.97 + Math.sin(n) * 0.05,
          z + ((n % 6) - 2.5) * 0.28,
        );
      }
      b.box("#5a3023", wall + s * 0.18, 5.04, z, 0.95, 0.17, 3.55);
      b.box("#ad5637", wall, 5.19, z, 0.62, 0.23, 3.36);
      for (let n = 0; n < 22; n++) {
        b.add(
          new T.IcosahedronGeometry(0.075, 0),
          ["#ff9f19", "#ffcf34", "#fff8d2"][n % 3],
          wall - s * 0.31,
          5.36 + 0.066 * Math.cos(n),
          z + n * 0.146 - 1.59,
        );
      }
      for (let n = 0; n < 16; n++) {
        const leaf = new T.IcosahedronGeometry(1, 0).scale(0.26, 0.31, 0.38);
        b.add(
          leaf,
          ["#446834", "#467f45", "#225943", "#91a632"][n % 4],
          wall + s * 0.16 * Math.sin(n),
          5.49 + 0.13 * Math.sin(n * 0.73),
          z + Math.cos(n) * 1.34,
        );
      }
    }
    for (let n = 0; n < 3; n++)
      b.box(dark, s * (4.4 + n * 0.14), 5.75 + 0.23 * n, 0, 0.026, 0.026, 16);
    for (let i = 0; i < 16; i++)
      b.box(i % 2 ? dark : gold, s * 3.77, 0.1, i - 7.5, 0.19, 0.24, 0.99);
    for (let j = 0; j < 2; j++) {
      const z = j * 8 - 4,
        i = (variant + j + (s + 1) / 2) % 2;
      const paint = [
        "#df9771",
        "#fce2ac",
        "#eadfc9",
        "#fff2d4",
        "#eda068",
        "#74acaa",
        "#7493a6",
        "#b8c4be",
      ][zone * 2 + i];
      const h = zone === 3 ? 15 : 8 + i * 2.6;
      b.box(paint, x + s * 1.55, h / 2, z, 3.1, h, 7.98);
      b.box(cream, x, h, z, 0.54, 0.32, 8);
      const tile = !delhi
        ? i
        : zone === 0
          ? i
          : zone === 1
            ? 2
            : zone === 2
              ? 3
              : i;
      const plane = new T.PlaneGeometry(8, zone === 3 ? 8 : h);
      const uv = plane.attributes.uv;
      for (let v = 0; v < uv.count; v++)
        uv.setXY(
          v,
          (uv.getX(v) * 0.992 + 0.004 + (tile % 2)) * 0.5,
          delhi
            ? (uv.getY(v) * 0.992 + 0.004 + 1 - (tile >> 1)) * 0.5
            : uv.getY(v) * 0.992 + 0.004,
        );
      const facade = new T.Mesh(
        plane,
        new T.MeshBasicMaterial({
          map: atlas,
          color: s === 1 ? "#ffead2" : "#ebd6bf",
        }),
      );
      facade.rotation.y = (-s * Math.PI) / 2;
      facade.position.set(x - s * 0.06, zone === 3 ? 4 : h / 2, z);
      root.add(facade);
      for (let floor = 4.55; floor < h - 0.3; floor += 2.65) {
        b.box(cream, x, floor - 1.17, z, 0.45, 0.18, 8);
        if (zone === 3 && floor > 8)
          for (let n = -1; n <= 1; n++) {
            const p = z + n * 2.52;
            b.box(cream, x, floor, p, 0.18, 1.96, 1.62);
            b.box("#28414c", x - s * 0.12, floor, p, 0.14, 1.7, 1.4);
            b.box(paint, x - s * 0.22, floor, p, 0.07, 1.7, 0.085);
            b.box(paint, x - s * 0.22, floor + 0.39, p, 0.07, 0.09, 1.4);
          }
        if ((zone === 0 || zone === 2) && i === 1) {
          b.box(paint, x - s * 0.4, floor - 0.94, z, 1.1, 0.19, 7.7);
          for (let a = 0; a < 18; a++)
            b.box(
              dark,
              x - s * 0.89,
              floor - 0.55,
              z + a * 0.42 - 3.55,
              0.04,
              0.76,
              0.045,
            );
          b.box(dark, x - s * 0.89, floor - 0.21, z, 0.07, 0.08, 7.65);
        }
      }
      const board = new T.Mesh(
        new T.PlaneGeometry(5.79, 0.9),
        sign(zone * 2 + i, profile),
      );
      board.rotation.y = (-s * Math.PI) / 2;
      board.position.set(x - s * 0.25, 3.04, z);
      root.add(board);
      if (zone === 1) {
        for (const v of [-3, 3]) {
          b.tube(cream, x - s * 1.4, 2.45, z + v, 0.33, 4.9, 0.27);
          b.box(cream, x - s * 1.4, 0.33, z + v, 0.85, 0.56, 0.85);
        }
        b.box(cream, x - s * 1.2, 5, z, 2.6, 0.49, 8);
      } else {
        for (let a = 0; a < 14; a++)
          b.box(
            a % 2 ? palette[(i + zone * 2) % 6] : cream,
            x - s * 0.81,
            2.4,
            z + a * 0.54 - 3.5,
            1.87,
            0.14,
            0.54,
            s * 0.18,
          );
      }
      if (zone === 2)
        for (let a = 0; a < 7; a++) {
          const c = palette[a % 6],
            p = z + a * 0.88 - 2.6;
          b.box(c, x - s * 1.39, 1.8, p, 0.13, 0.8, 0.51);
          b.box(c, x - s * 1.39, 2, p, 0.13, 0.26, 0.82);
        }
    }
    b.tube(dark, s * 4.02, 2.4, 2, 0.065, 4.8);
    b.box(dark, s * 3.52, 4.8, 2, 1.14, 0.09, 0.1);
    b.box("#fff8d6", s * 3, 4.71, 2, 0.48, 0.13, 0.29);
    if (zone === 1 || zone === 3) {
      b.box(dark, s * 4.02, 3, 2, 0.39, 1, 0.35);
      for (let l = 0; l < 3; l++)
        b.ball([green, gold, red][l], s * 4.02, 2.7 + l * 0.3, 2.19, 0.115);
    }
  }
  if (zone === 3) {
    b.box("#868385", 0, 6, 0, 11, 0.84, 16);
    for (const s of [-1, 1]) b.box("#989498", s * 4.75, 3, -5, 0.93, 6, 1.36);
  } else if (zone !== 1) {
    const lights = new Batch();
    for (let j = 0; j < 24; j++) {
      const x = j * 0.46 - 5.28,
        y = (variant ? 5.6 : 4.8) + x * x * 0.041;
      b.box(dark, x, y, -1, 0.49, 0.025, 0.03, x * 0.08);
      lights.ball("#ffe897", x, y - 0.065, -1, 0.058);
      if (
        (variant || profile.id === "jai") &&
        j % 2 === 0 &&
        profile.id !== "hitesh"
      )
        b.add(
          new T.ConeGeometry(0.26, 0.55, 3),
          palette[(j + variant) % 6],
          x,
          y - 0.24,
          -1,
          0,
          0,
          Math.PI,
        );
    }
    root.add(
      new T.Mesh(
        lights.build(),
        new T.MeshBasicMaterial({ vertexColors: true }),
      ),
    );
  }
  for (let j = 0; j < 2; j++)
    for (let n = 0; n < 8; n++)
      b.box(
        "#ead6a3",
        j ? 1.175 : -1.175,
        0.011,
        n * 2 - 7,
        0.055,
        0.008,
        1.06,
      );
  for (const s of [-1, 1]) b.box("#d19847", s * 3.49, 0.01, 0, 0.06, 0.008, 16);
  const body = new T.Mesh(
    b.build(),
    new T.MeshStandardMaterial({ vertexColors: true }),
  );
  body.receiveShadow = true;
  root.add(body);
  return root;
}

// Keep the skyline beyond all pooled street sections.
export function horizon(map: T.Texture, profile: RunnerProfile) {
  const delhi = profile.id === "devansh";
  // Keep the landmark at street scale and stretch only the clouds above it.
  map.wrapS = T.MirroredRepeatWrapping;
  const plane = new T.PlaneGeometry(184, 92, 1, 64);
  const uv = plane.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const v = uv.getY(i) * (delhi ? 2.15 : 3.32);
    uv.setXY(
      i,
      (uv.getX(i) - 0.5) * (delhi ? 4.7 : 8.5) + 0.5,
      v < 0.78 ? v : 1 - 0.22 * Math.exp((0.78 - v) / 0.22),
    );
  }
  const sky = new T.Mesh(
    plane,
    new T.MeshBasicMaterial({ map, fog: false, depthWrite: false }),
  );
  sky.position.set(0, 41, -69);
  sky.renderOrder = -2;
  return sky;
}
