export const config = {
  lane: 2.35,
  speed: 9,
  top: 18,
  gravity: 24,
  jump: 9,
  slide: 0.78,
  step: 1 / 120,
  zone: 400,
  duration: 8,
  pickupWidth: 1.04,
  pickupDepth: 0.88,
};
export const zones = [
  "Chandni Chowk",
  "Connaught Place",
  "Sarojini Nagar",
  "Delhi Metro",
];
export const powers = [
  "Cutting Chai",
  "Jugaad Magnet",
  "Auto Ride",
  "Samosa Power",
  "Desi Chappal",
];
export const colors = ["#fc6345", "#57ceff", "#70ed93", "#ffd34c", "#fc92ff"];
// width, height, depth, ground clearance
export const sizes = [
  [1.64, 2, 2.8, 0],
  [1.6, 2, 2.6, 0],
  [0.85, 1.45, 1.7, 0],
  [0.74, 1.48, 1.6, 0],
  [1.85, 1.45, 0.76, 0],
  [1.8, 1, 1, 0],
  [1.9, 2.3, 1.2, 0],
  [1.85, 0.86, 0.25, 0],
  [1.6, 0.06, 1, 0],
  [1.7, 0.06, 1.2, 0],
  [0.88, 0.85, 0.88, 0],
  [0.49, 0.66, 0.49, 0],
  [0.9, 0.62, 0.9, 0],
  [2.18, 1.25, 0.15, 1],
];
export const COIN = 14;
export type Item = { kind: number; x: number; z: number; moving: boolean };
export type Action = "left" | "right" | "jump" | "slide";
export type Hit = (item: Item, run: Run) => boolean;
export function overlap(i: Item, r: Run) {
  const [w, h, d, b] = sizes[i.kind];
  return (
    Math.abs(i.x - r.x) < w * 0.46 + 0.22 &&
    Math.abs(i.z) < d * 0.46 + 0.18 &&
    r.y < b + h * 0.96 &&
    r.y + r.height > b
  );
}
export class Run {
  x = 0;
  y = 0;
  vy = 0;
  lane = 0;
  slide = 0;
  land = 0;
  time = 0;
  meters = 0;
  points = 0;
  coins = 0;
  speed = config.speed;
  next = 24;
  safe = 1;
  row = 0;
  end = false;
  buffer = 0;
  flash = 0;
  last = 0;
  near = 0;
  effects = [0, 0, 0, 0, 0];
  items: Item[] = Array.from({ length: 64 }, () => ({
    kind: -1,
    x: 0,
    z: 0,
    moving: false,
  }));
  constructor(
    public sound: (name: string) => void = () => {},
    public hit: Hit = overlap,
    public onCoins: (amount: number) => void = () => {},
  ) {
    for (let i = 0; i < 5; i++) this.spawn(COIN, 1, 6 + i * 2);
    this.populate();
  }
  get height() {
    return this.slide > 0 ? 0.66 : 1.72;
  }
  get multiplier() {
    return (
      (1 + Math.min(4, Math.floor(this.meters / 300))) *
      (this.effects[3] > 0 ? 2 : 1)
    );
  }
  spawn(kind: number, lane: number, z: number, moving = false) {
    const s = this.items.find((i) => i.kind < 0);
    if (s) {
      s.kind = kind;
      s.x = (lane - 1) * config.lane;
      s.z = z;
      s.moving = moving;
    }
  }
  populate() {
    while (this.next < this.meters + 92) {
      const gap = Math.max(19, 27 - this.next / 80);
      const z = this.next - this.meters;
      this.safe = Math.max(
        0,
        Math.min(2, this.safe + Math.floor(Math.random() * 3) - 1),
      );
      const blocked = (this.safe + 1 + Math.floor(Math.random() * 2)) % 3;
      for (let l = 0; l < 3; l++) {
        if (l === this.safe) continue;
        if (l !== blocked && Math.random() > Math.min(0.93, this.next / 500))
          continue;
        const k = this.row === 0 ? 7 : Math.floor(Math.random() * COIN);
        this.spawn(k, l, z, k < 4 && this.row > 3 && Math.random() < 0.65);
      }
      for (let n = -2; n <= 2; n++)
        this.spawn(
          n === 0 && this.row % 3 === 1
            ? 15 + (Math.floor(this.row / 3) % 5)
            : COIN,
          this.safe,
          z + n * 2,
        );
      this.row++;
      this.next += gap;
    }
  }
  input(a: Action) {
    if (this.end) return;
    if (a === "left" || a === "right")
      this.lane = Math.max(
        -1,
        Math.min(1, this.lane + (a === "left" ? -1 : 1)),
      );
    else if (a === "jump" && this.y === 0) {
      this.slide = 0;
      this.vy = config.jump * (this.effects[4] > 0 ? 1.28 : 1);
      this.sound(a);
    } else if (a === "slide") {
      this.slide = config.slide;
      this.vy = -16;
      this.sound(a);
    }
  }
  advance(dt: number) {
    this.buffer += Math.min(0.15, dt);
    while (this.buffer >= config.step && !this.end) {
      this.buffer -= config.step;
      this.tick(config.step);
    }
  }
  tick(dt: number) {
    this.time += dt;
    this.land = Math.max(0, this.land - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.slide = Math.max(0, this.slide - dt);
    for (let j = 0; j < 5; j++)
      this.effects[j] = Math.max(0, this.effects[j] - dt);
    this.speed =
      Math.min(config.top, config.speed + this.meters / 100) +
      Math.min(1, this.effects[0] * 2) * 4;
    const dz = dt * this.speed;
    this.meters += dz;
    this.points += dz * this.multiplier;
    this.x += Math.max(
      -13 * dt,
      Math.min(13 * dt, this.lane * config.lane - this.x),
    );
    this.vy -= config.gravity * dt;
    this.y += this.vy * dt;
    if (this.y <= 0) {
      if (this.vy < -2) this.land = 0.16;
      this.vy = this.y = 0;
    }
    for (const i of this.items) {
      if (i.kind < 0) continue;
      // Bounded approach keeps vehicles close to their own row.
      i.z -= dz * (i.moving && i.z < 14 && i.z > -3 ? 1.22 : 1);
      if (i.z < -7) {
        i.kind = -1;
        continue;
      }
      if (i.kind >= COIN) {
        const magnet = i.kind === COIN && this.effects[1] > 0;
        if (magnet && Math.abs(i.z) < 7) i.x += (this.x - i.x) * dt * 12;
        if (
          Math.abs(i.z) > (magnet ? 1 : config.pickupDepth) ||
          Math.abs(i.x - this.x) > (magnet ? 5 : config.pickupWidth) ||
          (i.kind !== COIN && this.y > 1.28)
        )
          continue;
        this.last = i.kind;
        this.flash = 0.32;
        if (i.kind === COIN) {
          this.coins++;
          this.onCoins(this.coins);
          this.points += 5 * this.multiplier;
          this.sound("coin");
        } else {
          this.effects[i.kind - 15] = config.duration;
          this.sound("power" + (i.kind - 15));
        }
        i.kind = -1;
      } else {
        if (i.moving && i.z < 9 && i.z > 8.7 && this.time > this.near) {
          this.sound("horn");
          this.near = this.time + 4;
        }
        if (Math.abs(i.z) < 2 && this.hit(i, this)) {
          if (this.effects[2] > 0) {
            i.kind = -1;
            this.sound("horn");
          } else {
            this.end = true;
            this.sound("crash");
            return;
          }
        }
      }
    }
    this.populate();
  }
}

export function physicsHit(
  rapier: import("@react-three/rapier").RapierContext["rapier"],
) {
  const hitboxes = sizes.map(
    ([w, h, d]) => new rapier.Cuboid(w * 0.46, h * 0.48, d * 0.46),
  );
  const body = new rapier.Cuboid(0.22, 0.86, 0.18),
    low = new rapier.Cuboid(0.22, 0.33, 0.18);
  const q = { x: 0, y: 0, z: 0, w: 1 },
    one = { x: 0, y: 0, z: 0 },
    two = { x: 0, y: 0, z: 0 };
  const hit: Run["hit"] = (i, r) => {
    one.x = r.x;
    one.y = r.y + r.height / 2;
    two.x = i.x;
    two.y = sizes[i.kind][3] + sizes[i.kind][1] * 0.48;
    two.z = -i.z;
    return (r.slide ? low : body).intersectsShape(
      one,
      q,
      hitboxes[i.kind],
      two,
      q,
    );
  };

  return hit;
}
