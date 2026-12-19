import * as T from "three";
import { Batch, cream, dark, gold, green, red } from "./geometry";
const shops = [
  "CHANDNI  CHAAT",
  "पुरानी दिल्ली • चाय",
  "KAPOOR   &   SONS",
  "DELHI  COFFEE",
  "SAROJINI  STYLE",
  "रंग  बाज़ार",
  "DELHI   METRO",
  "दिल्ली  मेट्रो",
];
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
export function asphalt() {
  const { ctx, map } = canvas(512, 512);
  ctx.fillStyle = "#49475a";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60000; i++) {
    ctx.fillStyle = i % 2 ? "#ffe4cb12" : "#2319221f";
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.7, 2);
  }
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = "#21172013";
    ctx.fillRect(55 + i * 80, 0, 18, 512);
  }
  // Broken reflections of sunset and shop lights on damp asphalt.
  for (let i = 0; i < 6000; i++) {
    const streak = i % 3;
    const x =
      [27, 290, 484][streak] +
      (Math.random() - Math.random()) * (streak === 1 ? 94 : 48);
    ctx.fillStyle = streak === 1 ? "#ffb2760e" : "#ff932616";
    ctx.fillRect(
      x,
      Math.random() * 512,
      1 + Math.random() * 14,
      0.4 + Math.random() * 2,
    );
  }
  map.wrapT = T.RepeatWrapping;
  map.repeat.y = 2;
  return map;
}
function sign(i: number) {
  const { ctx, map } = canvas(512, 96);
  ctx.fillStyle = paints[i];
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = ctx.fillStyle = cream;
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, 500, 84);
  ctx.font = "900 46px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(shops[i], 256, 51, 460);
  return new T.MeshBasicMaterial({ map });
}
const palette = [red, gold, "#00a593", "#faead0", "#eb5270", "#187eb0"];
export function block(zone: number, variant: number, atlas: T.Texture) {
  const root = new T.Group(),
    b = new Batch();
  for (const s of [-1, 1]) {
    const offset = zone === 1 ? 1 : 0;
    const x = s * (5.9 + offset);
    b.box("#776875", s * 5, 0.03, 0, 2.6 + offset * 2, 0.24, 16);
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
      const tile = zone === 0 ? i : zone === 1 ? 2 : zone === 2 ? 3 : i;
      const plane = new T.PlaneGeometry(8, zone === 3 ? 8 : h);
      const uv = plane.attributes.uv;
      for (let v = 0; v < uv.count; v++)
        uv.setXY(
          v,
          (uv.getX(v) * 0.992 + 0.004 + (tile % 2)) * 0.5,
          (uv.getY(v) * 0.992 + 0.004 + 1 - (tile >> 1)) * 0.5,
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
        sign(zone * 2 + i),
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
        y = 4.7 + x * x * 0.041;
      b.box(dark, x, y, -1, 0.49, 0.025, 0.03, x * 0.08);
      lights.ball("#ffe897", x, y - 0.065, -1, 0.058);
      if (variant && j % 2 === 0)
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
    b.box(cream, j ? 1.175 : -1.175, 0.011, 0, 0.045, 0.008, 16);
  for (const s of [-1, 1]) b.box(gold, s * 3.49, 0.01, 0, 0.081, 0.008, 16);
  const body = new T.Mesh(
    b.build(),
    new T.MeshStandardMaterial({ vertexColors: true }),
  );
  body.receiveShadow = true;
  root.add(body);
  return root;
}

// A distant skyline behind the street fog, with domes and paired minarets.
export function horizon() {
  const { map, ctx } = canvas(1024, 512);
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, "#283559");
  sky.addColorStop(0.51, "#5e5c83");
  sky.addColorStop(0.74, "#ff9961");
  sky.addColorStop(1, "#eaaa8a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);
  const glow = ctx.createRadialGradient(533, 376, 18, 533, 376, 146);
  glow.addColorStop(0, "#fff6b9");
  glow.addColorStop(1, "#ffbe6e00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.beginPath();
  ctx.arc(533, 376, 19, 0, 2 * Math.PI);
  ctx.fillStyle = "#fffad1";
  ctx.fill();
  const b = new Batch();
  const terra = "#ad6d68",
    sand = "#ec9366";
  for (const sign of [-1, 1]) {
    const x = sign * 3.9;
    b.tube(terra, x, 8, 0, 0.46, 16, 0.31);
    for (const y of [8, 11, 14, 16]) b.tube(sand, x, y, 0, 0.65, 0.24);
    b.tube(terra, x, 16.6, 0, 0.35, 1.2);
    b.ball(terra, x, 17.3, 0, 0.53, 0.63, 0.53);
    b.tube(terra, x, 18, 0, 0.09, 1, 0.01);
  }
  for (const n of [-1, 0, 1]) {
    const y = n ? 8 : 9.2,
      x = n * 2.48;
    b.tube(terra, x, y, 0, 1.17, 1.2);
    b.ball(sand, x, y + 0.77, 0, 1.27, 1.42, 1.27);
    b.tube(terra, x, y + 2.44, 0, 0.17, 1, 0.02);
  }
  b.box(terra, 0, 6, 0, 8, 3.8, 1);
  const skyline = new T.Mesh(
    b.build(),
    new T.MeshBasicMaterial({ vertexColors: true, fog: false }),
  );
  skyline.position.z = -66;
  const background = new T.Mesh(
    new T.PlaneGeometry(166, 83),
    new T.MeshBasicMaterial({ map, fog: false, depthWrite: false }),
  );
  background.position.set(0, 34, -72);
  background.renderOrder = -2;
  return { skyline, background };
}
