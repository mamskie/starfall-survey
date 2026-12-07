// Starfall Survey — bootstrap.
// Wires the canvas, the input and the game together, starts the frame loop
// and exposes the game on `window.__game` so a play-test can drive it and
// read its state. The seed comes from `?seed=` (7 by default) so a link
// always builds the same system.

import { createInput } from './input.js';
import { runGame } from './game.js';
import { hashSeed } from './random.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed') || 'kestrel-9';
const seed = /^\d+$/.test(seedParam) ? Number(seedParam) : hashSeed(seedParam);

const input = createInput(canvas);
const game = runGame(canvas, input, seed);
window.__game = game;

// Resize once at boot: the game draws at a fixed 1280x720 and the page
// scales the canvas with CSS, so the layout never shifts mid-flight.
function fitCanvas() {
  const scale = Math.min(
    window.innerWidth / 1280,
    window.innerHeight / 720,
    1,
  );
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();
