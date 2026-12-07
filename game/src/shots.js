// Starfall Survey — screenshot staging (`?shot=`).
// A testing hook, not part of play: it puts the game into a fixed, readable
// state so the four screenshots each show the game at its best — title,
// mid-flight, a discovery landing, and the mission complete screen.
// Every shot uses the same seed, so the same link always renders the same
// frame. Nothing here is reachable from normal play.

import { CONFIG } from './config.js';
import { addLog } from './log.js';
import { surveyedCount } from './world.js';

function surveyNamed(game, id) {
  const target = [...game.world.planets, ...game.world.sites].find((t) => t.id === id);
  if (target) target.surveyed = true;
  game.foundCount = surveyedCount(game.world);
}

export function applyShot(game, shot) {
  if (shot === 'start') {
    // The title screen over the live star map. Nothing to stage: the game
    // already opens here.
    return;
  }

  if (shot === 'play') {
    game.state = 'playing';
    game.missionTime = 214; // T+03:34
    game.timeLeft = CONFIG.missionSeconds - 214;
    game.credits = 240;
    // Two planets already surveyed, so the log and the map tell a story.
    surveyNamed(game, 'veyra');
    surveyNamed(game, 'cinder');
    addLog(game.log, 96, 'good', 'Veyra Prime surveyed — Ocean World. +120 credits.');
    addLog(game.log, 96, 'info', 'Liquid oceans under a thin nitrogen sky. Microbial mats ring the equator.');
    addLog(game.log, 187, 'good', 'Cinder surveyed — Volcanic World. +120 credits.');
    addLog(game.log, 187, 'info', 'Lava rivers braid the night side. Silicate ash glows in daylight.');
    addLog(game.log, 214, 'info', 'Course set: Halcyon (garden world). Belt crossing ahead — watch the hull.');
    // Ship mid-flight toward Halcyon, engines burning, nav line drawn.
    const halcyon = game.world.planets.find((p) => p.id === 'halcyon');
    game.navTarget = halcyon;
    game.ship.x = halcyon.x - 420;
    game.ship.y = halcyon.y + 260;
    game.ship.angle = Math.atan2(halcyon.y - game.ship.y, halcyon.x - game.ship.x);
    game.ship.vx = Math.cos(game.ship.angle) * 180;
    game.ship.vy = Math.sin(game.ship.angle) * 180;
    game.ship.thrusting = true;
    game.ship.fuel = 68;
    game.ship.hull = 92;
    return;
  }

  if (shot === 'survey') {
    game.state = 'playing';
    game.missionTime = 301; // T+05:01
    game.timeLeft = CONFIG.missionSeconds - 301;
    game.credits = 480;
    surveyNamed(game, 'veyra');
    surveyNamed(game, 'cinder');
    surveyNamed(game, 'halcyon');
    surveyNamed(game, 'kargath');
    addLog(game.log, 96, 'good', 'Veyra Prime surveyed — Ocean World. +120 credits.');
    addLog(game.log, 187, 'good', 'Cinder surveyed — Volcanic World. +120 credits.');
    addLog(game.log, 244, 'good', 'Halcyon surveyed — Garden World. +120 credits.');
    addLog(game.log, 289, 'good', 'Kargath surveyed — Desert World. +120 credits.');
    addLog(game.log, 301, 'good', 'Signal Echo surveyed — Anomaly. +200 credits. Fuel cache recovered: +40 fuel.');
    // Ship parked in Nyx's scan ring, scan two-thirds done, a discovery
    // banner still up from the anomaly find.
    const nyx = game.world.planets.find((p) => p.id === 'nyx');
    game.ship.x = nyx.x - nyx.radius - 90;
    game.ship.y = nyx.y + 40;
    game.ship.angle = 0;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.fuel = 74;
    game.ship.hull = 88;
    game.scanTarget = nyx;
    game.scanning = CONFIG.scanSeconds * 0.66;
    game.banner = {
      title: 'DISCOVERED: SIGNAL ECHO',
      sub: 'Anomaly · +200 credits · fuel cache recovered',
      color: '#7ee2a8',
      at: game.time - 0.4,
    };
    return;
  }

  if (shot === 'end') {
    // Every site surveyed, ship docked home, mission complete.
    for (const target of [...game.world.planets, ...game.world.sites]) target.surveyed = true;
    game.foundCount = surveyedCount(game.world);
    game.allSurveyed = true;
    game.state = 'complete';
    game.missionTime = 487; // T+08:07
    game.timeLeft = CONFIG.missionSeconds - 487;
    game.credits = 1470;
    game.ship.fuel = 31;
    game.ship.hull = 84;
    game.ship.x = game.world.station.x + 60;
    game.ship.y = game.world.station.y - 40;
    game.score = game.credits
      + Math.floor(game.timeLeft) * CONFIG.timeBonusPerSecond
      + Math.floor(game.ship.hull) * CONFIG.hullBonusPerPoint;
    game.rank = 'A — MASTER CARTOGRAPHER';
    addLog(game.log, 96, 'good', 'Veyra Prime surveyed — Ocean World. +120 credits.');
    addLog(game.log, 244, 'good', 'Halcyon surveyed — Garden World. +120 credits.');
    addLog(game.log, 402, 'good', 'Ancient Monolith surveyed — Anomaly. +350 credits.');
    addLog(game.log, 461, 'good', 'All sites surveyed! Return to Kestrel Gate and dock to finish.');
    addLog(game.log, 487, 'good', `Mission complete! Final score ${game.score} (${game.rank}).`);
    return;
  }
}
