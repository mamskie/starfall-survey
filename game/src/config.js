// Starfall Survey — configuration: the fiction, the numbers and the palette.
// One place holds every tunable value so the game can be balanced without
// hunting through the simulation, the renderer and the HUD separately.

export const CONFIG = {
  title: 'STARFALL SURVEY',
  subtitle: 'Expedition Kestrel-9  ·  a deep-space survey mission',
  canvasWidth: 1280,
  canvasHeight: 720,

  // The star system is a square of world units; the camera follows the ship.
  worldSize: 5200,
  starRadius: 230,

  // Ship handling: Newtonian thrust with a little drag so the ship is
  // steerable instead of drifting forever.
  thrustAccel: 240,
  turnRate: 3.4,
  brakeRate: 2.2,
  drag: 0.12,
  maxSpeed: 420,
  shipRadius: 14,

  // Resources: fuel is the route decision, hull is the risk, time is the clock.
  fuelMax: 100,
  fuelBurnPerSecond: 2.0,
  fuelPerSurvey: 3,
  hullMax: 100,
  asteroidDamage: 12,
  missionSeconds: 600, // 10:00 on the mission clock
  refuelRate: 30, // fuel per second while docked at Kestrel Gate

  // Surveying: hold the scan key (or the SCAN button) inside range.
  scanRange: 170,
  scanSeconds: 1.5,
  dockRange: 110,

  // Scoring.
  creditsPerPlanet: 120,
  creditsPerAnomaly: 200,
  creditsPerSalvage: 90,
  timeBonusPerSecond: 2,
  hullBonusPerPoint: 1,
};

// The seven planets of the Kestrel system. Each one is a place worth reaching:
// a name, a look, a short survey finding and the credits its survey is worth.
export const PLANETS = [
  {
    id: 'veyra', name: 'Veyra Prime', kind: 'Ocean World',
    color: '#2fb7a8', dark: '#0e5f58', radius: 52,
    orbitRadius: 560, orbitSpeed: 0.021, startAngle: 0.6,
    finding: 'Liquid oceans under a thin nitrogen sky. Microbial mats ring the equator — first life found on this expedition.',
  },
  {
    id: 'cinder', name: 'Cinder', kind: 'Volcanic World',
    color: '#e8632c', dark: '#7a2c10', radius: 40,
    orbitRadius: 820, orbitSpeed: 0.016, startAngle: 2.4,
    finding: 'Lava rivers braid the night side. Silicate ash in the upper air glows even in daylight.',
  },
  {
    id: 'halcyon', name: 'Halcyon', kind: 'Garden World',
    color: '#58b368', dark: '#226b33', radius: 58,
    orbitRadius: 1120, orbitSpeed: 0.012, startAngle: 4.1,
    finding: 'Breathable air, open water, forests in three colours. The crew votes it the best shore leave in the sector.',
  },
  {
    id: 'kargath', name: 'Kargath', kind: 'Desert World',
    color: '#d9a45b', dark: '#8a5f24', radius: 46,
    orbitRadius: 1420, orbitSpeed: 0.010, startAngle: 5.3,
    finding: 'Dunes the size of mountain ranges. Buried riverbeds suggest this world was wet a billion years ago.',
  },
  {
    id: 'nyx', name: 'Nyx', kind: 'Ice World',
    color: '#a8d8f0', dark: '#4d7ea6', radius: 44,
    orbitRadius: 1720, orbitSpeed: 0.008, startAngle: 1.2,
    finding: 'A frozen ocean hides a warm sea below the ice. Geysers vent salty spray two kilometres high.',
  },
  {
    id: 'ferrum', name: 'Ferrum', kind: 'Forge World',
    color: '#c9a227', dark: '#6e5510', radius: 38,
    orbitRadius: 2000, orbitSpeed: 0.007, startAngle: 3.3,
    finding: 'Exposed veins of refined metal — no mine, no smelter, the ore is already pure. Nobody knows why.',
  },
  {
    id: 'zephyra', name: 'Zephyra', kind: 'Gas Giant',
    color: '#9b7ede', dark: '#4a2f86', radius: 96,
    orbitRadius: 2380, orbitSpeed: 0.005, startAngle: 5.9,
    finding: 'Storm bands wider than continents. A permanent eye storm churns at the south pole, older than the colony.',
  },
];

// Places that are not planets: the derelict, the belt and the three anomalies.
// Anomalies change the next move — each one pays a bonus on top of its credits.
export const SITES = [
  {
    id: 'meridian', name: 'SS Meridian', kind: 'Derelict Freighter',
    color: '#e8e4d8', radius: 30, x: -1180, y: 940,
    finding: 'Derelict freighter, crew gone, cargo intact. Salvage teams recover sealed crates of survey gear.',
    bonus: 'salvage',
  },
  {
    id: 'echo', name: 'Signal Echo', kind: 'Anomaly',
    color: '#7df9ff', radius: 26, x: 1500, y: -1250,
    finding: 'A repeating signal in a dead band, counting down from a number nobody sent. The array records it all.',
    bonus: 'fuel',
  },
  {
    id: 'ripple', name: 'Gravity Ripple', kind: 'Anomaly',
    color: '#ff9de2', radius: 26, x: -1650, y: -700,
    finding: 'Space itself ripples here, bending starlight into rings. The nav computer learns a faster route home.',
    bonus: 'chart',
  },
  {
    id: 'monolith', name: 'Ancient Monolith', kind: 'Anomaly',
    color: '#f5f0e1', radius: 30, x: 620, y: 1980,
    finding: 'A black slab older than the star, warm to the touch, covered in marks no linguist can read. Yet.',
    bonus: 'credits',
  },
];

export const PALETTE = {
  spaceTop: '#04060f',
  spaceBottom: '#0a1030',
  starCore: '#ffd98a',
  starGlow: '#ff9d3c',
  hudPanel: 'rgba(6, 14, 30, 0.78)',
  hudBorder: 'rgba(125, 211, 252, 0.35)',
  hudText: '#dbeafe',
  hudDim: '#8aa3c7',
  accent: '#7dd3fc',
  amber: '#fbbf24',
  green: '#4ade80',
  red: '#f87171',
  logGood: '#7ee2a8',
  logInfo: '#9ec5fe',
  logWarn: '#fbbf24',
};
