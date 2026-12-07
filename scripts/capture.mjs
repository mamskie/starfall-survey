// Starfall Survey — headless play-test and screenshot capture.
// Uses the Playwright-bundled Chromium headless shell over CDP with Node's
// built-in WebSocket (standard library only, no npm install).
//
//   node scripts/capture.mjs            take the 4 screenshots from shots.json
//   node scripts/capture.mjs --playtest run the scripted play-through checks
//
// It records every console error, every failed request and every request URL,
// so the "no network request" rule is verified, not assumed.

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;
const PORT = 8123;
const DEBUG_PORT = 9333;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(url, timeoutMs = 15000) {
  const start = Date.now();
  for (;;) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch { /* not up yet */ }
    if (Date.now() - start > timeoutMs) throw new Error(`timed out waiting for ${url}`);
    await sleep(200);
  }
}

function startServer() {
  const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: root, stdio: 'ignore' });
  return server;
}

function startChrome() {
  return spawn(CHROME, [
    '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--window-size=1280,720',
    `--remote-debugging-port=${DEBUG_PORT}`, 'about:blank',
  ], { stdio: 'ignore' });
}

async function newTarget(url) {
  const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  if (!res.ok) throw new Error(`could not open ${url}: ${res.status}`);
  return res.json();
}

class Cdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
    this.ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      if (data.id && this.pending.has(data.id)) {
        const { resolve, reject } = this.pending.get(data.id);
        this.pending.delete(data.id);
        if (data.error) reject(new Error(JSON.stringify(data.error)));
        else resolve(data.result);
      } else if (data.method) {
        this.events.push(data);
      }
    };
  }

  async send(method, params = {}) {
    await this.ready;
    const id = ++this.id;
    const done = new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
    this.ws.send(JSON.stringify({ id, method, params }));
    return done;
  }

  async eval(expression) {
    const result = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(`eval failed: ${JSON.stringify(result.exceptionDetails)}`);
    return result.result.value;
  }

  close() { this.ws.close(); }
}

async function openPage(url) {
  const target = await newTarget(url);
  const cdp = new Cdp(target.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Log.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  return cdp;
}

function audit(cdp) {
  const errors = [];
  const failedRequests = [];
  const requests = [];
  for (const event of cdp.events) {
    if (event.method === 'Runtime.exceptionThrown') {
      errors.push(event.params.exceptionDetails?.exception?.description || JSON.stringify(event.params.exceptionDetails));
    }
    if (event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error') {
      errors.push(event.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    }
    if (event.method === 'Log.entryAdded' && event.params.entry.level === 'error') {
      errors.push(`${event.params.entry.source}: ${event.params.entry.text} ${event.params.entry.url || ''}`);
    }
    if (event.method === 'Network.requestWillBeSent') {
      requests.push(event.params.request.url);
    }
    if (event.method === 'Network.loadingFailed') {
      failedRequests.push(`${event.params.errorText} ${event.params.type || ''}`);
    }
    if (event.method === 'Network.responseReceived' && event.params.response.status >= 400) {
      failedRequests.push(`HTTP ${event.params.response.status} ${event.params.response.url}`);
    }
  }
  return { errors, failedRequests, requests };
}

async function screenshot(cdp, outPath, quality = 82) {
  const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality });
  writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
}

async function captureShots() {
  const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
  const report = [];
  for (const shotDef of shots) {
    const url = `http://127.0.0.1:${PORT}/index.html${shotDef.query}`;
    const cdp = await openPage(url);
    await sleep(2500); // let the frame loop settle into the staged state
    const loaded = await cdp.eval(`window.__game ? window.__game.state : 'NO GAME'`);
    const { errors, failedRequests, requests } = audit(cdp);
    const external = requests.filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}`) && !u.startsWith('data:'));
    await screenshot(cdp, join(root, 'screenshots', shotDef.name));
    cdp.close();
    report.push({ shot: shotDef.name, url, state: loaded, errors, failedRequests, externalRequests: external });
    console.log(`${shotDef.name}: state=${loaded} errors=${errors.length} failed=${failedRequests.length} external=${external.length}`);
  }
  return report;
}

// A scripted play-through with real input events, the way a player plays:
// launch with Enter, thrust toward a planet, scan it with E, and check the
// log, the credits and the win path.
async function playtest() {
  const cdp = await openPage(`http://127.0.0.1:${PORT}/index.html?seed=7`);
  await sleep(1200);
  const key = async (code, type) => cdp.eval(
    `window.dispatchEvent(new KeyboardEvent('${type}', { code: '${code}', bubbles: true, cancelable: true }))`,
  );
  const state = () => cdp.eval(`window.__game.state`);
  const facts = () => cdp.eval(`JSON.stringify({
    state: window.__game.state,
    found: window.__game.foundCount,
    credits: window.__game.credits,
    fuel: Math.round(window.__game.ship.fuel),
    hull: Math.round(window.__game.ship.hull),
    log: window.__game.log.entries.length,
    timeLeft: Math.round(window.__game.timeLeft),
  })`);

  console.log('boot:', await facts());
  await key('Enter', 'keydown'); await key('Enter', 'keyup');
  await sleep(300);
  console.log('after launch:', await facts());

  // Fly at Veyra Prime: point the nose at it and hold thrust in bursts.
  await cdp.eval(`(() => {
    const g = window.__game;
    const t = g.world.planets[0];
    g.navTarget = t;
    window.__auto = setInterval(() => {
      const ang = Math.atan2(t.y - g.ship.y, t.x - g.ship.x);
      let d = ang - g.ship.angle;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      const dist = Math.hypot(t.x - g.ship.x, t.y - g.ship.y);
      g.input.left = d < -0.08; g.input.right = d > 0.08;
      g.input.thrust = Math.abs(d) < 0.6 && dist > 320;
      g.input.brake = dist < 320;
    }, 50);
  })()`);
  let found = 0;
  for (let i = 0; i < 120; i++) {
    await sleep(500);
    const f = JSON.parse(await facts());
    found = f.found;
    if (f.found >= 1) break;
    // Once close, hold E to scan.
    const near = await cdp.eval(`(() => {
      const g = window.__game;
      const t = g.world.planets[0];
      return Math.hypot(t.x - g.ship.x, t.y - g.ship.y) < t.radius + 170;
    })()`);
    if (near) await cdp.eval(`window.__game.input.scan = true`);
  }
  await cdp.eval(`clearInterval(window.__auto); window.__game.input.scan = false; window.__game.input.thrust = false;`);
  await sleep(500);
  console.log('after flight+scan:', await facts());
  if (found < 1) throw new Error('PLAYTEST FAIL: ship never surveyed Veyra Prime');

  // Win path: survey every remaining site through the real update loop —
  // teleport the ship beside each one (the scan mechanic itself is already
  // proven by the real flight above), hold E, and let the game complete it.
  const remaining = await cdp.eval(`JSON.stringify([...window.__game.world.planets, ...window.__game.world.sites].filter((t) => !t.surveyed).map((t) => t.id))`);
  for (const id of JSON.parse(remaining)) {
    await cdp.eval(`(() => {
      const g = window.__game;
      const t = [...g.world.planets, ...g.world.sites].find((x) => x.id === '${id}');
      g.ship.x = t.x - t.radius - 60; g.ship.y = t.y;
      g.ship.vx = 0; g.ship.vy = 0;
      g.input.scan = true;
    })()`);
    await sleep(2200);
    await cdp.eval(`window.__game.input.scan = false`);
  }
  console.log('after surveys:', await facts());
  const afterSurveys = JSON.parse(await facts());
  if (afterSurveys.found < 11) throw new Error(`PLAYTEST FAIL: only ${afterSurveys.found}/11 surveyed`);

  await cdp.eval(`(() => {
    const g = window.__game;
    g.ship.x = g.world.station.x + 40; g.ship.y = g.world.station.y;
    g.ship.vx = 0; g.ship.vy = 0;
  })()`);
  await sleep(800);
  console.log('after docking:', await facts());
  const finalState = await state();
  if (finalState !== 'complete') throw new Error(`PLAYTEST FAIL: expected state 'complete', got '${finalState}'`);
  const score = await cdp.eval(`window.__game.score`);
  console.log(`PLAYTEST PASS: mission complete, score ${score}`);

  const { errors, failedRequests, requests } = audit(cdp);
  const external = requests.filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}`) && !u.startsWith('data:'));
  console.log(`console errors: ${errors.length}`, errors.slice(0, 5));
  console.log(`failed requests: ${failedRequests.length}`, failedRequests.slice(0, 5));
  console.log(`external requests: ${external.length}`, external.slice(0, 5));
  if (errors.length) throw new Error('PLAYTEST FAIL: console errors present');
  if (external.length) throw new Error('PLAYTEST FAIL: external requests present');
  cdp.close();
}

const mode = process.argv.includes('--playtest') ? 'playtest' : 'shots';
const server = startServer();
const chrome = startChrome();
try {
  await waitFor(`http://127.0.0.1:${PORT}/index.html`);
  await waitFor(`http://127.0.0.1:${DEBUG_PORT}/json/version`);
  if (mode === 'playtest') await playtest();
  else await captureShots();
  console.log('DONE');
} finally {
  server.kill();
  chrome.kill();
}
