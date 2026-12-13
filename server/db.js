import fs from 'node:fs';
import path from 'node:path';
import { buildSeed, SEED_VERSION } from './seed.js';
import { syncThresholdAlerts } from './threshold-alerts.js';

const dataDir = process.env.DATA_DIR || path.resolve('data');
const file = path.join(dataDir, 'db.json');

let cache = null;

function persist() {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(cache, null, 2));
  fs.renameSync(tmp, file);
}

function ensure() {
  if (cache) return cache;
  fs.mkdirSync(dataDir, { recursive: true });
  if (fs.existsSync(file)) {
    const stored = JSON.parse(fs.readFileSync(file, 'utf8'));
    // The prototype store is seed-driven: refresh it when the seed changes.
    cache = stored.seedVersion === SEED_VERSION ? stored : buildSeed();
    persist();
  } else {
    cache = buildSeed();
    persist();
  }

  // Accounts and sessions were added after the first seed was written.
  let migrated = false;
  if (!Array.isArray(cache.users)) {
    cache.users = [];
    migrated = true;
  }
  if (!Array.isArray(cache.sessions)) {
    cache.sessions = [];
    migrated = true;
  }

  // Raise, refresh or auto-resolve the usage-threshold alerts on every load.
  const summary = syncThresholdAlerts(cache);
  if (migrated || summary.created || summary.updated || summary.resolved || summary.reopened) {
    persist();
  }
  return cache;
}

export function readDb() {
  return ensure();
}

export function writeDb(mutator) {
  const db = ensure();
  const result = mutator(db);
  persist();
  return result;
}
