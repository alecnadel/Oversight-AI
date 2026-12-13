import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeWorkspace,
  normalizeSettings,
  normalizeSubscription,
  recordCheckin,
  valueScoreFor,
  withDerived,
} from './workspace.js';

const sub = (overrides = {}) => ({
  id: 'ws_1',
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
  ...overrides,
});

const workspace = (overrides = {}) => ({
  settings: { cancelBelowPct: 25, downgradeBelowPct: 45, reclaimMinSeats: 2, reviewScoreBelow: 55, idleDays: 21 },
  subscriptions: [],
  checkins: [],
  ...overrides,
});

describe('workspace scoring', () => {
  test('uses credit totals when provided, otherwise the reported usage percent', () => {
    assert.equal(withDerived(sub({ usagePercent: 40 })).utilization, 0.4);
    assert.equal(
      withDerived(sub({ creditsIncluded: 1000, creditsUsed: 750, usagePercent: 10 })).utilization,
      0.75,
    );
  });

  test('derives the value score from utilisation and usefulness', () => {
    assert.equal(valueScoreFor({ utilization: 0.8, usefulness: 5 }), 88);
    assert.equal(valueScoreFor({ utilization: 0.8, usefulness: 1 }), 48);
    assert.equal(valueScoreFor({ utilization: 0, usefulness: 3 }), 20);
  });

  test('computes unit cost and clamps idle seats to the seat count', () => {
    const derived = withDerived(sub({ seats: 4, monthlyCost: 100, idleSeats: 9 }));
    assert.equal(derived.unitCost, 25);
    assert.equal(derived.idleSeats, 4);
  });
});

describe('configurable thresholds', () => {
  test('a lower cancellation threshold downgrades instead of cancelling', () => {
    const strict = analyzeWorkspace(workspace({ subscriptions: [sub({ usagePercent: 20 })] }));
    assert.equal(strict.recommendations[0].kind, 'cancel');

    const relaxed = analyzeWorkspace(
      workspace({
        settings: { cancelBelowPct: 10, downgradeBelowPct: 45 },
        subscriptions: [sub({ usagePercent: 20 })],
      }),
    );
    assert.equal(relaxed.recommendations[0].kind, 'downgrade');
  });

  test('a higher warning threshold flags a tool a lower one would leave alone', () => {
    const lenient = analyzeWorkspace(
      workspace({
        settings: { cancelBelowPct: 10, downgradeBelowPct: 20, reviewScoreBelow: 40 },
        subscriptions: [sub({ usagePercent: 30, usefulness: 5 })],
      }),
    );
    assert.deepEqual(lenient.recommendations, []);

    const strict = analyzeWorkspace(
      workspace({
        settings: { cancelBelowPct: 10, downgradeBelowPct: 50, reviewScoreBelow: 40 },
        subscriptions: [sub({ usagePercent: 30, usefulness: 5 })],
      }),
    );
    assert.equal(strict.recommendations[0].kind, 'downgrade');
  });

  test('the reclaim threshold controls when idle seats are flagged', () => {
    const base = sub({ usagePercent: 80, idleSeats: 2, usefulness: 5 });
    const flagged = analyzeWorkspace(workspace({ subscriptions: [base] }));
    assert.equal(flagged.recommendations[0].kind, 'reclaim');

    const lenient = analyzeWorkspace(
      workspace({ settings: { reclaimMinSeats: 3 }, subscriptions: [base] }),
    );
    assert.deepEqual(lenient.recommendations, []);
  });

  test('the review threshold controls low-value flags', () => {
    const base = sub({ usagePercent: 80, usefulness: 1 });
    const flagged = analyzeWorkspace(workspace({ subscriptions: [base] }));
    assert.equal(flagged.recommendations[0].kind, 'review');

    const lenient = analyzeWorkspace(
      workspace({ settings: { reviewScoreBelow: 40 }, subscriptions: [base] }),
    );
    assert.deepEqual(lenient.recommendations, []);
  });

  test('rejects a cancellation threshold at or above the downgrade threshold', () => {
    assert.ok(normalizeSettings({ cancelBelowPct: 50, downgradeBelowPct: 45 }).error);
    assert.equal(normalizeSettings({ cancelBelowPct: 20, downgradeBelowPct: 45 }).value.cancelBelowPct, 20);
  });

  test('clamps settings into sensible ranges', () => {
    const { value } = normalizeSettings({ cancelBelowPct: 0, downgradeBelowPct: 900, reclaimMinSeats: 0, idleDays: 900 });
    assert.equal(value.cancelBelowPct, 1);
    assert.equal(value.downgradeBelowPct, 100);
    assert.equal(value.reclaimMinSeats, 1);
    assert.equal(value.idleDays, 120);
  });
});

describe('workspace analysis', () => {
  test('totals spend, savings and idle-seat cost across subscriptions', () => {
    const analysis = analyzeWorkspace(
      workspace({
        subscriptions: [
          sub({ id: 'a', monthlyCost: 100, usagePercent: 10 }),
          sub({ id: 'b', monthlyCost: 200, usagePercent: 60, idleSeats: 2, usefulness: 5 }),
          sub({ id: 'c', monthlyCost: 50, usagePercent: 90, usefulness: 5 }),
        ],
      }),
    );

    assert.equal(analysis.kpis.spend, 350);
    assert.equal(analysis.kpis.savingsMonthly, 200); // cancel 100 + reclaim 2 × 50
    assert.equal(analysis.kpis.savingsAnnual, 2400);
    assert.equal(analysis.kpis.idleSeats, 2);
    assert.equal(analysis.kpis.idleSeatCost, 100);
    assert.equal(analysis.kpis.flagged, 2);
  });

  test('an empty workspace reports zeroed KPIs', () => {
    const analysis = analyzeWorkspace(workspace());
    assert.equal(analysis.kpis.spend, 0);
    assert.equal(analysis.kpis.utilization, 0);
    assert.deepEqual(analysis.recommendations, []);
  });

  test('normalizes subscription input and rejects impossible credit usage', () => {
    assert.ok(normalizeSubscription({}).error);
    assert.ok(
      normalizeSubscription({ toolName: 'X', creditsIncluded: 100, creditsUsed: 200 }).error,
    );

    const { value } = normalizeSubscription({
      toolName: '  Notion AI  ',
      seats: 0,
      monthlyCost: 19.999,
      usagePercent: 140,
      idleSeats: 9,
      usefulness: 9,
      category: 'Nonsense',
    });
    assert.equal(value.toolName, 'Notion AI');
    assert.equal(value.seats, 1);
    assert.equal(value.monthlyCost, 20);
    assert.equal(value.usagePercent, 100);
    assert.equal(value.idleSeats, 1);
    assert.equal(value.usefulness, 5);
    assert.equal(value.category, 'Other');
  });
});

describe('check-ins over time', () => {
  test('keeps one check-in per day, sorted, and caps the history', () => {
    const ws = workspace({ subscriptions: [sub({ monthlyCost: 100, usagePercent: 50 })] });

    recordCheckin(ws, analyzeWorkspace(ws), '2026-12-10');
    recordCheckin(ws, analyzeWorkspace(ws), '2026-12-09');
    recordCheckin(ws, analyzeWorkspace(ws), '2026-12-10');

    assert.deepEqual(
      ws.checkins.map((entry) => entry.date),
      ['2026-12-09', '2026-12-10'],
    );

    for (let day = 1; day <= 30; day += 1) {
      recordCheckin(ws, analyzeWorkspace(ws), `2026-11-${String(day).padStart(2, '0')}`);
    }
    assert.equal(ws.checkins.length, 24);
    assert.equal(ws.checkins[ws.checkins.length - 1].date, '2026-12-10');
  });

  test('records the spend and savings of the moment', () => {
    const ws = workspace({
      subscriptions: [sub({ monthlyCost: 100, usagePercent: 10 })],
    });
    const entry = recordCheckin(ws, analyzeWorkspace(ws), '2026-12-14');
    assert.deepEqual(entry, {
      date: '2026-12-14',
      spend: 100,
      savings: 100,
      utilization: 0.1,
      seats: 4,
      idleSeats: 0,
      tools: 1,
    });
  });
});
