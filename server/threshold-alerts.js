import { buildRecommendations, enrichSubscriptions } from './analytics.js';

// Each flagging rule from buildRecommendations maps to one alert. Severity is
// highest for rules that ask for the most drastic action.
export const THRESHOLD_RULES = {
  cancel: { severity: 'critical', type: 'Low utilisation' },
  downgrade: { severity: 'warning', type: 'Low utilisation' },
  reclaim: { severity: 'warning', type: 'Idle seats' },
  review: { severity: 'info', type: 'Low value' },
};

export const alertIdFor = (subscriptionId) => `al_thr_${subscriptionId}`;

const titleFor = (rec) => {
  const used = Math.round(rec.utilization * 100);
  if (rec.kind === 'review') return `${rec.title} — value score ${rec.valueScore}/100`;
  if (rec.kind === 'reclaim') return `${rec.title} — ${used}% utilisation`;
  return `${rec.title} — ${used}% of credits used`;
};

function alertFromRecommendation(rec, now) {
  const rule = THRESHOLD_RULES[rec.kind];
  return {
    id: alertIdFor(rec.subscriptionId),
    clientId: rec.clientId,
    subscriptionId: rec.subscriptionId,
    severity: rule.severity,
    type: rule.type,
    kind: rec.kind,
    source: 'threshold',
    title: titleFor(rec),
    detail: rec.detail,
    utilization: rec.utilization,
    valueScore: rec.valueScore,
    monthlySavings: rec.monthlySavings,
    status: 'open',
    conditionMet: true,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Reconciles the stored alerts with the current flagging logic:
 * raises an alert for every flagged subscription, refreshes existing ones,
 * auto-resolves alerts whose usage recovered and reopens them if it drops again.
 * A manual resolution is respected while the condition holds.
 */
export function syncThresholdAlerts(db, now = new Date().toISOString()) {
  const recommendations = buildRecommendations(db, enrichSubscriptions(db));
  const bySubscription = new Map(recommendations.map((rec) => [rec.subscriptionId, rec]));
  const summary = { created: 0, updated: 0, resolved: 0, reopened: 0 };

  const existing = new Map();
  db.alerts.forEach((alert) => {
    if (alert.source === 'threshold') existing.set(alert.id, alert);
  });

  for (const alert of existing.values()) {
    const rec = bySubscription.get(alert.subscriptionId);

    if (!rec) {
      if (alert.status !== 'resolved') {
        alert.status = 'resolved';
        alert.resolvedAt = now;
        alert.autoResolved = true;
        summary.resolved += 1;
      }
      alert.conditionMet = false;
      alert.updatedAt = now;
      continue;
    }

    const rule = THRESHOLD_RULES[rec.kind];
    const kindChanged = alert.kind !== rec.kind;
    const wasCleared = alert.conditionMet === false;

    Object.assign(alert, {
      severity: rule.severity,
      type: rule.type,
      kind: rec.kind,
      title: titleFor(rec),
      detail: rec.detail,
      utilization: rec.utilization,
      valueScore: rec.valueScore,
      monthlySavings: rec.monthlySavings,
      conditionMet: true,
      updatedAt: now,
    });

    if (alert.status === 'resolved' && (alert.autoResolved || wasCleared)) {
      alert.status = 'open';
      alert.autoResolved = false;
      alert.resolvedAt = null;
      alert.createdAt = now;
      summary.reopened += 1;
    } else if (kindChanged) {
      summary.updated += 1;
    }
  }

  for (const rec of recommendations) {
    if (existing.has(alertIdFor(rec.subscriptionId))) continue;
    db.alerts.push(alertFromRecommendation(rec, now));
    summary.created += 1;
  }

  return summary;
}
