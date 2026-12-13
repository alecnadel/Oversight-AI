import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  IDLE_AFTER_DAYS,
  buildOverview,
  buildRecommendations,
  enrichSubscriptions,
  listClients,
  listSeats,
  utilizationOf,
} from './analytics.js';

const tool = (id, name, category = 'Assistant') => ({
  id,
  name,
  vendor: `${name} Inc`,
  category,
  color: '#123456',
});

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

const makeDb = ({ subscriptions = [], seats = [], clients, tools, alerts = [], approvals = [], spendHistory = [] } = {}) => ({
  clients: clients || [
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
  tools: tools || [tool('tool_1', 'Alpha'), tool('tool_2', 'Beta', 'Productivity')],
  subscriptions,
  seats,
  alerts,
  approvals,
  spendHistory,
});

const recommendationsFor = (subOverrides = {}, seatList = []) => {
  const database = makeDb({ subscriptions: [sub(subOverrides)], seats: seatList });
  return buildRecommendations(database, enrichSubscriptions(database));
};

describe('utilizationOf', () => {
  test('returns the share of included credits used', () => {
    assert.equal(utilizationOf({ creditsIncluded: 1000, creditsUsed: 250 }), 0.25);
    assert.equal(utilizationOf({ creditsIncluded: 4000, creditsUsed: 3300 }), 0.825);
  });

  test('returns 0 instead of dividing by zero when no credits are included', () => {
    assert.equal(utilizationOf({ creditsIncluded: 0, creditsUsed: 0 }), 0);
    assert.equal(utilizationOf({ creditsIncluded: 0, creditsUsed: 500 }), 0);
    assert.equal(utilizationOf({}), 0);
  });
});

describe('enrichSubscriptions', () => {
  test('attaches tool, client, utilisation and idle seat counts', () => {
    const database = makeDb({
      subscriptions: [sub()],
      seats: [
        seat({ id: 's1', lastActiveDays: 1 }),
        seat({ id: 's2', lastActiveDays: IDLE_AFTER_DAYS }),
        seat({ id: 's3', lastActiveDays: 40 }),
      ],
    });

    const [enriched] = enrichSubscriptions(database);
    assert.equal(enriched.toolName, 'Alpha');
    assert.equal(enriched.clientName, 'Client One');
    assert.equal(enriched.utilization, 0.5);
    assert.equal(enriched.idleSeats, 2);
  });

  test('counts idle seats per subscription, not across the client', () => {
    const database = makeDb({
      subscriptions: [sub({ id: 'sub_1' }), sub({ id: 'sub_2', toolId: 'tool_2' })],
      seats: [
        seat({ id: 'a', subscriptionId: 'sub_1', lastActiveDays: 30 }),
        seat({ id: 'b', subscriptionId: 'sub_2', lastActiveDays: 30 }),
        seat({ id: 'c', subscriptionId: 'sub_2', lastActiveDays: 30 }),
      ],
    });

    const [first, second] = enrichSubscriptions(database);
    assert.equal(first.idleSeats, 1);
    assert.equal(second.idleSeats, 2);
  });

  test('treats a seat as idle from 21 inactive days, not 20', () => {
    const database = makeDb({
      subscriptions: [sub()],
      seats: [seat({ id: 's1', lastActiveDays: 20 }), seat({ id: 's2', lastActiveDays: 21 })],
    });

    const [enriched] = enrichSubscriptions(database);
    assert.equal(enriched.idleSeats, 1);
  });

  test('filters subscriptions by client when a client id is given', () => {
    const clients = [
      { id: 'cl_1', name: 'Client One', industry: 'Legal', employees: 10, budget: 500, contact: 'C', contactRole: 'Ops', joined: '2026-01-01' },
      { id: 'cl_2', name: 'Client Two', industry: 'Retail', employees: 4, budget: 200, contact: 'C', contactRole: 'Ops', joined: '2026-02-01' },
    ];
    const database = makeDb({
      clients,
      subscriptions: [sub({ id: 'sub_1', clientId: 'cl_1' }), sub({ id: 'sub_2', clientId: 'cl_2' })],
    });

    assert.deepEqual(
      enrichSubscriptions(database, 'cl_2').map((s) => s.id),
      ['sub_2'],
    );
    assert.equal(enrichSubscriptions(database, 'all').length, 2);
  });
});

describe('recommendation flagging', () => {
  test('cancels below 25% utilisation and saves the full monthly cost', () => {
    const [rec] = recommendationsFor({ creditsUsed: 249, monthlyCost: 120, valueScore: 70 });
    assert.equal(rec.kind, 'cancel');
    assert.equal(rec.monthlySavings, 120);
    assert.equal(rec.confidence, 'High');
    assert.equal(rec.id, 'rec_sub_1');
    assert.equal(rec.subscriptionId, 'sub_1');
  });

  test('treats exactly 25% utilisation as a downgrade, not a cancellation', () => {
    const [rec] = recommendationsFor({ creditsUsed: 250 });
    assert.equal(rec.kind, 'downgrade');
  });

  test('downgrades up to 45% and saves 40% of the monthly cost, rounded to cents', () => {
    const [rec] = recommendationsFor({ creditsUsed: 449, monthlyCost: 33.33 });
    assert.equal(rec.kind, 'downgrade');
    assert.equal(rec.monthlySavings, 13.33);
    assert.equal(rec.confidence, 'Medium');
  });

  test('reclaims dormant seats when utilisation is healthy', () => {
    const seats = [
      seat({ id: 'a', lastActiveDays: 25 }),
      seat({ id: 'b', lastActiveDays: 60 }),
      seat({ id: 'c', lastActiveDays: 2 }),
      seat({ id: 'd', lastActiveDays: 1 }),
    ];
    const [rec] = recommendationsFor({ creditsUsed: 450, seats: 4, unitCost: 30 }, seats);

    assert.equal(rec.kind, 'reclaim');
    assert.equal(rec.monthlySavings, 60);
    assert.match(rec.title, /Reclaim 2 idle seats on Alpha/);
  });

  test('a single dormant seat does not trigger a reclaim', () => {
    const seats = [
      seat({ id: 'a', lastActiveDays: 25 }),
      seat({ id: 'b', lastActiveDays: 1 }),
      seat({ id: 'c', lastActiveDays: 1 }),
    ];
    const recs = recommendationsFor({ creditsUsed: 450, valueScore: 80 }, seats);
    assert.deepEqual(recs, []);
  });

  test('reviews low-value tools that are otherwise well used', () => {
    const [rec] = recommendationsFor({ creditsUsed: 900, monthlyCost: 200, valueScore: 54 });
    assert.equal(rec.kind, 'review');
    assert.equal(rec.monthlySavings, 50);
  });

  test('does not flag a tool scoring exactly 55', () => {
    assert.deepEqual(recommendationsFor({ creditsUsed: 900, valueScore: 55 }), []);
  });

  test('emits exactly one recommendation per subscription, cancellation first', () => {
    const seats = [seat({ id: 'a', lastActiveDays: 40 }), seat({ id: 'b', lastActiveDays: 40 })];
    const recs = recommendationsFor({ creditsUsed: 100, valueScore: 20, monthlyCost: 80 }, seats);

    assert.equal(recs.length, 1);
    assert.equal(recs[0].kind, 'cancel');
    assert.equal(recs[0].monthlySavings, 80);
  });
});

describe('recommendation sorting', () => {
  test('orders recommendations by monthly savings, largest first', () => {
    const database = makeDb({
      subscriptions: [
        sub({ id: 'small', toolId: 'tool_1', monthlyCost: 40, creditsUsed: 100 }),
        sub({ id: 'large', toolId: 'tool_2', monthlyCost: 300, creditsUsed: 100 }),
        sub({ id: 'mid', toolId: 'tool_1', monthlyCost: 200, creditsUsed: 400 }),
      ],
    });

    const recs = buildRecommendations(database, enrichSubscriptions(database));
    assert.deepEqual(
      recs.map((r) => r.subscriptionId),
      ['large', 'mid', 'small'],
    );
    assert.deepEqual(
      recs.map((r) => r.monthlySavings),
      [300, 80, 40],
    );
  });
});

describe('overview value scoring', () => {
  const database = makeDb({
    subscriptions: [
      sub({ id: 'a', toolId: 'tool_1', monthlyCost: 300, creditsIncluded: 1000, creditsUsed: 200, valueScore: 41 }),
      sub({ id: 'b', toolId: 'tool_1', monthlyCost: 100, creditsIncluded: 3000, creditsUsed: 1500, valueScore: 57 }),
      sub({ id: 'c', toolId: 'tool_2', monthlyCost: 500, creditsIncluded: 1000, creditsUsed: 900, valueScore: 90 }),
    ],
  });
  const overview = buildOverview(database);
  const alpha = overview.byTool.find((t) => t.toolId === 'tool_1');

  test('averages a tool value score across its subscriptions and rounds it', () => {
    assert.equal(alpha.valueScore, 49);
  });

  test('aggregates utilisation from credit totals instead of averaging ratios', () => {
    assert.equal(alpha.utilization, 1700 / 4000);
  });

  test('sorts tools by monthly spend, highest first', () => {
    assert.deepEqual(
      overview.byTool.map((t) => t.toolId),
      ['tool_2', 'tool_1'],
    );
    assert.deepEqual(
      overview.byTool.map((t) => t.spend),
      [500, 400],
    );
  });

  test('totals savings from every recommendation, not just the five it shows', () => {
    const many = makeDb({
      subscriptions: [10, 20, 30, 40, 50, 60].map((cost, index) =>
        sub({ id: `sub_${index}`, monthlyCost: cost, creditsUsed: 100 }),
      ),
    });
    const result = buildOverview(many);

    assert.equal(result.kpis.savingsMonthly, 210);
    assert.equal(result.kpis.savingsAnnual, 2520);
    assert.equal(result.recommendations.length, 5);
    assert.deepEqual(
      result.recommendations.map((r) => r.monthlySavings),
      [60, 50, 40, 30, 20],
    );
  });

  test('drops resolved alerts and sorts the rest by severity', () => {
    const alert = (id, severity, status) => ({
      id,
      clientId: 'cl_1',
      subscriptionId: 'sub_1',
      severity,
      status,
      type: 'Budget',
      title: id,
      detail: id,
      createdAt: '2026-12-01',
    });
    const result = buildOverview(
      makeDb({
        subscriptions: [sub()],
        alerts: [
          alert('info', 'info', 'open'),
          alert('critical', 'critical', 'open'),
          alert('acknowledged', 'warning', 'acknowledged'),
          alert('resolved', 'critical', 'resolved'),
        ],
      }),
    );

    assert.deepEqual(
      result.alerts.map((a) => a.id),
      ['critical', 'acknowledged', 'info'],
    );
    assert.equal(result.alertCount, 3);
  });
});

describe('client and seat rollups', () => {
  test('client savings equal that client’s recommendations', () => {
    const database = makeDb({
      subscriptions: [
        sub({ id: 'cancel_me', monthlyCost: 100, creditsUsed: 100 }),
        sub({ id: 'downgrade_me', monthlyCost: 50, creditsUsed: 400 }),
      ],
    });

    const [client] = listClients(database);
    assert.equal(client.spend, 150);
    assert.equal(client.savings, 120);
    assert.equal(client.utilization, 500 / 2000);
  });

  test('seats are flagged idle at the threshold and sorted by inactivity', () => {
    const database = makeDb({
      subscriptions: [sub()],
      seats: [
        seat({ id: 's1', lastActiveDays: 3 }),
        seat({ id: 's2', lastActiveDays: 21 }),
        seat({ id: 's3', lastActiveDays: 44 }),
      ],
    });

    const seats = listSeats(database);
    assert.deepEqual(
      seats.map((s) => s.id),
      ['s3', 's2', 's1'],
    );
    assert.deepEqual(
      seats.map((s) => s.idle),
      [true, true, false],
    );
  });
});
