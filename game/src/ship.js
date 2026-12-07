// Starfall Survey — the ship: Newtonian flight, fuel, hull and docking.
// Thrust accelerates, turning rotates, braking kills velocity, and the ship
// keeps drifting when the engines stop — thrust and drift you can see.

import { CONFIG } from './config.js';

export function createShip(world) {
  return {
    x: world.station.x + 90,
    y: world.station.y - 60,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 4, // nose points away from the station, into the system
    fuel: CONFIG.fuelMax,
    hull: CONFIG.hullMax,
    thrusting: false,
    turning: 0,
    braking: false,
    // A short invulnerability window after a rock hit, so one belt pass
    // cannot eat the whole hull in a single frame.
    hitCooldown: 0,
    docked: false,
  };
}

// One physics step. `input` carries the held keys; `nav` is the mouse-set
// waypoint, used only for the on-screen guide line, never to steer the ship.
export function updateShip(ship, input, dt, world) {
  ship.thrusting = false;
  ship.braking = false;
  ship.turning = 0;
  ship.docked = false;

  if (input.left) {
    ship.angle -= CONFIG.turnRate * dt;
    ship.turning = -1;
  }
  if (input.right) {
    ship.angle += CONFIG.turnRate * dt;
    ship.turning = 1;
  }
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * CONFIG.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * CONFIG.thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - CONFIG.fuelBurnPerSecond * dt);
    ship.thrusting = true;
  }
  if (input.brake) {
    const factor = Math.max(0, 1 - CONFIG.brakeRate * dt);
    ship.vx *= factor;
    ship.vy *= factor;
    ship.braking = true;
  }

  // Gentle drag keeps top speed sane and makes the ship feel flown, not slid.
  const dragFactor = Math.max(0, 1 - CONFIG.drag * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The system has an edge: the ship bounces softly off the rim instead of
  // vanishing into the void.
  const half = CONFIG.worldSize / 2;
  if (ship.x < -half) { ship.x = -half; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > half) { ship.x = half; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < -half) { ship.y = -half; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > half) { ship.y = half; ship.vy = -Math.abs(ship.vy) * 0.5; }

  if (ship.hitCooldown > 0) ship.hitCooldown -= dt;

  // Belt rocks: a hit costs hull and knocks the ship sideways.
  for (const rock of world.belt) {
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < rock.size + CONFIG.shipRadius && ship.hitCooldown <= 0) {
      ship.hull = Math.max(0, ship.hull - CONFIG.asteroidDamage);
      ship.hitCooldown = 1.0;
      const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
      ship.vx += Math.cos(push) * 160;
      ship.vy += Math.sin(push) * 160;
      return 'asteroid';
    }
  }

  // Planets and the star are solid: a slow graze bounces the ship off.
  const bodies = [...world.planets, world.star, world.station];
  for (const body of bodies) {
    const d = Math.hypot(body.x - ship.x, body.y - ship.y);
    const min = body.radius + CONFIG.shipRadius;
    if (d < min && d > 0.01) {
      const push = Math.atan2(ship.y - body.y, ship.x - body.x);
      ship.x = body.x + Math.cos(push) * min;
      ship.y = body.y + Math.sin(push) * min;
      const into = ship.vx * Math.cos(push) + ship.vy * Math.sin(push);
      if (into < 0) {
        ship.vx -= Math.cos(push) * into * 1.6;
        ship.vy -= Math.sin(push) * into * 1.6;
      }
      return 'bounce';
    }
  }

  // Docked at Kestrel Gate: slow, still, close — the tanks refill.
  const dockDistance = Math.hypot(world.station.x - ship.x, world.station.y - ship.y);
  const speedNow = Math.hypot(ship.vx, ship.vy);
  if (dockDistance < CONFIG.dockRange && speedNow < 60) {
    ship.docked = true;
    ship.fuel = Math.min(CONFIG.fuelMax, ship.fuel + CONFIG.refuelRate * dt);
  }

  return null;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
