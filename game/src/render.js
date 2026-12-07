// Starfall Survey — the renderer: one canvas, everything drawn in code.
// Space, nebulae, the star, orbiting planets, the belt, the ship, the HUD
// (fuel, hull, credits, clock), the discovery log, the minimap and every
// screen. No images are loaded: the art is shapes, gradients and text.

import { CONFIG, PALETTE } from './config.js';
import { shipSpeed } from './ship.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { canvas, ctx, width: CONFIG.canvasWidth, height: CONFIG.canvasHeight };
}

// World -> screen: the camera sits on the ship and the view is centred.
function cameraFor(game) {
  return { x: game.ship.x - game.renderer.width / 2, y: game.ship.y - game.renderer.height / 2 };
}

export function render(game) {
  const { ctx, width, height } = game.renderer;
  const world = game.world;
  const ship = game.ship;

  // Deep-space backdrop.
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, PALETTE.spaceTop);
  bg.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const cam = cameraFor(game);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  drawNebulae(ctx, world, cam);
  drawStars(ctx, world, cam, width, height);
  drawOrbits(ctx, world);
  drawStar(ctx, world);
  drawBelt(ctx, world);
  drawStation(ctx, world);
  drawTargets(ctx, world, game);
  drawNavLine(ctx, game, cam);
  drawShip(ctx, ship, game.time);
  ctx.restore();

  drawHud(ctx, game, width, height);
  drawLogPanel(ctx, game, width, height);
  drawMinimap(ctx, game, width, height);
  drawBanner(ctx, game, width, height);

  if (game.state === 'title') drawTitle(ctx, game, width, height);
  if (game.state === 'paused') drawPaused(ctx, width, height);
  if (game.state === 'complete') drawEndScreen(ctx, game, width, height, true);
  if (game.state === 'lost') drawEndScreen(ctx, game, width, height, false);
  if (game.state === 'timeout') drawEndScreen(ctx, game, width, height, false, true);
}

function drawNebulae(ctx, world, cam) {
  ctx.save();
  for (const neb of world.nebulae) {
    if (Math.abs(neb.x - cam.x - 640) > neb.radius + 900) continue;
    const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.radius);
    g.addColorStop(0, neb.color + '55');
    g.addColorStop(1, neb.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(neb.x, neb.y, neb.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStars(ctx, world, cam, width, height) {
  ctx.save();
  for (const star of world.stars) {
    const sx = star.x - cam.x;
    const sy = star.y - cam.y;
    if (sx < -4 || sx > width + 4 || sy < -4 || sy > height + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(world.time * 1.6 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = star.warm ? '#ffe9b8' : '#dbeafe';
    ctx.beginPath();
    ctx.arc(sx, sy, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawOrbits(ctx, world) {
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 197, 255, 0.13)';
  ctx.lineWidth = 1;
  for (const planet of world.planets) {
    ctx.beginPath();
    ctx.arc(0, 0, planet.orbitRadius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(148, 197, 255, 0.07)';
  ctx.beginPath();
  ctx.arc(0, 0, 1895, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawStar(ctx, world) {
  const star = world.star;
  ctx.save();
  const glow = ctx.createRadialGradient(star.x, star.y, star.radius * 0.4, star.x, star.y, star.radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 157, 60, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 157, 60, 0.14)');
  glow.addColorStop(1, 'rgba(255, 157, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(
    star.x - star.radius * 0.25, star.y - star.radius * 0.25, 10,
    star.x, star.y, star.radius,
  );
  core.addColorStop(0, '#fff3c4');
  core.addColorStop(0.55, PALETTE.starCore);
  core.addColorStop(1, '#e07b1f');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(219, 234, 254, 0.9)';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KESTREL  ·  G-type star', star.x, star.y + star.radius + 22);
  ctx.restore();
}

function drawBelt(ctx, world) {
  ctx.save();
  for (const rock of world.belt) {
    ctx.fillStyle = '#8b93a7';
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(rock.x - rock.size * 0.3, rock.y - rock.size * 0.3, rock.size * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStation(ctx, world) {
  const s = world.station;
  ctx.save();
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(125, 211, 252, 0.16)';
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
  ctx.fill();
  // Docking arms.
  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + world.time * 0.15;
    ctx.beginPath();
    ctx.moveTo(s.x + Math.cos(a) * s.radius, s.y + Math.sin(a) * s.radius);
    ctx.lineTo(s.x + Math.cos(a) * (s.radius + 18), s.y + Math.sin(a) * (s.radius + 18));
    ctx.stroke();
  }
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(s.x, s.y, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#bae6fd';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KESTREL GATE — home · refuel', s.x, s.y + s.radius + 24);
  ctx.restore();
}

function drawTargets(ctx, world, game) {
  ctx.save();
  ctx.textAlign = 'center';
  for (const planet of world.planets) {
    drawPlanet(ctx, planet, world.time);
    drawTargetLabel(ctx, planet, game);
  }
  for (const site of world.sites) drawSite(ctx, site, world.time, game);
  ctx.restore();
}

function drawPlanet(ctx, planet, time) {
  const pulse = planet.surveyed ? 0 : 0.5 + 0.5 * Math.sin(time * 2.2);
  if (!planet.surveyed) {
    ctx.strokeStyle = `rgba(125, 211, 252, ${0.25 + pulse * 0.35})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const g = ctx.createRadialGradient(
    planet.x - planet.radius * 0.35, planet.y - planet.radius * 0.35, planet.radius * 0.1,
    planet.x, planet.y, planet.radius,
  );
  g.addColorStop(0, planet.color);
  g.addColorStop(1, planet.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface marks so each planet reads as a place.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (const mark of planet.marks) {
    ctx.beginPath();
    ctx.arc(
      planet.x + Math.cos(mark.a) * planet.radius * mark.r,
      planet.y + Math.sin(mark.a) * planet.radius * mark.r,
      planet.radius * mark.size, 0, Math.PI * 2,
    );
    ctx.fill();
  }
  // Gas giant bands.
  if (planet.id === 'zephyra') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 5;
    for (const dy of [-28, -6, 18, 40]) {
      ctx.beginPath();
      ctx.ellipse(planet.x, planet.y + dy, planet.radius * 0.92, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (planet.surveyed) {
    ctx.fillStyle = PALETTE.green;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('✓ SURVEYED', planet.x, planet.y - planet.radius - 30);
  }
}

function drawTargetLabel(ctx, planet, game) {
  const surveyed = planet.surveyed;
  ctx.fillStyle = surveyed ? '#9ec5fe' : '#e0f2fe';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(planet.name.toUpperCase(), planet.x, planet.y + planet.radius + 20);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(planet.kind, planet.x, planet.y + planet.radius + 36);
  if (game.navTarget === planet) {
    ctx.fillStyle = PALETTE.amber;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('◈ NAV TARGET', planet.x, planet.y + planet.radius + 52);
  }
}

function drawSite(ctx, site, time, game) {
  const pulse = site.surveyed ? 0 : 0.5 + 0.5 * Math.sin(time * 2.6 + 1);
  ctx.save();
  if (!site.surveyed) {
    ctx.strokeStyle = `rgba(125, 249, 255, ${0.3 + pulse * 0.4})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (site.kind === 'Anomaly') {
    // A diamond marker for anomalies: they are not planets, they are questions.
    ctx.translate(site.x, site.y);
    ctx.rotate(time * 0.4);
    ctx.fillStyle = site.color;
    ctx.beginPath();
    ctx.moveTo(0, -site.radius);
    ctx.lineTo(site.radius * 0.7, 0);
    ctx.lineTo(0, site.radius);
    ctx.lineTo(-site.radius * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.arc(0, 0, site.radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(-time * 0.4);
  } else {
    // The derelict: a broken hull, drawn as a tilted rectangle with a gap.
    ctx.translate(site.x, site.y);
    ctx.rotate(-0.5);
    ctx.fillStyle = site.color;
    ctx.fillRect(-26, -8, 20, 16);
    ctx.fillRect(6, -8, 20, 16);
    ctx.fillStyle = '#5b6472';
    ctx.fillRect(-6, -5, 12, 10);
    ctx.rotate(0.5);
  }
  ctx.restore();
  ctx.fillStyle = site.surveyed ? '#9ec5fe' : '#e0f2fe';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(site.name.toUpperCase(), site.x, site.y + site.radius + 20);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(site.kind, site.x, site.y + site.radius + 36);
  if (site.surveyed) {
    ctx.fillStyle = PALETTE.green;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('✓ SURVEYED', site.x, site.y - site.radius - 26);
  }
  if (game.navTarget === site) {
    ctx.fillStyle = PALETTE.amber;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('◈ NAV TARGET', site.x, site.y + site.radius + 52);
  }
}

function drawNavLine(ctx, game, cam) {
  if (!game.navTarget) return;
  const ship = game.ship;
  const target = game.navTarget;
  ctx.save();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Distance readout at the line's middle, in world units.
  const mx = (ship.x + target.x) / 2;
  const my = (ship.y + target.y) / 2;
  const dist = Math.round(Math.hypot(target.x - ship.x, target.y - ship.y));
  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${dist} km`, mx, my - 10);
  ctx.restore();
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  // Thruster flame, flickering while the engines burn.
  if (ship.thrusting) {
    const flick = 26 + Math.random() * 14;
    const flame = ctx.createLinearGradient(0, 0, -flick - 18, 0);
    flame.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 140, 50, 0.75)');
    flame.addColorStop(1, 'rgba(255, 140, 50, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-10, 7);
    ctx.lineTo(-flick - 18, 0);
    ctx.lineTo(-10, -7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.rotate(ship.angle);
  // The survey ship: a dart hull with a cyan canopy, a silhouette you know.
  ctx.fillStyle = '#e8edf5';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.ellipse(4, 0, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-12, -11);
  ctx.lineTo(-16, -16);
  ctx.moveTo(-12, 11);
  ctx.lineTo(-16, 16);
  ctx.stroke();
  ctx.restore();
  // Hit flash ring.
  if (ship.hitCooldown > 0.6) {
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// ---- HUD ----

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, fraction, color, label, valueText) {
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w * Math.min(1, fraction)), h, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 6);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w, y - 6);
}

function drawHud(ctx, game, width, height) {
  const ship = game.ship;
  const world = game.world;
  ctx.save();

  // Top-left: ship status — fuel, hull, credits, discoveries.
  panel(ctx, 14, 12, 300, 128);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SS KESTREL  ·  SURVEY SHIP', 26, 34);
  const fuelColor = ship.fuel < 25 ? PALETTE.red : ship.fuel < 50 ? PALETTE.amber : PALETTE.accent;
  bar(ctx, 26, 52, 276, 10, ship.fuel / CONFIG.fuelMax, fuelColor, 'FUEL', `${Math.ceil(ship.fuel)}%`);
  const hullColor = ship.hull < 30 ? PALETTE.red : ship.hull < 60 ? PALETTE.amber : PALETTE.green;
  bar(ctx, 26, 82, 276, 10, ship.hull / CONFIG.hullMax, hullColor, 'HULL', `${Math.ceil(ship.hull)}%`);
  ctx.fillStyle = PALETTE.amber;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`◈ ${game.credits} credits`, 26, 116);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  const found = game.foundCount;
  ctx.fillText(`SURVEYED ${found}/${game.totalTargets}`, 302, 116);

  // Top-centre: mission clock and objective.
  const remaining = Math.max(0, game.timeLeft);
  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(Math.floor(remaining % 60)).padStart(2, '0');
  panel(ctx, width / 2 - 190, 12, 380, 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = remaining < 60 ? PALETTE.red : PALETTE.hudText;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(`MISSION CLOCK  ${mm}:${ss}`, width / 2, 36);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px system-ui, sans-serif';
  const objective = game.allSurveyed
    ? 'All sites surveyed — return to Kestrel Gate!'
    : `Survey every planet and anomaly, then dock home.`;
  ctx.fillText(objective, width / 2, 56);

  // Bottom-left: flight readout.
  panel(ctx, 14, height - 92, 300, 78);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(`VELOCITY  ${Math.round(shipSpeed(ship))} m/s`, 26, height - 66);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px system-ui, sans-serif';
  if (game.navTarget) {
    const d = Math.round(Math.hypot(game.navTarget.x - ship.x, game.navTarget.y - ship.y));
    ctx.fillText(`NAV → ${game.navTarget.name}  ·  ${d} km`, 26, height - 44);
  } else {
    ctx.fillText('NAV → click a planet or site to set a course', 26, height - 44);
  }
  ctx.fillText('W thrust · A/D turn · S brake · E scan · P pause', 26, height - 24);

  // Bottom-centre: the SCAN button (mouse) and scan progress.
  const scanReady = game.scanTarget && !game.scanTarget.surveyed;
  const bx = width / 2 - 90;
  const by = height - 64;
  ctx.fillStyle = scanReady ? '#0e7490' : 'rgba(255,255,255,0.08)';
  ctx.strokeStyle = scanReady ? '#67e8f9' : 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, 180, 44, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = scanReady ? '#ecfeff' : PALETTE.hudDim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(scanReady ? `SCAN  ${game.scanTarget.name.toUpperCase()}` : 'SCAN  —  (no target in range)', width / 2, by + 19);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('hold E or click', width / 2, by + 35);
  game.scanButton = { x: bx, y: by, w: 180, h: 44 };
  if (game.scanning > 0) {
    ctx.fillStyle = 'rgba(125, 211, 252, 0.25)';
    ctx.fillRect(bx, by - 8, 180, 5);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(bx, by - 8, 180 * (game.scanning / CONFIG.scanSeconds), 5);
  }

  ctx.restore();
}

function drawLogPanel(ctx, game, width, height) {
  const panelW = 320;
  const panelH = 258;
  const x = width - panelW - 14;
  const y = 12;
  ctx.save();
  panel(ctx, x, y, panelW, panelH);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 14, y + 22);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${game.foundCount} found`, x + panelW - 14, y + 22);
  ctx.textAlign = 'left';
  ctx.font = '12px system-ui, sans-serif';
  let lineY = y + 44;
  // The last five entries, two lines each at most, so the log never spills
  // past its own panel.
  const entries = game.log.entries.slice(-5);
  if (entries.length === 0) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('No discoveries yet. Fly to a planet', x + 14, lineY);
    ctx.fillText('and hold E inside its scan ring.', x + 14, lineY + 17);
  }
  for (const entry of entries) {
    const color = entry.kind === 'good' ? PALETTE.logGood : entry.kind === 'warn' ? PALETTE.logWarn : PALETTE.logInfo;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText(entry.stamp, x + 14, lineY);
    ctx.fillStyle = color;
    const wrapped = wrapText(ctx, entry.text, panelW - 74);
    ctx.fillText(wrapped[0] || '', x + 64, lineY);
    lineY += 17;
    if (wrapped[1]) {
      ctx.fillText(wrapped[1], x + 64, lineY);
      lineY += 17;
    }
    lineY += 4;
  }
  ctx.restore();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function drawMinimap(ctx, game, width, height) {
  const size = 190;
  const x = width - size - 14;
  const y = height - size - 14;
  const half = CONFIG.worldSize / 2;
  const scale = size / CONFIG.worldSize;
  ctx.save();
  panel(ctx, x, y, size, size);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STAR MAP', x + 10, y + 16);
  const toMap = (wx, wy) => [x + (wx + half) * scale, y + 8 + (wy + half) * scale];
  // Star.
  const [sx, sy] = toMap(0, 0);
  ctx.fillStyle = PALETTE.starCore;
  ctx.beginPath();
  ctx.arc(sx, sy, 4, 0, Math.PI * 2);
  ctx.fill();
  // Belt ring.
  ctx.strokeStyle = 'rgba(139, 147, 167, 0.5)';
  ctx.beginPath();
  ctx.arc(sx, sy, 1895 * scale, 0, Math.PI * 2);
  ctx.stroke();
  // Planets and sites.
  for (const planet of game.world.planets) {
    const [px, py] = toMap(planet.x, planet.y);
    ctx.fillStyle = planet.surveyed ? PALETTE.green : planet.color;
    ctx.beginPath();
    ctx.arc(px, py, planet.surveyed ? 3 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const site of game.world.sites) {
    const [px, py] = toMap(site.x, site.y);
    ctx.fillStyle = site.surveyed ? PALETTE.green : '#7df9ff';
    ctx.fillRect(px - 3, py - 3, 6, 6);
  }
  // Station.
  const [stx, sty] = toMap(game.world.station.x, game.world.station.y);
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(stx - 4, sty - 4, 8, 8);
  // Ship.
  const [shx, shy] = toMap(game.ship.x, game.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(shx, shy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.arc(shx, shy, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBanner(ctx, game, width) {
  if (!game.banner) return;
  const age = game.time - game.banner.at;
  if (age > 3.2) return;
  const alpha = age > 2.6 ? Math.max(0, 1 - (age - 2.6) / 0.6) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.fillStyle = game.banner.color || '#fde68a';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 12;
  ctx.fillText(game.banner.title, width / 2, 178);
  ctx.shadowBlur = 0;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText(game.banner.sub || '', width / 2, 202);
  ctx.restore();
}

// ---- Screens ----

function drawTitle(ctx, game, width, height) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 5, 16, 0.62)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('M A K E . F U N   ·   E X P E D I T I O N   K E S T R E L - 9', width / 2, 118);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(CONFIG.title, width / 2, 190);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '400 20px system-ui, sans-serif';
  ctx.fillText(CONFIG.subtitle, width / 2, 224);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '15px system-ui, sans-serif';
  const brief = [
    'Seven planets, one derelict freighter and three anomalies wait in the Kestrel system.',
    'Survey them all, watch your fuel, dodge the belt — and bring the ship home before the clock runs out.',
    'Every discovery is written into the log. Every route is a decision.',
  ];
  let y = 268;
  for (const line of brief) {
    ctx.fillText(line, width / 2, y);
    y += 26;
  }
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('W / ↑ thrust      A / D turn      S brake      E scan      click a planet to set a course', width / 2, 372);
  ctx.fillText('Dock at Kestrel Gate to refuel  ·  P pause  ·  M mute  ·  R restart', width / 2, 396);
  const pulse = 0.6 + 0.4 * Math.sin(game.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#fde68a';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', width / 2, 470);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('An original game — no network, no downloads, everything on this page.', width / 2, 512);
  ctx.restore();
}

function drawPaused(ctx, width, height) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 5, 16, 0.66)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillText('PAUSED', width / 2, height / 2 - 10);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Press P to resume · R to restart the expedition', width / 2, height / 2 + 28);
  ctx.restore();
}

function drawEndScreen(ctx, game, width, height, won, timedOut) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 5, 16, 0.72)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  const title = won ? 'MISSION COMPLETE' : timedOut ? 'MISSION WINDOW CLOSED' : 'SHIP LOST';
  ctx.fillStyle = won ? '#4ade80' : '#f87171';
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.fillText(title, width / 2, 168);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '17px system-ui, sans-serif';
  if (won) {
    ctx.fillText('Every planet and anomaly surveyed — and the Kestrel came home.', width / 2, 200);
    ctx.fillText('The expedition is a success.', width / 2, 224);
  } else if (timedOut) {
    ctx.fillText('The clock ran out before the ship docked.', width / 2, 200);
    ctx.fillText('The system keeps its secrets — for now.', width / 2, 224);
  } else {
    ctx.fillText('The hull gave out in the dark.', width / 2, 200);
    ctx.fillText('The expedition ends here, but the log survives.', width / 2, 224);
  }
  // Score card.
  panel(ctx, width / 2 - 260, 240, 520, 210);
  const rows = [
    ['Survey credits', `${game.credits}`],
    ['Discoveries', `${game.foundCount} / ${game.totalTargets}`],
    ['Time remaining', won ? `${Math.floor(game.timeLeft / 60)}:${String(Math.floor(game.timeLeft % 60)).padStart(2, '0')}` : '—'],
    ['Hull remaining', `${Math.ceil(game.ship.hull)}%`],
    ['FINAL SCORE', `${game.score}`],
  ];
  let y = 278;
  for (const [label, value] of rows) {
    ctx.fillStyle = label === 'FINAL SCORE' ? '#fde68a' : PALETTE.hudDim;
    ctx.font = label === 'FINAL SCORE' ? '800 18px system-ui, sans-serif' : '15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, width / 2 - 230, y);
    ctx.fillStyle = label === 'FINAL SCORE' ? '#fde68a' : PALETTE.hudText;
    ctx.textAlign = 'right';
    ctx.fillText(value, width / 2 + 230, y);
    y += 34;
  }
  if (won) {
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`EXPEDITION RANK: ${game.rank}`, width / 2, 486);
  }
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press R or click to fly again', width / 2, 528);
  ctx.restore();
}
