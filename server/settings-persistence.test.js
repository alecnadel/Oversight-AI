import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { analyzeWorkspace, newWorkspace, normalizeSettings } from './workspace.js';

// A throwaway DATA_DIR so this test never touches the real store. db.js reads it
// at module load, so it has to be set before the dynamic import below.
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oversight-settings-'));
process.env.DATA_DIR = dataDir;
const { readDb, writeDb } = await import('./db.js');

const storeFile = path.join(dataDir, 'db.json');
const readStore = () => JSON.parse(fs.readFileSync(storeFile, 'utf8'));

after(() => fs.rmSync(dataDir, { recursive: true, force: true }));

test('custom thresholds save to the JSON store and change the workspace analysis', () => {
  const userId = 'usr_settings_test';

  writeDb((db) => {
    const user = {
      id: userId,
      email: 'settings.test@example.com',
      name: 'Settings Tester',
      accountType: 'business',
      company: 'Test Co',
      createdAt: new Date().toISOString(),
      workspace: newWorkspace(),
    };
    // 60% utilisation on a $100/mo tool: under the defaults (cancel 25%,
    // downgrade 45%, review 55) nothing is flagged.
    user.workspace.subscriptions = [
      {
        id: 'ws_settings_1',
        toolName: 'ChatGPT',
        vendor: 'OpenAI',
        category: 'Assistant',
        plan: 'Team',
        seats: 4,
        monthlyCost: 100,
        creditsIncluded: 0,
        creditsUsed: 0,
        usagePercent: 60,
        idleSeats: 0,
        usefulness: 4,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    db.users.push(user);
    return userId;
  });

  const workspaceOf = () => readDb().users.find((user) => user.id === userId).workspace;

  const before = analyzeWorkspace(workspaceOf());
  assert.equal(before.kpis.flagged, 0, 'defaults should not flag a 60%-used tool');
  assert.equal(before.kpis.savingsMonthly, 0);

  // Exactly what PUT /api/workspace/settings does with the form payload.
  const payload = {
    cancelBelowPct: 70,
    downgradeBelowPct: 90,
    reclaimMinSeats: 3,
    reviewScoreBelow: 80,
    idleDays: 30,
  };
  const parsed = normalizeSettings(payload);
  assert.ok(parsed.value, parsed.error);
  writeDb((db) => {
    db.users.find((user) => user.id === userId).workspace.settings = parsed.value;
    return null;
  });

  // 1. The values are in the JSON store on disk, not just in memory.
  const stored = readStore().users.find((user) => user.id === userId).workspace.settings;
  assert.deepEqual(stored, payload);

  // 2. The analysis the settings page and dashboard render follows the new rules.
  const after = analyzeWorkspace(workspaceOf());
  assert.equal(after.kpis.flagged, 1);
  assert.equal(after.recommendations[0].kind, 'cancel');
  assert.equal(after.kpis.savingsMonthly, 100);
  assert.deepEqual(after.settings, payload);

  // 3. A reload of the store (fresh read from disk) keeps them.
  assert.deepEqual(analyzeWorkspace(readStore().users.find((user) => user.id === userId).workspace).settings, payload);
});
