import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { colors } from "./engine";
export const dark = "#16202a",
  cream = "#ffe9bb",
  gold = "#ffb300",
  red = "#e53922",
  green = "#08895a";
export class Batch {
  parts: T.BufferGeometry[] = [];
  add(
    g: T.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const part = g.index ? g.toNonIndexed() : g;
    if (part !== g) g.dispose();
    part.deleteAttribute("uv");
    part.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    const a = new Float32Array(part.attributes.position.count * 3),
      color = new T.Color(c);
    for (let i = 0; i < a.length; i += 3) color.toArray(a, i);
    part.setAttribute("color", new T.BufferAttribute(a, 3));
    this.parts.push(part);
  }
  box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    this.add(new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
  }
  ball(c: string, x: number, y: number, z: number, w: number, h = w, d = w) {
    this.add(new T.SphereGeometry(1, 10, 7).scale(w, h, d), c, x, y, z);
  }
  tube(
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    top = r,
    rx = 0,
    rz = 0,
  ) {
    this.add(new T.CylinderGeometry(top, r, h, 14), c, x, y, z, rx, 0, rz);
  }
  build() {
    const g = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    return g;
  }
}
const sides = [-1, 1],
  half = Math.PI / 2;
export function prop(k: number) {
  const b = new Batch();
  function wheel(x: number, z: number, r = 0.29) {
    b.tube(dark, x, r, z, r, 0.15, r, 0, half);
    b.tube("#acb6ab", x, r, z, r * 0.55, 0.17, r * 0.55, 0, half);
  }
  if (k === 20) {
    b.box("#da2951", 0, 0, 0, 0.32, 0.36, 0.19);
    b.add(new T.TorusGeometry(0.09, 0.014, 5, 12), gold, 0, 0.2, 0);
  } else if (k === 21) {
    b.box(red, 0, 0, 0, 0.45, 0.47, 0.33);
    b.box(cream, 0, 0.08, 0, 0.46, 0.055, 0.34);
  } else if (k < 2 || k === 17) {
    const body = k === 1 ? "#047db4" : green;
    for (const a of sides) {
      wheel(0.61 * a, -0.88);
      b.box(body, a * 0.69, 0.72, 0, 0.11, 0.62, 2.26);
      for (const z of [-1, 1]) b.box(dark, a * 0.68, 1.35, z, 0.06, 1, 0.07);
      b.ball(cream, a * 0.45, 0.76, 1.19, 0.13);
      b.box(red, a * 0.5, 0.67, -1.16, 0.18, 0.12, 0.1);
      b.box(dark, a * 0.81, 1.4, 1, 0.15, 0.19, 0.09);
    }
    wheel(0, 1.15);
    b.box(body, 0, 0.52, 0, 1.48, 0.36, 2.25);
    b.box(body, 0, 0.84, 1.05, 1.44, 0.46, 0.24);
    b.box(gold, 0, 1.07, 1.1, 1.48, 0.12, 0.18);
    b.box(dark, 0, 1.72, 1.03, 1.4, 0.08, 0.1);
    b.box(dark, 0, 1.14, 1.03, 1.4, 0.08, 0.1);
    b.box(dark, 0, 1.2, 1.09, 0.61, 0.034, 0.03, 0.22);
    b.box(dark, 0, 1.37, -1.09, 1.41, 0.92, 0.12);
    b.box(gold, 0, 1.84, 0, 1.58, 0.24, 2.4);
    b.box(gold, 0, 0.65, 1.2, 0.43, 0.13, 0.03);
    b.box(gold, 0, 1.42, -1.16, 0.83, 0.39, 0.02);
  } else if (k < 4) {
    for (const z of [-0.56, 0.56]) wheel(0, z, 0.32);
    b.box(
      k === 2 ? red : gold,
      0,
      0.55,
      0,
      k === 2 ? 0.55 : 0.08,
      0.14,
      1.28,
      0,
      -0.12,
    );
    b.box(dark, 0, 0.88, -0.36, 0.42, 0.12, 0.65);
    b.box(
      k === 2 ? red : dark,
      0,
      0.77,
      0.49,
      k === 2 ? 0.59 : 0.08,
      0.9,
      0.14,
      0,
      -0.15,
    );
    b.box(dark, 0, 1.2, 0.4, 0.83, 0.075, 0.11);
    b.ball(cream, 0, 1.1, 0.6, 0.14);
  } else if (k === 4) {
    b.ball("#efce9f", -0.13, 0.91, 0, 0.76, 0.45, 0.36);
    b.ball("#75452a", 0.63, 1.22, 0, 0.31, 0.27, 0.23);
    b.ball("#d59475", 0.87, 1.12, 0, 0.16, 0.14, 0.19);
    for (const a of sides) {
      for (const v of sides)
        b.tube("#aa7652", a * 0.51, 0.36, v * 0.22, 0.07, 0.72, 0.11);
      b.tube(cream, 0.65, 1.51, a * 0.16, 0.08, 0.24, 0.01);
      b.ball(dark, 0.73, 1.3, a * 0.2, 0.04);
    }
  } else if (k === 5 || k === 6 || k === 12) {
    if (k === 12) b.tube("#bd7131", 0, 0.22, 0, 0.32, 0.43, 0.46);
    else {
      for (const a of sides) {
        wheel(a * 0.76, 0, 0.4);
        if (k === 6) b.box(dark, a * 0.83, 1.42, 0, 0.06, 1.77, 0.07);
      }
      b.box("#a75321", 0, 0.65, 0, 1.85, 0.25, 1);
      if (k === 6) {
        b.box(red, 0, 2.27, 0, 1.94, 0.16, 1.26);
        b.tube("#a9c2ca", 0, 1, 0, 0.27, 0.45);
      }
    }
    if (k !== 6)
      for (let i = 0; i < 24; i++)
        b.ball(
          [red, green, gold][i % 3],
          ((i % 8) - 3.5) * (k === 5 ? 0.21 : 0.092),
          k === 5 ? 0.87 : 0.49,
          (Math.floor(i / 8) - 1) * 0.18,
          0.115,
        );
  } else if (k === 7 || k === 13) {
    if (k === 7)
      for (const a of sides) b.box(dark, a * 0.69, 0.35, 0, 0.09, 0.7, 0.22);
    else for (const a of sides) b.box(dark, a, 3, 0, 0.02, 2, 0.02);
    const y = k === 7 ? 0.66 : 1.63;
    b.box(red, 0, y, 0, k === 7 ? 1.85 : 2.18, k === 7 ? 0.4 : 1.25, 0.12);
    for (let j = -2; j <= 2; j++)
      b.box(cream, j * 0.35, y, 0.07, 0.13, 0.38, 0.02, -0.42);
    if (k === 13)
      for (const a of sides)
        b.box(gold, 0, y + 0.53 * a, 0.07, 2.15, 0.07, 0.02);
  } else if (k < 10)
    b.ball(k === 8 ? "#33252b" : "#2f98c5", 0, 0.022, 0, 0.86, 0.03, 0.58);
  else if (k === 10) {
    b.box("#ce8346", 0, 0.43, 0, 0.88, 0.86, 0.88);
    b.box("#ffdb98", 0, 0.437, 0, 0.17, 0.87, 0.89);
  } else if (k === 11) {
    b.box(dark, 0, 0.045, 0, 0.53, 0.09, 0.53);
    b.tube("#ff5400", 0, 0.36, 0, 0.24, 0.65, 0.035);
    b.tube(cream, 0, 0.39, 0, 0.158, 0.12, 0.114);
  } else if (k === 14) {
    b.tube("#ffb400", 0, 0, 0, 0.29, 0.09, 0.29, half);
    for (const a of sides) {
      b.add(
        new T.TorusGeometry(0.255, 0.027, 6, 20),
        "#fff383",
        0,
        0,
        a * 0.047,
      );
      for (const y of [0.13, 0.061])
        b.box("#984107", 0, y, 0.052 * a, 0.22, 0.033, 0.014);
      b.box("#984107", 0.02, 0, 0.052 * a, 0.04, 0.15, 0.015, -0.5);
      b.box("#984107", 0, -0.1, 0.052 * a, 0.04, 0.15, 0.015, 0.76);
    }
  } else if (k === 15) {
    b.tube(cream, 0, 0, 0, 0.21, 0.55, 0.32);
    b.tube("#8c3519", 0, 0.283, 0, 0.29, 0.02);
    b.tube(red, 0, 0.04, 0, 0.27, 0.15, 0.3);
  } else if (k === 16) {
    b.add(
      new T.TorusGeometry(0.26, 0.115, 8, 16, Math.PI),
      colors[1],
      0,
      0,
      0,
      0,
      0,
      Math.PI,
    );
    for (const a of sides) {
      b.box(red, 0.26 * a, 0.14, 0, 0.22, 0.3, 0.21);
      b.box(cream, 0.26 * a, 0.33, 0, 0.22, 0.09, 0.21);
    }
  } else if (k === 18)
    b.add(new T.ConeGeometry(0.49, 0.76, 3), gold, 0, 0, 0, 0, 0.4, 0.32);
  else {
    b.ball(colors[4], 0, 0, 0, 0.22, 0.45, 0.065);
    for (const a of sides)
      b.box(cream, 0.087 * a, 0.09, 0.076, 0.06, 0.32, 0.05, 0.59 * a);
  }
  return b.build();
}
