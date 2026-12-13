const round = (n) => Math.round(n * 100) / 100;
const IDLE_AFTER_DAYS = 21;

export const utilizationOf = (sub) =>
  typeof sub.utilization === 'number' && Number.isFinite(sub.utilization)
    ? sub.utilization
    : sub.creditsIncluded
      ? sub.creditsUsed / sub.creditsIncluded
      : 0;

const toolFor = (db, id) => db.tools.find((t) => t.id === id) || { name: id, color: '#64748b', category: 'Other' };
const clientFor = (db, id) => db.clients.find((c) => c.id === id) || { name: id };

export function enrichSubscriptions(db, clientId = 'all') {
  return db.subscriptions
    .filter((s) => clientId === 'all' || s.clientId === clientId)
    .map((s) => {
      const tool = toolFor(db, s.toolId);
      const idleSeats = db.seats.filter(
        (seat) => seat.subscriptionId === s.id && seat.lastActiveDays >= IDLE_AFTER_DAYS,
      ).length;
      return {
        ...s,
        toolName: tool.name,
        toolVendor: tool.vendor,
        toolCategory: tool.category,
        toolColor: tool.color,
        clientName: clientFor(db, s.clientId).name,
        utilization: utilizationOf(s),
        idleSeats,
      };
    });
}

// Default efficiency thresholds. A workspace can override each one.
export const DEFAULT_THRESHOLDS = {
  cancelBelow: 0.25,
  downgradeBelow: 0.45,
  reclaimMinSeats: 2,
  reviewScoreBelow: 55,
  idleDays: IDLE_AFTER_DAYS,
};

export function recommendationFor(sub, thresholds = DEFAULT_THRESHOLDS) {
  const util = utilizationOf(sub);
  const idleSeats = sub.idleSeats || 0;
  const base = {
    id: `rec_${sub.id}`,
    subscriptionId: sub.id,
    clientId: sub.clientId,
    clientName: sub.clientName,
    toolName: sub.toolName,
    toolColor: sub.toolColor,
    utilization: util,
    valueScore: sub.valueScore,
  };

  if (util < thresholds.cancelBelow) {
    return {
      ...base,
      kind: 'cancel',
      confidence: 'High',
      title: `Cancel ${sub.toolName}`,
      detail: `${Math.round(util * 100)}% of included credits used across ${sub.seats} seats. Value score ${sub.valueScore}/100.`,
      monthlySavings: sub.monthlyCost,
    };
  }
  if (util < thresholds.downgradeBelow) {
    return {
      ...base,
      kind: 'downgrade',
      confidence: 'Medium',
      title: `Downgrade ${sub.toolName}`,
      detail: `${Math.round(util * 100)}% utilisation on the ${sub.plan} plan — a smaller plan covers the current workload.`,
      monthlySavings: round(sub.monthlyCost * 0.4),
    };
  }
  if (idleSeats >= thresholds.reclaimMinSeats) {
    return {
      ...base,
      kind: 'reclaim',
      confidence: 'High',
      title: `Reclaim ${idleSeats} idle seats on ${sub.toolName}`,
      detail: `${idleSeats} of ${sub.seats} seats unused for ${thresholds.idleDays}+ days at NZD ${sub.unitCost}/seat.`,
      monthlySavings: round(idleSeats * sub.unitCost),
    };
  }
  if (sub.valueScore < thresholds.reviewScoreBelow) {
    return {
      ...base,
      kind: 'review',
      confidence: 'Medium',
      title: `Review ${sub.toolName} usage`,
      detail: `Value score ${sub.valueScore}/100 — usage is steady but outcomes are thin. Worth a 30-day trial review.`,
      monthlySavings: round(sub.monthlyCost * 0.25),
    };
  }
  return null;
}

export function buildRecommendations(db, subscriptions, thresholds = DEFAULT_THRESHOLDS) {
  return subscriptions
    .map((sub) => {
      const idleSeats = db.seats.filter(
        (seat) => seat.subscriptionId === sub.id && seat.lastActiveDays >= thresholds.idleDays,
      ).length;
      return recommendationFor({ ...sub, idleSeats }, thresholds);
    })
    .filter(Boolean)
    .sort((a, b) => b.monthlySavings - a.monthlySavings);
}

function clientMetrics(db, clientId) {
  const subs = enrichSubscriptions(db, clientId);
  const recommendations = buildRecommendations(db, subs);
  const client = db.clients.find((c) => c.id === clientId);
  const spend = subs.reduce((sum, s) => sum + s.monthlyCost, 0);
  const seats = db.seats.filter((s) => s.clientId === clientId);
  const included = subs.reduce((sum, s) => sum + s.creditsIncluded, 0);
  const used = subs.reduce((sum, s) => sum + s.creditsUsed, 0);
  return {
    spend,
    budget: client.budget,
    budgetPct: client.budget ? spend / client.budget : 0,
    seats: seats.length,
    idleSeats: seats.filter((s) => s.lastActiveDays >= IDLE_AFTER_DAYS).length,
    utilization: included ? used / included : 0,
    savings: recommendations.reduce((sum, r) => sum + r.monthlySavings, 0),
    subscriptions: subs.length,
    openAlerts: db.alerts.filter((a) => a.clientId === clientId && a.status !== 'resolved').length,
  };
}

export function buildOverview(db, clientId = 'all') {
  const subs = enrichSubscriptions(db, clientId);
  const recommendations = buildRecommendations(db, subs);
  const clients = clientId === 'all' ? db.clients : db.clients.filter((c) => c.id === clientId);

  const spend = subs.reduce((sum, s) => sum + s.monthlyCost, 0);
  const budget = clients.reduce((sum, c) => sum + c.budget, 0);
  const seats = db.seats.filter((s) => clientId === 'all' || s.clientId === clientId);
  const included = subs.reduce((sum, s) => sum + s.creditsIncluded, 0);
  const used = subs.reduce((sum, s) => sum + s.creditsUsed, 0);
  const savingsMonthly = recommendations.reduce((sum, r) => sum + r.monthlySavings, 0);

  const monthMap = new Map();
  db.spendHistory
    .filter((h) => clientId === 'all' || h.clientId === clientId)
    .forEach((h) => {
      const entry = monthMap.get(h.month) || { month: h.month, spend: 0, budget: 0 };
      entry.spend += h.spend;
      entry.budget += h.budget;
      monthMap.set(h.month, entry);
    });
  const trend = [...monthMap.values()].sort((a, b) => a.month.localeCompare(b.month));

  const toolMap = new Map();
  subs.forEach((s) => {
    const entry = toolMap.get(s.toolId) || {
      toolId: s.toolId,
      name: s.toolName,
      vendor: s.toolVendor,
      category: s.toolCategory,
      color: s.toolColor,
      spend: 0,
      seats: 0,
      included: 0,
      used: 0,
      valueScores: [],
      subscriptions: 0,
    };
    entry.spend += s.monthlyCost;
    entry.seats += s.seats;
    entry.included += s.creditsIncluded;
    entry.used += s.creditsUsed;
    entry.valueScores.push(s.valueScore);
    entry.subscriptions += 1;
    toolMap.set(s.toolId, entry);
  });
  const byTool = [...toolMap.values()]
    .map((t) => ({
      ...t,
      utilization: t.included ? t.used / t.included : 0,
      valueScore: Math.round(t.valueScores.reduce((a, b) => a + b, 0) / t.valueScores.length),
    }))
    .sort((a, b) => b.spend - a.spend);

  const severityRank = { critical: 0, warning: 1, info: 2 };
  const alerts = db.alerts
    .filter((a) => (clientId === 'all' || a.clientId === clientId) && a.status !== 'resolved')
    .sort((a, b) => severityRank[a.severity] - severityRank[b.severity])
    .map((a) => ({ ...a, clientName: clientFor(db, a.clientId).name }));

  return {
    kpis: {
      monthlySpend: spend,
      budget,
      budgetPct: budget ? spend / budget : 0,
      savingsMonthly,
      savingsAnnual: savingsMonthly * 12,
      seats: seats.length,
      idleSeats: seats.filter((s) => s.lastActiveDays >= IDLE_AFTER_DAYS).length,
      idleSeatCost: subs.reduce((sum, s) => sum + s.idleSeats * s.unitCost, 0),
      utilization: included ? used / included : 0,
      toolCount: toolMap.size,
      clientCount: clients.length,
    },
    trend,
    byTool,
    recommendations: recommendations.slice(0, 5),
    alerts: alerts.slice(0, 4),
    alertCount: alerts.length,
    approvalsPending: db.approvals.filter(
      (a) => (clientId === 'all' || a.clientId === clientId) && a.status === 'pending',
    ).length,
  };
}

export function listClients(db) {
  return db.clients.map((c) => ({ ...c, ...clientMetrics(db, c.id) }));
}

export function listAlerts(db, { clientId = 'all', status = 'all' } = {}) {
  const severityRank = { critical: 0, warning: 1, info: 2 };
  return db.alerts
    .filter((a) => clientId === 'all' || a.clientId === clientId)
    .filter((a) => status === 'all' || a.status === status)
    .sort((a, b) => severityRank[a.severity] - severityRank[b.severity])
    .map((a) => {
      const sub = db.subscriptions.find((s) => s.id === a.subscriptionId);
      const tool = sub ? toolFor(db, sub.toolId) : null;
      return {
        ...a,
        clientName: clientFor(db, a.clientId).name,
        toolName: tool ? tool.name : null,
        toolColor: tool ? tool.color : null,
      };
    });
}

export function listSeats(db, clientId = 'all') {
  return db.seats
    .filter((s) => clientId === 'all' || s.clientId === clientId)
    .map((s) => {
      const tool = toolFor(db, s.toolId);
      const sub = db.subscriptions.find((x) => x.id === s.subscriptionId);
      return {
        ...s,
        toolName: tool.name,
        toolColor: tool.color,
        plan: sub ? sub.plan : '',
        clientName: clientFor(db, s.clientId).name,
        idle: s.lastActiveDays >= IDLE_AFTER_DAYS,
      };
    })
    .sort((a, b) => b.lastActiveDays - a.lastActiveDays);
}

export function listApprovals(db, clientId = 'all') {
  const order = { pending: 0, approved: 1, declined: 2 };
  return db.approvals
    .filter((a) => clientId === 'all' || a.clientId === clientId)
    .map((a) => ({ ...a, clientName: clientFor(db, a.clientId).name }))
    .sort((a, b) => order[a.status] - order[b.status] || b.createdAt.localeCompare(a.createdAt));
}

export { IDLE_AFTER_DAYS };
