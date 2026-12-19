// Build a small original articulated mesh. Coordinates are metres, facing +Z.
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { writeFile } from "node:fs/promises";
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const hero = process.argv.includes("--hero");
const bones = [],
  positions = [],
  indices = [],
  colors = [],
  weights = [],
  joints = [],
  uv = [];
function bone(name, parent, x, y, z = 0) {
  const node = new T.Bone();
  node.name = name;
  node.position.set(x, y, z);
  if (parent) parent.add(node);
  bones.push(node);
  return node;
}
const hips = bone("hips", null, 0, 0.91),
  chest = bone("chest", hips, 0, 0.12),
  head = bone("head", chest, 0, 0.51);
const black = 0x20202a,
  jeans = 0x232736,
  skin = 0x9d6243,
  hair = 0x17151a,
  steel = 0xb4aba4;
// Cross sections: centre height, half width, half depth, forward offset, parent influence.
function loft(node, color, x, rings, n = 16, face = false, gap = 0) {
  const base = positions.length / 3;
  rings.forEach(([y, w, d, z = 0, blend = 0], i) => {
    for (let j = 0; j <= n; j++) {
      const a = gap
        ? gap + (j / n) * (2 * Math.PI - 2 * gap)
        : (j / n) * Math.PI * 2 - Math.PI;
      const px = w * Math.sin(a),
        pz = d * Math.cos(a);
      const nose =
        hero && face
          ? 0.022 * Math.exp(-a * a * 19 - (y - 1.655) ** 2 * 1750)
          : 0;
      const shell = hero && color === 0xff760e;
      const seam = shell
        ? 0.004 * Math.sin(4 * a + 3 * y) + 0.002 * Math.sin(a * 9 + 12 * y)
        : 0;
      const taper =
        hero && node === head && y > 1.77 ? 1 - (y - 1.77) * 1.2 : 1;
      const height =
        hero && node === head && y > 1.77 ? 1.77 + (y - 1.77) * 0.82 : y;
      positions.push((x + px) * taper, height + seam, z + pz + nose);
      const c = new T.Color(color);
      const textured = face && Math.abs(a) < 1.48;
      if (textured) c.set(0xffffff);
      if (hero && color === hair)
        c.multiplyScalar(1.3 + 0.6 * Math.sin(2 * x + base));
      if (hero && color === 0x121318 && y > 1.5) c.set(skin);
      if (hero && gap && (j === 0 || j === n)) c.set(0xffb65c);
      colors.push(...c.toArray());
      uv.push(
        textured ? 0.5 + px * (hero ? 2.14 : 1.95) : 0,
        textured
          ? hero
            ? 0.223 + (y - 1.55) * 2.97
            : 1 - (0.496 - (y - 1.56) * 1.53)
          : 0,
      );
      weights.push(1 - blend, blend, 0, 0);
      joints.push(
        bones.indexOf(node),
        Math.max(0, bones.indexOf(node.parent)),
        0,
        0,
      );
      if (i && j) {
        const q = base + i * (n + 1) + j;
        indices.push(q - n - 2, q - n - 1, q, q - n - 2, q, q - 1);
      }
    }
  });
}
loft(hips, jeans, 0, [
  [0.79, 0.11, 0.07],
  [0.83, 0.173, 0.116],
  [0.91, 0.18, 0.13, -0.012],
  [1, 0.16, 0.1],
]);
loft(chest, black, 0, [
  [0.915, 0.17, 0.115, 0, 0.84],
  [0.95, 0.19, 0.138, 0, 0.67],
  [1, 0.183, 0.131, 0, 0.3],
  [1.09, 0.18, 0.124],
  [1.23, 0.208, 0.139],
  [1.36, 0.236, 0.143],
  [1.416, 0.25, 0.117],
  [1.46, 0.179, 0.098],
  [1.49, 0.073, 0.079],
  [1.49, 0, 0],
]);
loft(chest, 0x101018, 0, [
  [0.925, 0.18, 0.13, 0, 0.8],
  [0.933, 0.19, 0.137, 0, 0.8],
  [0.964, 0.19, 0.141, 0, 0.5],
]);
loft(head, skin, 0, [
  [1.43, 0.07, 0.074],
  [1.59, 0.072, 0.08],
]);
loft(chest, 0x121318, 0, [
  [1.432, 0.12, 0.106],
  [1.512, 0.104, 0.095],
  [1.517, 0.084, 0.082],
]);
loft(
  head,
  skin,
  0,
  [
    [1.55, 0.015, 0.03, 0.066],
    [1.57, 0.059, 0.07, 0.038],
    [1.61, 0.086, 0.099, 0.015],
    [1.66, 0.099, 0.117],
    [1.72, 0.1, 0.115],
    [1.78, 0.092, 0.098],
    [1.82, 0.03, 0.06],
  ],
  32,
  true,
);
loft(head, hair, 0, [
  [1.61, 0.064, 0.043, -0.063],
  [1.66, 0.094, 0.067, -0.059],
  [1.72, 0.111, 0.091, -0.034],
  [1.773, 0.117, 0.122],
  [1.818, 0.1, 0.109],
  [1.844, 0.064, 0.07],
  [1.852, 0, 0],
]);
for (let i = 0; i < (hero ? 48 : 14); i++) {
  const a = i * 2.4,
    y = hero
      ? 1.766 + 0.026 * Math.cos(a) ** 2 + 0.014 * Math.sin(i * 5.2)
      : 1.775 + 0.042 * Math.sin(i);
  loft(
    head,
    hair,
    (hero ? 0.071 : 0.078) * Math.sin(a),
    [
      [y - 0.011, 0.002, 0.003, 0.09 * Math.cos(a)],
      [y + 0.024, 0.038, 0.05, 0.09 * Math.cos(a)],
      [y + 0.05, 0.034, 0.035, 0.074 * Math.cos(a)],
      [y + 0.065, 0.002, 0.002, 0.07 * Math.cos(a)],
    ],
    8,
  );
}
for (const s of [-1, 1]) {
  const x = s * 0.101,
    arm = bone("arm" + (s + 1), chest, s * 0.25, 0.372),
    elbow = bone("elbow" + (s + 1), arm, 0, -0.31);
  const thigh = bone("leg" + (s + 1), hips, x, -0.03),
    knee = bone("knee" + (s + 1), thigh, 0, -0.404),
    foot = bone("foot" + (s + 1), knee, 0, -0.38);
  loft(thigh, jeans, x, [
    [0.454, 0.064, 0.066, 0, 0],
    [0.51, 0.071, 0.076],
    [0.64, 0.087, 0.092],
    [0.79, 0.093, 0.108, 0, 0.07],
    [0.87, 0.089, 0.116, 0, 0.45],
    [0.917, 0.073, 0.091, 0, 0.88],
  ]);
  loft(knee, jeans, x, [
    [0.096, 0.049, 0.058],
    [0.14, 0.059, 0.067],
    [0.17, 0.051, 0.06],
    [0.325, 0.069, 0.083, -0.015],
    [0.43, 0.062, 0.064],
    [0.469, 0.069, 0.07, 0, 0.51],
    [0.51, 0.066, 0.069, 0, 1],
  ]);
  for (const [y, c] of [
    [0, 0xf6ead7],
    [0.038, 0x13151e],
  ])
    loft(foot, c, x, [
      [y, 0.054, 0.139, 0.073],
      [y + 0.012, 0.066, 0.152, 0.073],
      [y + 0.043, 0.064, 0.153, 0.072],
      ...(y
        ? [
            [0.105, 0.062, 0.092, 0.015],
            [0.154, 0.051, 0.067],
            [0.155, 0.002, 0.005],
          ]
        : []),
    ]);
  for (let j = 0; j < 3; j++)
    loft(
      foot,
      steel,
      x,
      [
        [0.101 + j * 0.009, 0.043, 0.004, 0.12 - j * 0.017],
        [0.105 + j * 0.009, 0.042, 0.004, 0.12 - j * 0.017],
      ],
      8,
    );
  const u = s * 0.25;
  loft(arm, black, u, [
    [1.065, 0.062, 0.069],
    [1.12, 0.069, 0.076],
    [1.28, 0.077, 0.083],
    [1.38, 0.086, 0.105, 0, 0.1],
    [1.42, 0.073, 0.085, 0, 0.34],
    [1.45, 0.046, 0.055, 0, 0.65],
    [1.46, 0, 0, 0, 0.8],
  ]);
  loft(elbow, black, u, [
    [0.79, 0.049, 0.052],
    [0.85, 0.055, 0.056],
    [0.98, 0.068, 0.075],
    [1.05, 0.066, 0.069],
    [1.085, 0.071, 0.077, 0, 0.55],
    [1.12, 0.064, 0.071, 0, 1],
  ]);
  loft(elbow, skin, u, [
    [0.656, 0.008, 0.01],
    [0.675, 0.042, 0.053],
    [0.729, 0.05, 0.067],
    [0.787, 0.036, 0.043],
    [0.815, 0.038, 0.04],
  ]);
  loft(elbow, 0x11121a, u, [
    [0.77, 0.048, 0.048],
    [0.815, 0.056, 0.054],
  ]);
  if (!hero)
    loft(
      chest,
      steel,
      0.029 * s,
      [
        [0.96, 0.004, 0.005, 0.14, 0.4],
        [1.09, 0.004, 0.005, 0.124],
        [1.34, 0.004, 0.005, 0.143],
        [1.43, 0.004, 0.005, 0.11],
      ],
      6,
    );
}
// Quilted shell uses tapered panels and raised seams over the dark inner shirt.
if (hero) {
  function panel(node, x, profiles, gap = 0) {
    for (let i = 1; i < profiles.length; i++) {
      const start = profiles[i - 1],
        end = profiles[i];
      const rings = [0, 0.12, 0.52, 0.9, 1].map((t) => {
        const [y, w, d, blend] = start.map((v, k) => v + (end[k] - v) * t);
        const loft = 0.008 * Math.sin(t * Math.PI) ** 0.52;
        return [y, w + loft, d + loft, 0, blend];
      });
      loft(node, 0xff760e, x, rings, gap ? 40 : 16, false, gap);
    }
  }
  panel(
    chest,
    0,
    [
      [0.905, 0.193, 0.146, 0.86],
      [0.98, 0.201, 0.15, 0.6],
      [1.05, 0.197, 0.147, 0.19],
      [1.12, 0.201, 0.148, 0],
      [1.19, 0.215, 0.155, 0],
      [1.26, 0.233, 0.159, 0],
      [1.33, 0.248, 0.164, 0],
      [1.4, 0.253, 0.15, 0],
      [1.454, 0.182, 0.11, 0],
      [1.474, 0.122, 0.106, 0],
      [1.542, 0.122, 0.117, 0],
    ],
    0.39,
  );
  for (const s of [-1, 1]) {
    const x = 0.254 * s;
    panel(bones[s === -1 ? 3 : 8], x, [
      [1.06, 0.077, 0.081, 0],
      [1.135, 0.084, 0.092, 0],
      [1.21, 0.087, 0.096, 0],
      [1.285, 0.093, 0.103, 0],
      [1.36, 0.098, 0.115, 0.05],
      [1.421, 0.084, 0.099, 0.29],
      [1.462, 0.056, 0.074, 0.55],
      [1.478, 0, 0, 0.7],
    ]);
    panel(bones[s === -1 ? 4 : 9], x, [
      [0.79, 0.057, 0.063, 0],
      [0.85, 0.069, 0.074, 0],
      [0.91, 0.078, 0.081, 0],
      [0.97, 0.08, 0.088, 0],
      [1.03, 0.078, 0.086, 0],
      [1.09, 0.078, 0.084, 0.58],
      [1.116, 0.073, 0.081, 1],
    ]);
    loft(
      head,
      skin,
      s * 0.097,
      [
        [1.618, 0.004, 0.007],
        [1.635, 0.018, 0.012],
        [1.673, 0.018, 0.016],
        [1.684, 0.003, 0.006],
      ],
      10,
    );
  }
}
const geo = new T.BufferGeometry();
for (const [name, a, n] of [
  ["position", positions, 3],
  ["color", colors, 3],
  ["skinWeight", weights, 4],
  ["uv", uv, 2],
])
  geo.setAttribute(name, new T.Float32BufferAttribute(a, n));
geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(joints, 4));
geo.setIndex(indices);
geo.computeVertexNormals();
const mesh = new T.SkinnedMesh(
  geo,
  new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }),
);
mesh.add(hips);
mesh.bind(new T.Skeleton(bones));
const root = new T.Group();
root.add(mesh);
const data = await new GLTFExporter().parseAsync(root, { binary: true });
await writeFile(
  hero ? "public/models/orange.glb" : "public/models/runner.glb",
  new Uint8Array(data),
);
console.log(indices.length / 3, "triangles", bones.length, "bones");
