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
const variant = process.argv[2];
const jai = variant === "jai",
  suit = variant === "hitesh",
  pink = variant === "veekshita";
const guest = jai || suit || pink;
const hero = guest || variant === "--hero";
if (variant && !hero) throw Error("Unknown runner");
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
const neck = 0x010101;
const black = 0x20202a,
  jeans = suit
    ? 0x13244c
    : jai
      ? 0x273245
      : pink
        ? 0xffdda8
        : hero
          ? 0xd8c9a7
          : 0x232736,
  skin = suit ? 0xab7052 : pink ? 0xcc8c71 : hero ? 0xc98761 : 0x9d6243,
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
      const shell = hero && color === 0xfac244;
      const seam = shell
        ? 0.004 * Math.sin(4 * a + 3 * y) + 0.002 * Math.sin(a * 9 + 12 * y)
        : 0;
      const taper =
        hero && node === head && y > 1.77 ? 1 - (y - 1.77) * 1.2 : 1;
      const height =
        hero && node === head && y > 1.77 ? 1.77 + (y - 1.77) * 0.82 : y;
      const headScale =
        hero && node === head && color !== neck
          ? jai
            ? 1.15
            : suit
              ? 1.29
              : 1.21
          : 1;
      const loose = hero && color === jeans ? 1.08 : 1;
      const fold = shell
        ? 0.003 * Math.sin(13 * a + y * 9) + 0.002 * Math.sin(20 * a - y * 7)
        : 0;
      positions.push(
        (x + px * loose) * taper * headScale + fold,
        1.55 + (height - 1.55) * headScale + seam - (headScale > 1 ? 0.033 : 0),
        (z + pz * loose + nose) * headScale + fold,
      );
      const c = new T.Color(color === neck ? skin : color);
      const textured = face && Math.abs(a) < 1.48;
      if (textured || shell) c.set(0xffffff);
      if (hero && textured) c.multiplyScalar(1.3);
      const curl = hero && color === hair;
      if (curl) c.set(0xa89a96);

      colors.push(...c.toArray());
      if (shell) {
        // The right half of the atlas holds the shirt print. Map each panel
        // independently, keeping the UV seam on the sides of the garment.
        const sleeve = node !== chest;
        uv.push(
          0.75 + Math.asin(Math.sin(a)) * (sleeve ? 0.089 : 0.155),
          0.02 + (y - 0.78) * 1.28,
        );
      } else if (curl) {
        uv.push(
          0.245 + (x + px) * 1.01,
          0.735 + Math.max(0, Math.min(0.16, (y - 1.72) * 1.32)),
        );
      } else if (hero && textured) {
        uv.push(
          0.25 + px * (guest ? 1.495 : 1.365),
          (guest ? 0.048 : 0.022) + (y - 1.55) * (guest ? 3.18 : 3.28),
        );
      } else
        uv.push(
          textured ? 0.5 + px * 1.95 : 0,
          textured ? 0.504 + (y - 1.56) * 1.53 : 0,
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
if (!hero)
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
if (!hero)
  loft(chest, 0x101018, 0, [
    [0.925, 0.18, 0.13, 0, 0.8],
    [0.933, 0.19, 0.137, 0, 0.8],
    [0.964, 0.19, 0.141, 0, 0.5],
  ]);
loft(head, neck, 0, [
  [1.43, 0.07, 0.074],
  [1.59, 0.072, 0.08],
]);
if (!hero)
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
    [1.635, 0.095, 0.111, 0.007],
    [1.66, 0.099, 0.117],
    [1.69, 0.101, 0.116],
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
for (let i = 0; i < (jai ? 18 : pink ? 22 : hero ? 48 : 14); i++) {
  const a = i * 2.4,
    y = jai
      ? 1.761 + 0.028 * Math.sin(a)
      : hero
        ? 1.747 + 0.028 * Math.cos(a) ** 2 + 0.017 * Math.sin(i * 5.2)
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
    [
      0.038,
      suit
        ? 0x14182a
        : pink
          ? 0xbd6274
          : jai
            ? 0xede2cb
            : hero
              ? 0x936739
              : 0x13151e,
    ],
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
  loft(arm, hero ? skin : black, u, [
    [1.065, 0.062, 0.069],
    [1.12, 0.069, 0.076],
    [1.28, 0.077, 0.083],
    [1.38, 0.086, 0.105, 0, 0.1],
    [1.42, 0.073, 0.085, 0, 0.34],
    [1.45, 0.046, 0.055, 0, 0.65],
    [1.46, 0, 0, 0, 0.8],
  ]);
  loft(elbow, hero ? skin : black, u, [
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
  if (!hero)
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
if (hero) {
  const print = 0xfac244;
  loft(
    chest,
    print,
    0,
    [
      [0.794, 0.207, 0.155, 0, 1],
      [0.817, 0.216, 0.16, 0, 0.98],
      [0.891, 0.212, 0.162, 0, 0.81],
      [0.968, 0.214, 0.16, 0, 0.56],
      [1.03, 0.208, 0.151, 0, 0.28],
      [1.13, 0.207, 0.152],
      [1.22, 0.218, 0.156],
      [1.33, 0.226, 0.151],
      [1.4, 0.241, 0.131],
      [1.45, 0.184, 0.112],
      [1.475, 0.108, 0.09],
      [1.478, 0.065, 0.071],
    ],
    48,
  );
  loft(
    chest,
    print,
    0,
    [
      [1.398, 0.158, 0.138],
      [1.462, 0.132, 0.12],
      [1.496, 0.108, 0.103],
      [1.49, 0.08, 0.085],
    ],
    32,
    false,
    0.45,
  );
  for (const s of [-1, 1]) {
    const arm = bones[s === -1 ? 3 : 8];
    loft(
      arm,
      print,
      s * 0.25,
      [
        [1.07, 0.079, 0.082],
        [1.068, 0.101, 0.109],
        [1.087, 0.101, 0.108],
        [1.21, 0.095, 0.106],
        [1.36, 0.103, 0.115, 0, 0.1],
        [1.425, 0.086, 0.093, 0, 0.34],
        [1.45, 0.049, 0.067, 0, 0.6],
        [1.46, 0.001, 0.001, 0, 0.81],
      ],
      24,
    );
    loft(
      head,
      skin,
      s * 0.098,
      [
        [1.62, 0.006, 0.006],
        [1.639, 0.017, 0.012],
        [1.675, 0.018, 0.019],
        [1.692, 0.002, 0.004],
      ],
      12,
    );
    loft(
      chest,
      0x633018,
      s * 0.003,
      [
        [0.82, 0.002, 0.004, 0.16, 0.97],
        [0.98, 0.002, 0.004, 0.161, 0.54],
        [1.215, 0.002, 0.004, 0.156],
        [1.33, 0.002, 0.004, 0.154],
        [1.42, 0.002, 0.004, 0.13],
      ],
      6,
    );
  }
  // Follow a V along the collar using the chest bone for both cord and pendant.
  for (const s of [-1, 1]) {
    if (!jai && !suit)
      for (let j = 0; j < 19; j++) {
        const t = j / 18,
          y = 1.345 + 0.146 * t,
          z = 0.157 - 0.059 * t * t;
        loft(
          chest,
          0x802c1a,
          0.083 * s * t,
          [
            [y - 0.006, 0.005, 0.005, z],
            [y + 0.006, 0.005, 0.005, z],
          ],
          6,
        );
      }
    const elbow = bones[s === -1 ? 4 : 9];
    if (guest) {
      // Rolled cuffs, suit sleeves and the gold-edged pink sleeves.
      const cuff = jai ? 0.93 : 0.781;
      loft(
        elbow,
        print,
        s * 0.25,
        [
          [cuff, 0.061, 0.064],
          [cuff + 0.021, 0.076, 0.077],
          [0.998, 0.08, 0.09],
          [1.066, 0.082, 0.091, 0, 0.23],
          [1.104, 0.081, 0.09, 0, 0.92],
        ],
        24,
      );
      loft(elbow, pink ? 0xf7d288 : suit ? 0xfffaff : 0x08465b, s * 0.25, [
        [cuff - 0.016, 0.064, 0.068],
        [cuff + 0.015, 0.076, 0.08],
      ]);
    }
    if (jai && s === 1) {
      loft(elbow, 0x171c26, 0.25, [
        [0.79, 0.057, 0.059],
        [0.826, 0.061, 0.063],
      ]);
      loft(elbow, 0x414852, 0.286, [
        [0.78, 0.012, 0.008, 0.044],
        [0.806, 0.03, 0.023, 0.044],
        [0.837, 0.01, 0.008, 0.044],
      ]);
    }
    if (suit) {
      loft(
        chest,
        0x15325b,
        s * 0.043,
        [
          [1.405, 0.044, 0.012, 0.143],
          [1.442, 0.055, 0.023, 0.148],
          [1.466, 0.049, 0.014, 0.14],
        ],
        12,
      );
    }
    if (pink) {
      loft(head, 0xffdb7a, s * 0.107, [
        [1.597, 0.006, 0.006, 0.011],
        [1.609, 0.013, 0.009, 0.012],
        [1.624, 0.005, 0.005, 0.011],
      ]);
      loft(chest, 0xffdf93, s * 0.096, [
        [0.799, 0.012, 0.007, 0.15, 1],
        [1.13, 0.011, 0.01, 0.137],
        [1.35, 0.009, 0.01, 0.138],
        [1.45, 0.01, 0.006, 0.102],
      ]);
    }
    loft(
      elbow,
      skin,
      s * 0.216,
      [
        [0.702, 0.009, 0.012, 0.03],
        [0.725, 0.024, 0.024, 0.045],
        [0.761, 0.019, 0.021, 0.032],
        [0.777, 0.009, 0.009, 0.016],
      ],
      10,
    );
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * 0.025;
      loft(
        elbow,
        skin,
        s * 0.244,
        [
          [0.662 + i * 0.002, 0.008, 0.007, z],
          [0.682, 0.039, 0.015, z],
          [0.713, 0.042, 0.015, z],
          [0.738, 0.035, 0.012, z],
        ],
        8,
      );
    }
  }
  if (!jai && !suit)
    loft(
      chest,
      0xffdeb2,
      0,
      [
        [1.314, 0.005, 0.002, 0.162],
        [1.334, 0.019, 0.008, 0.162],
        [1.352, 0.005, 0.002, 0.162],
      ],
      14,
    );
  for (let j = 0; j < 5; j++) {
    const y = 0.85 + j * 0.1,
      z = j < 3 ? 0.166 : 0.159;
    loft(
      chest,
      0xffedac,
      0,
      [
        [y - 0.009, 0.001, 0.001, z],
        [y, 0.011, 0.007, z],
        [y + 0.009, 0.001, 0.001, z],
      ],
      10,
    );
  }
}
if (suit) {
  loft(
    chest,
    0xfffcf4,
    0,
    [
      [1.236, 0.003, 0.003, 0.162],
      [1.327, 0.058, 0.012, 0.154],
      [1.432, 0.088, 0.023, 0.131],
      [1.481, 0.078, 0.025, 0.099],
    ],
    24,
  );
  loft(chest, 0x34609b, 0, [
    [1.411, 0.01, 0.01, 0.169],
    [1.434, 0.027, 0.019, 0.171],
    [1.452, 0.016, 0.01, 0.163],
  ]);
}
if (pink) {
  for (const side of [-1, 1]) {
    loft(head, hair, side * 0.106, [
      [1.43, 0.004, 0.005, -0.105],
      [1.48, 0.045, 0.052, -0.083],
      [1.57, 0.036, 0.058, -0.055],
      [1.67, 0.024, 0.059, -0.033],
      [1.735, 0.012, 0.042, -0.022],
    ]);
  }
  // Long hair drapes behind the shoulders and follows the chest on turns.
  loft(
    chest,
    hair,
    0,
    [
      [1.078, 0.02, 0.012, -0.202],
      [1.14, 0.081, 0.035, -0.192],
      [1.282, 0.115, 0.047, -0.182],
      [1.47, 0.125, 0.068, -0.137],
      [1.623, 0.104, 0.065, -0.099],
    ],
    32,
  );
  loft(
    hips,
    0xf4a3ac,
    0,
    [
      [0.688, 0.29, 0.21],
      [0.709, 0.282, 0.201],
      [0.84, 0.212, 0.15],
      [0.935, 0.186, 0.13],
    ],
    32,
  );
  loft(
    hips,
    0xffdf94,
    0,
    [
      [0.697, 0.29, 0.208],
      [0.715, 0.286, 0.204],
    ],
    32,
  );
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
  guest
    ? "public/models/" + variant + ".glb"
    : hero
      ? "public/models/veer.glb"
      : "public/models/runner.glb",
  new Uint8Array(data),
);
console.log(indices.length / 3, "triangles", bones.length, "bones");
