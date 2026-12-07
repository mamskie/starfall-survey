// Starfall Survey — the game: state, surveying, scoring, win and loss.
// States: title → playing ⇄ paused → complete / lost / timeout.
// The objective: survey all seven planets and all four sites, then dock at
// Kestrel Gate before the mission clock runs out. Fuel, hull and time make
// every route a decision; discoveries change the next move.

import { CONFIG } from './config.js';
import { buildWorld, updateWorld, surveyTargets, surveyedCount, totalTargets, allSurveyed, nearestTarget } from './world.js';
import { createShip, updateShip } from './ship.js';
import { createLog, addLog } from './log.js';
import {
  createAudio, unlockAudio, playDiscovery, playWarning, playClick,
  playDock, playScanTick, setThrustSound, toggleMute,
} from './audio.js';
import { createRenderer, render } from './render.js';
import { consumePress, consumeClick } from './input.js';
import { applyShot } from './shots.js';

export function createGame(canvas, input, seed) {
  const world = buildWorld(seed);
  const game = {
    renderer: createRenderer(canvas),
    input,
    world,
    ship: createShip(world),
    log: createLog(),
    audio: createAudio(),
    state: 'title', // title | playing | paused | complete | lost | timeout
    time: 0, // seconds since the page loaded (drives animation)
    missionTime: 0, // seconds since launch
    timeLeft: CONFIG.missionSeconds,
    credits: 0,
    score: 0,
    rank: '—',
    navTarget: null,
    scanTarget: null, // surveyable body currently in scan range
    scanning: 0, // seconds of scan held so far
    banner: null, // { title, sub, color, at }
    allSurveyed: false,
    foundCount: 0,
    totalTargets: totalTargets(world),
    scanButton: null,
    seed,
  };
  addLog(game.log, 0, 'info', 'Expedition Kestrel-9: survey ship SS Kestrel ready at Kestrel Gate.');
  addLog(game.log, 0, 'info', 'Brief: 7 planets, 1 derelict, 3 anomalies. Dock home before T+10:00.');
  return game;
}

function showBanner(game, title, sub, color) {
  game.banner = { title, sub: sub || '', color: color || '#fde68a', at: game.time };
}

function startMission(game) {
  game.state = 'playing';
  game.missionTime = 0;
  game.timeLeft = CONFIG.missionSeconds;
  unlockAudio(game.audio);
  playClick(game.audio);
  addLog(game.log, 0, 'info', 'Launch! Engines warm. The Kestrel system is open.');
  showBanner(game, 'EXPEDITION UNDERWAY', 'Survey every world — then come home.', '#7dd3fc');
}

function restartMission(game) {
  const fresh = createGame(game.renderer.canvas, game.input, game.seed);
  // Keep the same renderer object so the canvas is not re-created.
  const renderer = game.renderer;
  Object.assign(game, fresh, { renderer });
  game.state = 'playing';
  game.missionTime = 0;
  addLog(game.log, 0, 'info', 'Expedition restarted. The system is waiting.');
  showBanner(game, 'EXPEDITION RESTARTED', 'Survey every world — then come home.', '#7dd3fc');
}

function finishMission(game, won, timedOut) {
  game.state = won ? 'complete' : timedOut ? 'timeout' : 'lost';
  setThrustSound(game.audio, false);
  const timeBonus = won ? Math.floor(game.timeLeft) * CONFIG.timeBonusPerSecond : 0;
  const hullBonus = won ? Math.floor(game.ship.hull) * CONFIG.hullBonusPerPoint : 0;
  game.score = game.credits + timeBonus + hullBonus;
  if (won) {
    game.rank = game.score >= 2600 ? 'S — LEGENDARY SURVEYOR'
      : game.score >= 2100 ? 'A — MASTER CARTOGRAPHER'
      : game.score >= 1600 ? 'B — SEASONED EXPLORER'
      : 'C — ROOKIE SURVEYOR';
    playDiscovery(game.audio);
    addLog(game.log, game.missionTime, 'good', `Mission complete! Final score ${game.score} (${game.rank}).`);
  } else {
    playWarning(game.audio);
    addLog(game.log, game.missionTime, 'warn', timedOut ? 'Mission clock expired.' : 'Hull integrity lost.');
  }
}

// A survey completes: log it, pay credits, and apply the anomaly's bonus.
function completeSurvey(game, target) {
  target.surveyed = true;
  game.foundCount = surveyedCount(game.world);
  game.ship.fuel = Math.max(0, game.ship.fuel - CONFIG.fuelPerSurvey);
  let credits = target.kind === 'Anomaly' ? CONFIG.creditsPerAnomaly
    : target.kind === 'Derelict Freighter' ? CONFIG.creditsPerSalvage
    : CONFIG.creditsPerPlanet;
  let bonusText = '';

  if (target.bonus === 'fuel') {
    game.ship.fuel = Math.min(CONFIG.fuelMax, game.ship.fuel + 40);
    bonusText = ' Fuel cache recovered: +40 fuel.';
  } else if (target.bonus === 'chart') {
    game.timeLeft = Math.min(CONFIG.missionSeconds, game.timeLeft + 90);
    bonusText = ' Faster route charted: +90 seconds on the clock.';
  } else if (target.bonus === 'credits') {
    credits += 150;
    bonusText = ' The Monolith answers with data worth +150 credits.';
  } else if (target.bonus === 'salvage') {
    bonusText = ' Salvage stowed in the hold.';
  }

  game.credits += credits;
  playDiscovery(game.audio);
  addLog(game.log, game.missionTime, 'good', `${target.name} surveyed — ${target.kind}. +${credits} credits.${bonusText}`);
  addLog(game.log, game.missionTime, 'info', target.finding);
  showBanner(game, `DISCOVERED: ${target.name.toUpperCase()}`, `${target.kind} · +${credits} credits`, '#7ee2a8');

  if (allSurveyed(game.world)) {
    game.allSurveyed = true;
    addLog(game.log, game.missionTime, 'good', 'All sites surveyed! Return to Kestrel Gate and dock to finish.');
    showBanner(game, 'SYSTEM FULLY SURVEYED', 'Return to Kestrel Gate and dock.', '#fde68a');
    playDiscovery(game.audio);
  }
}

function updatePlaying(game, dt) {
  const input = game.input;
  const ship = game.ship;

  game.missionTime += dt;
  game.timeLeft = Math.max(0, CONFIG.missionSeconds - game.missionTime);

  const collision = updateShip(ship, input, dt, game.world);
  if (collision === 'asteroid') {
    playWarning(game.audio);
    addLog(game.log, game.missionTime, 'warn', `Asteroid strike! Hull ${Math.ceil(ship.hull)}%. Steer clear of the belt.`);
  }
  setThrustSound(game.audio, ship.thrusting);

  // Docking refuels and, once everything is surveyed, ends the mission.
  if (ship.docked) {
    if (game.allSurveyed) {
      finishMission(game, true, false);
      return;
    }
    if (!game.dockNoted) {
      game.dockNoted = true;
      playDock(game.audio);
      addLog(game.log, game.missionTime, 'info', 'Docked at Kestrel Gate — tanks refilling.');
    }
  } else {
    game.dockNoted = false;
  }

  // The nearest surveyable body inside scan range is the scan target.
  const { target, distance } = nearestTarget(game.world, ship.x, ship.y);
  game.scanTarget = target && distance < CONFIG.scanRange + (target.radius || 0) && !target.surveyed ? target : null;

  // Scanning: hold E or hold the SCAN button.
  const scanHeld = input.scan || game.scanButtonHeld;
  if (game.scanTarget && scanHeld) {
    game.scanning += dt;
    if (Math.floor(game.scanning * 4) !== Math.floor((game.scanning - dt) * 4)) playScanTick(game.audio);
    if (game.scanning >= CONFIG.scanSeconds) {
      completeSurvey(game, game.scanTarget);
      game.scanning = 0;
    }
  } else {
    game.scanning = 0;
  }

  // Mouse: a click on the SCAN button starts a scan; anywhere else on the
  // map sets the nav waypoint to the nearest body within 120 world units.
  const click = consumeClick(input);
  if (click) handleClick(game, click);

  // Lose conditions.
  if (ship.hull <= 0) {
    finishMission(game, false, false);
    return;
  }
  if (ship.fuel <= 0 && !ship.docked) {
    // Out of fuel is not instant death: the ship drifts, and the clock still
    // runs. But with no thrust and no dock, the mission is over.
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed < 5) {
      addLog(game.log, game.missionTime, 'warn', 'Fuel exhausted — the Kestrel drifts, dark and silent.');
      finishMission(game, false, false);
      return;
    }
  }
  if (game.timeLeft <= 0) {
    finishMission(game, false, true);
  }
}

function handleClick(game, click) {
  const { ctx } = game.renderer;
  void ctx;
  const width = game.renderer.width;
  const height = game.renderer.height;

  // SCAN button first (it is drawn bottom-centre while playing).
  if (game.scanButton && game.state === 'playing') {
    const b = game.scanButton;
    if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
      if (game.scanTarget && !game.scanTarget.surveyed) {
        game.scanButtonHeld = true;
        // A click holds the scan for one press; holding E scans continuously.
        game.scanning += CONFIG.scanSeconds;
        if (game.scanning >= CONFIG.scanSeconds) {
          completeSurvey(game, game.scanTarget);
          game.scanning = 0;
        }
        game.scanButtonHeld = false;
      }
      return;
    }
  }

  // Otherwise: pick the nearest surveyable body to the clicked world point.
  const camX = game.ship.x - width / 2;
  const camY = game.ship.y - height / 2;
  const wx = camX + click.x;
  const wy = camY + click.y;
  let best = null;
  let bestD = 130;
  for (const target of surveyTargets(game.world)) {
    const d = Math.hypot(target.x - wx, target.y - wy);
    if (d < bestD) {
      bestD = d;
      best = target;
    }
  }
  if (best) {
    game.navTarget = best;
    playClick(game.audio);
    addLog(game.log, game.missionTime, 'info', `Course set: ${best.name} (${Math.round(bestD)} km off the click).`);
  } else {
    // Clicking empty space clears the waypoint.
    game.navTarget = null;
  }
}

function update(game, dt) {
  game.time += dt;
  const input = game.input;

  if (consumePress(input, 'KeyM')) {
    const muted = toggleMute(game.audio);
    addLog(game.log, game.missionTime, 'info', muted ? 'Sound muted.' : 'Sound on.');
  }

  if (game.state === 'title') {
    updateWorld(game.world, dt * 0.2); // the system drifts slowly behind the title
    if (consumePress(input, 'Enter') || consumePress(input, 'Space') || consumeClick(input)) {
      startMission(game);
    }
    return;
  }

  if (game.state === 'playing') {
    if (consumePress(input, 'KeyP') || consumePress(input, 'Escape')) {
      game.state = 'paused';
      setThrustSound(game.audio, false);
      playClick(game.audio);
      return;
    }
    if (consumePress(input, 'KeyR')) {
      restartMission(game);
      return;
    }
    updateWorld(game.world, dt);
    updatePlaying(game, dt);
    return;
  }

  if (game.state === 'paused') {
    if (consumePress(input, 'KeyP') || consumePress(input, 'Escape')) {
      game.state = 'playing';
      playClick(game.audio);
    }
    if (consumePress(input, 'KeyR')) restartMission(game);
    return;
  }

  // complete / lost / timeout: R or a click flies again.
  if (consumePress(input, 'KeyR') || consumePress(input, 'Enter') || consumeClick(input)) {
    restartMission(game);
  }
}

export function runGame(canvas, input, seed) {
  const game = createGame(canvas, input, seed);
  // The `?shot=` parameter stages a deterministic scene for screenshots;
  // it is a testing hook, not part of play.
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) applyShot(game, shot);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(game, dt);
    render(game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return game;
}
