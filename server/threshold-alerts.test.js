import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { alertIdFor, syncThresholdAlerts } from './threshold-alerts.js';

const tool = (id, name) => ({ id, name, vendor: `${name} Inc`, category: 'Assistant', color: '#123456' });

const sub = (overrides = {}) => ({
  id: 'sub_1',
  clientId: 'cl_1',
  toolId: 'tool_1',
  plan: 'Team',
  seats: 4,
  unitCost: 25,
  monthlyCost: 100,
  creditsIncluded: 1000,
  creditsUsed: 500,
  valueScore: 80,
  lastActiveDays: 1,
  renewalDate: '2027-01-01',
  owner: 'Owner',
  status: 'active',
  ...overrides,
});

const seat = (overrides = {}) => ({
  id: 'seat_1',
  subscriptionId: 'sub_1',
  clientId: 'cl_1',
  toolId: 'tool_1',
  name: 'Test User',
  email: 'test@example.co.nz',
  role: 'Member',
  monthlyCost: 25,
  creditsUsed: 100,
  lastActiveDays: 1,
  ...overrides,
});

const makeDb = ({ subscriptions = [], seats = [], alerts = [] } = {}) => ({
  clients: [
    {
      id: 'cl_1',
      name: 'Client One',
      industry: 'Legal',
      employees: 10,
      budget: 500,
      contact: 'Contact',
      contactRole: 'Ops',
      joined: '2026-01-01',
    },
  ],
  tools: [tool('tool_1', 'Alpha'), tool('tool_2', 'Beta')],
  subscriptions,
  seats,
  alerts,
  approvals: [],
  spendHistory: [],
});

const thresholdAlerts = (database) => database.alerts.filter((a) => a.source === 'threshold');

describe('syncThresholdAlerts', () => {
  test('raises an alert for every flagged subscription and leaves healthy ones alone', () => {
    const database = makeDb({
      subscriptions: [
        sub({ id: 'cancel', creditsUsed: 90 }),
        sub({ id: 'downgrade', toolId: 'tool_2', creditsUsed: 300 }),
        sub({ id: 'reclaim', creditsUsed: 500 }),
        sub({ id: 'review', toolId: 'tool_2', creditsUsed: 900, valueScore: 40 }),
        sub({ id: 'healthy', creditsUsed: 900, valueScore: 90 }),
      ],
      seats: [
        seat({ id: 's1', subscriptionId: 'reclaim', lastActiveDays: 30 }),
        seat({ id: 's2', subscriptionId: 'reclaim', lastActiveDays: 40 }),
      ],
    });

    const summary = syncThresholdAlerts(database, '2026-12-14T00:00:00.000Z');
    const alerts = thresholdAlerts(database);

    assert.equal(summary.created, 4);
    assert.deepEqual(
      alerts.map((a) => a.subscriptionId).sort(),
      ['cancel', 'downgrade', 'reclaim', 'review'],
    );

    const bySubscription = new Map(alerts.map((a) => [a.subscriptionId, a]));
    const cancel = bySubscription.get('cancel');
    const downgrade = bySubscription.get('downgrade');
    const reclaim = bySubscription.get('reclaim');
    const review = bySubscription.get('review');
    assert.equal(cancel.severity, 'critical');
    assert.equal(cancel.type, 'Low utilisation');
    assert.match(cancel.title, /Cancel Alpha — 9% of credits used/);
    assert.equal(downgrade.severity, 'warning');
    assert.equal(downgrade.kind, 'downgrade');
    assert.equal(reclaim.severity, 'warning');
    assert.equal(reclaim.type, 'Idle seats');
    assert.equal(review.severity, 'info');
    assert.equal(review.type, 'Low value');
    assert.match(review.title, /value score 40\/100/);
  });

  test('uses one stable id per subscription and never duplicates on re-sync', () => {
    const database = makeDb({ subscriptions: [sub({ creditsUsed: 100 })] });

    const first = syncThresholdAlerts(database, '2026-12-14T00:00:00.000Z');
    const second = syncThresholdAlerts(database, '2026-12-14T01:00:00.000Z');

    assert.equal(first.created, 1);
    assert.deepEqual(second, { created: 0, updated: 0, resolved: 0, reopened: 0 });
    assert.equal(thresholdAlerts(database).length, 1);
    assert.equal(thresholdAlerts(database)[0].id, alertIdFor('sub_1'));
  });

  test('auto-resolves when usage recovers and reopens when it drops again', () => {
    const database = makeDb({ subscriptions: [sub({ creditsUsed: 100 })] });
    syncThresholdAlerts(database, '2026-12-14T00:00:00.000Z');

    database.subscriptions[0].creditsUsed = 900;
    const recovered = syncThresholdAlerts(database, '2026-12-15T00:00:00.000Z');
    const alert = thresholdAlerts(database)[0];

    assert.equal(recovered.resolved, 1);
    assert.equal(alert.status, 'resolved');
    assert.equal(alert.autoResolved, true);
    assert.equal(alert.conditionMet, false);

    database.subscriptions[0].creditsUsed = 100;
    const rebreached = syncThresholdAlerts(database, '2026-12-20T00:00:00.000Z');

    assert.equal(rebreached.reopened, 1);
    assert.equal(alert.status, 'open');
    assert.equal(alert.autoResolved, false);
    assert.equal(alert.createdAt, '2026-12-20T00:00:00.000Z');
  });

  test('keeps a manually resolved alert closed while the condition holds', () => {
    const database = makeDb({ subscriptions: [sub({ creditsUsed: 100 })] });
    syncThresholdAlerts(database, '2026-12-14T00:00:00.000Z');

    const alert = thresholdAlerts(database)[0];
    alert.status = 'resolved';
    alert.autoResolved = false;
    alert.resolvedAt = '2026-12-14T09:00:00.000Z';

    const unchanged = syncThresholdAlerts(database, '2026-12-15T00:00:00.000Z');
    assert.equal(unchanged.reopened, 0);
    assert.equal(alert.status, 'resolved');

    // Once usage recovers and breaches again, the alert is raised afresh.
    database.subscriptions[0].creditsUsed = 900;
    syncThresholdAlerts(database, '2026-12-16T00:00:00.000Z');
    assert.equal(alert.status, 'resolved');

    database.subscriptions[0].creditsUsed = 100;
    const rebreached = syncThresholdAlerts(database, '2026-12-17T00:00:00.000Z');
    assert.equal(rebreached.reopened, 1);
    assert.equal(alert.status, 'open');
  });

  test('updates the existing alert in place when the flag changes', () => {
    const database = makeDb({ subscriptions: [sub({ creditsUsed: 100 })] });
    syncThresholdAlerts(database, '2026-12-14T00:00:00.000Z');

    database.subscriptions[0].creditsUsed = 300;
    const summary = syncThresholdAlerts(database, '2026-12-15T00:00:00.000Z');
    const alert = thresholdAlerts(database)[0];

    assert.equal(summary.updated, 1);
    assert.equal(summary.created, 0);
    assert.equal(thresholdAlerts(database).length, 1);
    assert.equal(alert.kind, 'downgrade');
    assert.equal(alert.severity, 'warning');
    assert.match(alert.title, /^Downgrade Alpha/);
  });

  test('leaves alerts from other sources untouched', () => {
    const seeded = {
      id: 'al_01',
      clientId: 'cl_1',
      subscriptionId: 'sub_1',
      severity: 'critical',
      type: 'Budget',
      title: 'Client One is at 92% of its AI budget',
      detail: 'Budget detail.',
      status: 'open',
      createdAt: '2026-12-13',
    };
    const database = makeDb({ subscriptions: [sub({ creditsUsed: 100 })], alerts: [seeded] });
    const before = JSON.stringify(seeded);

    syncThresholdAlerts(database, '2026-12-14T00:00:00.000Z');

    assert.equal(JSON.stringify(database.alerts[0]), before);
    assert.equal(database.alerts.length, 2);
  });
});
