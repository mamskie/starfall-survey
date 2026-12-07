// Starfall Survey — the world: one star system, built from a seed.
// Planets orbit the star, an asteroid belt circles between Nyx and Ferrum,
// three anomalies and one derelict sit at fixed points, and Kestrel Gate —
// the home station — waits at the rim for the ship to come back to.

import { CONFIG, PLANETS, SITES } from './config.js';
import { mulberry32, range } from './random.js';

export function buildWorld(seed) {
  const rng = mulberry32(seed);
  const half = CONFIG.worldSize / 2;

  const planets = PLANETS.map((def) => ({
    ...def,
    angle: def.startAngle,
    x: Math.cos(def.startAngle) * def.orbitRadius,
    y: Math.sin(def.startAngle) * def.orbitRadius,
    surveyed: false,
    // A few surface marks per planet so each one reads as a place, not a disc.
    marks: Array.from({ length: 4 }, () => ({
      a: range(rng, 0, Math.PI * 2),
      r: range(rng, 0.25, 0.8),
      size: range(rng, 0.08, 0.2),
    })),
  }));

  const sites = SITES.map((def) => ({ ...def, surveyed: false }));

  // The belt: a ring of drifting rocks between the Nyx and Ferrum orbits.
  // They are hazards to fly through and the reason the hull figure matters.
  const belt = [];
  const beltCount = 90;
  for (let i = 0; i < beltCount; i++) {
    const angle = range(rng, 0, Math.PI * 2);
    const radius = range(rng, 1830, 1960);
    belt.push({
      angle,
      radius,
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      spin: range(rng, -1.2, 1.2),
      size: range(rng, 6, 16),
      speed: range(rng, 0.004, 0.009) * (rng() > 0.5 ? 1 : -1),
      seed: range(rng, 0, Math.PI * 2),
    });
  }

  // Background stars and nebula blobs, drawn once per frame from this list.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: range(rng, -half, half),
      y: range(rng, -half, half),
      size: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0, Math.PI * 2),
      warm: rng() > 0.75,
    });
  }
  const nebulae = [];
  const nebulaColors = ['#1d3a6e', '#4a235a', '#14524a', '#5a2c1e'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: range(rng, -half, half),
      y: range(rng, -half, half),
      radius: range(rng, 420, 900),
      color: nebulaColors[i % nebulaColors.length],
    });
  }

  return {
    seed,
    time: 0,
    star: { x: 0, y: 0, radius: CONFIG.starRadius },
    station: { name: 'Kestrel Gate', x: -half + 320, y: half - 320, radius: 46 },
    planets,
    sites,
    belt,
    stars,
    nebulae,
  };
}

// Advance the orbits and the belt by dt seconds.
export function updateWorld(world, dt) {
  world.time += dt;
  for (const planet of world.planets) {
    planet.angle += planet.orbitSpeed * dt;
    planet.x = Math.cos(planet.angle) * planet.orbitRadius;
    planet.y = Math.sin(planet.angle) * planet.orbitRadius;
  }
  for (const rock of world.belt) {
    rock.angle += rock.speed * dt;
    rock.x = Math.cos(rock.angle) * rock.radius;
    rock.y = Math.sin(rock.angle) * rock.radius;
  }
}

// Every surveyable body in the system, planets first, then sites.
export function surveyTargets(world) {
  return [...world.planets, ...world.sites];
}

export function surveyedCount(world) {
  return surveyTargets(world).filter((t) => t.surveyed).length;
}

export function totalTargets(world) {
  return surveyTargets(world).length;
}

export function allSurveyed(world) {
  return surveyedCount(world) === totalTargets(world);
}

export function nearestTarget(world, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const target of surveyTargets(world)) {
    const d = Math.hypot(target.x - x, target.y - y);
    if (d < bestDistance) {
      bestDistance = d;
      best = target;
    }
  }
  return { target: best, distance: bestDistance };
}

export function distanceTo(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
