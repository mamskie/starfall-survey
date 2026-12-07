// Starfall Survey — the discovery log.
// Every survey, salvage and warning lands here with a mission timestamp, so
// the log on screen is the expedition's own record of what was found.

export function createLog() {
  return { entries: [], maxEntries: 9 };
}

// `kind` is 'good' (a find), 'info' (a note) or 'warn' (a hazard).
export function addLog(log, missionTime, kind, text) {
  const total = Math.max(0, Math.floor(missionTime));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  log.entries.push({ stamp: `T+${mm}:${ss}`, kind, text });
  if (log.entries.length > log.maxEntries) {
    log.entries.splice(0, log.entries.length - log.maxEntries);
  }
}
