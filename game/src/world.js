// The valley the lantern plane flies through: rings, runway, trees, clouds.
// Everything is placed by distance along the course (z, in metres) so the
// renderer can project it with one simple perspective divide.

export const COURSE_LENGTH = 5200;
export const RUNWAY_Z = 4700;
export const RUNWAY_LENGTH = 520;

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function buildRings() {
  const rings = [];
  const random = seeded(20261220);
  for (let i = 0; i < 12; i++) {
    rings.push({
      z: 420 + i * 360,
      x: Math.round((random() - 0.5) * 150),
      y: 95 + Math.round(random() * 130),
      radius: 34,
      taken: false,
      missed: false,
    });
  }
  return rings;
}

export function buildTrees() {
  const trees = [];
  const random = seeded(7311);
  for (let i = 0; i < 260; i++) {
    const side = random() < 0.5 ? -1 : 1;
    trees.push({
      z: 60 + random() * (COURSE_LENGTH - 120),
      x: side * (55 + random() * 260),
      size: 7 + random() * 9,
      hue: random(),
    });
  }
  return trees.sort((a, b) => b.z - a.z);
}

export function buildClouds() {
  const clouds = [];
  const random = seeded(9917);
  for (let i = 0; i < 46; i++) {
    clouds.push({
      z: 200 + random() * COURSE_LENGTH,
      x: (random() - 0.5) * 900,
      y: 240 + random() * 220,
      size: 60 + random() * 130,
      drift: 1.5 + random() * 3,
    });
  }
  return clouds.sort((a, b) => b.z - a.z);
}

export function buildLanterns() {
  // Paper lanterns strung along both banks of the river, lit for dusk.
  const lanterns = [];
  for (let z = 180; z < RUNWAY_Z; z += 150) {
    lanterns.push({ z, x: -72 - Math.sin(z / 420) * 26, y: 16 });
    lanterns.push({ z: z + 70, x: 72 + Math.cos(z / 460) * 26, y: 16 });
  }
  return lanterns;
}

export function riverCentreX(z) {
  return Math.sin(z / 620) * 95 + Math.sin(z / 210) * 22;
}

export function groundHeightAt(x, z) {
  // The valley floor is flat near the river and rises into the shoulders.
  const shoulder = Math.max(0, Math.abs(x) - 190) * 0.55;
  const ripple = Math.sin(z / 300 + x / 140) * 4;
  return shoulder + ripple;
}
