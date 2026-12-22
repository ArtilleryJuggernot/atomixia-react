/*
 * Point distributions for the particle systems.
 * Each generator fills `count` xyz triplets, so every shape can morph into any other.
 */

export type Random = () => number;

export function seeded(seed = 7): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(random: Random) {
  const u = Math.max(1e-6, random());
  const v = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(Math.PI * 2 * v);
}

function onSphere(random: Random, radius: number): [number, number, number] {
  const u = random() * 2 - 1;
  const phi = random() * Math.PI * 2;
  const r = Math.sqrt(1 - u * u);
  return [Math.cos(phi) * r * radius, u * radius, Math.sin(phi) * r * radius];
}

function rotate([x, y, z]: [number, number, number], ax: number, ay: number): [number, number, number] {
  const cy = Math.cos(ax);
  const sy = Math.sin(ax);
  const y1 = y * cy - z * sy;
  const z1 = y * sy + z * cy;
  const cx = Math.cos(ay);
  const sx = Math.sin(ay);
  return [x * cx + z1 * sx, y1, -x * sx + z1 * cx];
}

function ringPoint(random: Random, radius: number, tube: number, tiltX: number, tiltY: number) {
  const angle = random() * Math.PI * 2;
  const spread = gaussian(random) * tube;
  const lift = gaussian(random) * tube * 0.6;
  return rotate([Math.cos(angle) * (radius + spread), lift, Math.sin(angle) * (radius + spread)], tiltX, tiltY);
}

function segmentPoint(random: Random, a: number[], b: number[], jitter: number): [number, number, number] {
  const t = random();
  return [
    a[0] + (b[0] - a[0]) * t + gaussian(random) * jitter,
    a[1] + (b[1] - a[1]) * t + gaussian(random) * jitter,
    a[2] + (b[2] - a[2]) * t + gaussian(random) * jitter,
  ];
}

function fill(count: number, seed: number, point: (random: Random, index: number) => [number, number, number]) {
  const random = seeded(seed);
  const out = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    const [x, y, z] = point(random, index);
    out[index * 3] = x;
    out[index * 3 + 1] = y;
    out[index * 3 + 2] = z;
  }
  return out;
}

/* Nucleus and three orbital rings: the Atomixia atom. */
export function atom(count: number) {
  return fill(count, 11, (random, index) => {
    const slot = index / count;
    if (slot < 0.42) {
      const depth = Math.pow(random(), 0.35);
      return onSphere(random, 1.05 * depth);
    }
    if (slot < 0.47) {
      const electron = Math.floor(random() * 3);
      const angle = electron * 2.1 + 0.6;
      const tilt = [0.25, 1.15, -0.95][electron];
      const turn = [0, 1.05, -1.05][electron];
      const center = rotate([Math.cos(angle) * 2.55, 0, Math.sin(angle) * 2.55], tilt, turn);
      const offset = onSphere(random, 0.12 * Math.pow(random(), 0.5));
      return [center[0] + offset[0], center[1] + offset[1], center[2] + offset[2]];
    }
    const ring = Math.floor(random() * 3);
    return ringPoint(random, 2.55, 0.035, [0.25, 1.15, -0.95][ring], [0, 1.05, -1.05][ring]);
  });
}

/* Anisotropic nebula, the resting state between shapes. */
export function cloud(count: number, scale = 1) {
  return fill(count, 23, (random) => {
    const arm = random() * Math.PI * 2;
    const radius = Math.pow(random(), 0.6) * 3.2 * scale;
    return [
      Math.cos(arm) * radius + gaussian(random) * 0.35,
      gaussian(random) * 0.55 * scale,
      Math.sin(arm) * radius * 0.55 + gaussian(random) * 0.35,
    ];
  });
}

/* Clusters joined by filaments: intelligence and automation. */
export function network(count: number) {
  const random = seeded(31);
  const nodes = Array.from({ length: 13 }, () => {
    const [x, y, z] = onSphere(random, 1.4 + random() * 1.2);
    return [x * 1.25, y * 0.9, z];
  });
  const edges: [number, number][] = [];
  nodes.forEach((node, index) => {
    const nearest = nodes
      .map((other, otherIndex) => ({ otherIndex, distance: Math.hypot(node[0] - other[0], node[1] - other[1], node[2] - other[2]) }))
      .filter((item) => item.otherIndex !== index)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 3);
    for (const item of nearest) edges.push([index, item.otherIndex]);
  });
  return fill(count, 37, (rand) => {
    if (rand() < 0.45) {
      const node = nodes[Math.floor(rand() * nodes.length)];
      const offset = onSphere(rand, 0.22 * Math.pow(rand(), 0.6));
      return [node[0] + offset[0], node[1] + offset[1], node[2] + offset[2]];
    }
    const [a, b] = edges[Math.floor(rand() * edges.length)];
    return segmentPoint(rand, nodes[a], nodes[b], 0.025);
  });
}

/* Cube lattice with layered planes: software architecture. */
export function lattice(count: number) {
  const size = 1.9;
  const steps = [-1, -0.33, 0.33, 1];
  return fill(count, 43, (random) => {
    const axis = Math.floor(random() * 3);
    const a = steps[Math.floor(random() * steps.length)] * size;
    const b = steps[Math.floor(random() * steps.length)] * size;
    const t = (random() * 2 - 1) * size;
    const jitter = () => gaussian(random) * 0.018;
    if (random() < 0.12) {
      const layer = steps[Math.floor(random() * steps.length)] * size;
      return [(random() * 2 - 1) * size, layer + jitter(), (random() * 2 - 1) * size];
    }
    const point: [number, number, number] =
      axis === 0 ? [t, a + jitter(), b + jitter()] : axis === 1 ? [a + jitter(), t, b + jitter()] : [a + jitter(), b + jitter(), t];
    return rotate(point, 0.52, 0.72);
  });
}

/* Faceted core inside a shield shell: cybersecurity. */
export function shield(count: number) {
  const top = [0, 2.4, 0];
  const bottom = [0, -2.4, 0];
  const belt = Array.from({ length: 6 }, (_, index) => {
    const angle = (index / 6) * Math.PI * 2;
    return [Math.cos(angle) * 1.45, 0, Math.sin(angle) * 1.45];
  });
  const edges: number[][][] = [];
  belt.forEach((point, index) => {
    edges.push([top, point], [bottom, point], [point, belt[(index + 1) % belt.length]]);
  });
  return fill(count, 53, (random) => {
    const choice = random();
    if (choice < 0.55) {
      const [a, b] = edges[Math.floor(random() * edges.length)];
      return segmentPoint(random, a, b, 0.012);
    }
    if (choice < 0.8) {
      const [x, y, z] = onSphere(random, 3.05);
      return [x, y * 1.05, z];
    }
    return onSphere(random, 0.55 * Math.pow(random(), 0.4));
  });
}
