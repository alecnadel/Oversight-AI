import { DEFAULT_THRESHOLDS, recommendationFor } from './analytics.js';

const round = (n) => Math.round(n * 100) / 100;

// Stored as percentages so the settings form and the API speak the same units.
export const DEFAULT_SETTINGS = {
  cancelBelowPct: 25,
  downgradeBelowPct: 45,
  reclaimMinSeats: 2,
  reviewScoreBelow: 55,
  idleDays: 21,
};

export const CATEGORIES = ['Assistant', 'Coding', 'Writing', 'Design', 'Research', 'Meetings', 'Analytics', 'Other'];

const CATEGORY_COLORS = {
  Assistant: '#10a37f',
  Coding: '#2563eb',
  Writing: '#b45309',
  Design: '#db2777',
  Research: '#7c3aed',
  Meetings: '#0891b2',
  Analytics: '#0f766e',
  Other: '#64748b',
};

export const newWorkspace = () => ({
  settings: { ...DEFAULT_SETTINGS },
  subscriptions: [],
  checkins: [],
});

export function valueScoreFor(sub) {
  const usefulness = Math.min(5, Math.max(1, Math.round(Number(sub.usefulness) || 3)));
  return Math.round(60 * sub.utilization + 40 * ((usefulness - 1) / 4));
}

export function withDerived(sub) {
  const seats = Math.max(1, Math.round(Number(sub.seats) || 1));
  const monthlyCost = Math.max(0, Number(sub.monthlyCost) || 0);
  const creditsIncluded = Math.max(0, Math.round(Number(sub.creditsIncluded) || 0));
  const creditsUsed = Math.max(0, Math.round(Number(sub.creditsUsed) || 0));
  const usagePercent = Math.min(100, Math.max(0, Number(sub.usagePercent) || 0));
  const idleSeats = Math.min(seats, Math.max(0, Math.round(Number(sub.idleSeats) || 0)));
  const utilization =
    creditsIncluded > 0 ? Math.min(1, creditsUsed / creditsIncluded) : usagePercent / 100;

  const normalized = {
    ...sub,
    seats,
    monthlyCost,
    creditsIncluded,
    creditsUsed,
    usagePercent,
    idleSeats,
    utilization,
    unitCost: monthlyCost / seats,
    toolColor: CATEGORY_COLORS[sub.category] || CATEGORY_COLORS.Other,
  };
  return { ...normalized, valueScore: valueScoreFor(normalized) };
}

const thresholdsFrom = (settings = {}) => ({
  ...DEFAULT_THRESHOLDS,
  cancelBelow: (settings.cancelBelowPct ?? DEFAULT_SETTINGS.cancelBelowPct) / 100,
  downgradeBelow: (settings.downgradeBelowPct ?? DEFAULT_SETTINGS.downgradeBelowPct) / 100,
  reclaimMinSeats: settings.reclaimMinSeats ?? DEFAULT_SETTINGS.reclaimMinSeats,
  reviewScoreBelow: settings.reviewScoreBelow ?? DEFAULT_SETTINGS.reviewScoreBelow,
  idleDays: settings.idleDays ?? DEFAULT_SETTINGS.idleDays,
});

export function analyzeWorkspace(workspace = {}) {
  const settings = { ...DEFAULT_SETTINGS, ...(workspace.settings || {}) };
  const thresholds = thresholdsFrom(settings);
  const subscriptions = (workspace.subscriptions || []).map(withDerived);
  const recommendations = subscriptions
    .map((sub) => recommendationFor({ ...sub, clientName: 'Your workspace' }, thresholds))
    .filter(Boolean)
    .sort((a, b) => b.monthlySavings - a.monthlySavings);

  const spend = subscriptions.reduce((sum, sub) => sum + sub.monthlyCost, 0);
  const savingsMonthly = recommendations.reduce((sum, rec) => sum + rec.monthlySavings, 0);
  const included = subscriptions.reduce((sum, sub) => sum + sub.creditsIncluded, 0);
  const used = subscriptions.reduce((sum, sub) => sum + sub.creditsUsed, 0);
  const seats = subscriptions.reduce((sum, sub) => sum + sub.seats, 0);
  const idleSeats = subscriptions.reduce((sum, sub) => sum + sub.idleSeats, 0);
  const idleSeatCost = subscriptions.reduce((sum, sub) => sum + sub.idleSeats * sub.unitCost, 0);
  const avgValue = subscriptions.length
    ? Math.round(subscriptions.reduce((sum, sub) => sum + sub.valueScore, 0) / subscriptions.length)
    : 0;
  // Credit totals when they are tracked, otherwise the reported usage per tool.
  const utilization = included
    ? used / included
    : subscriptions.length
      ? subscriptions.reduce((sum, sub) => sum + sub.utilization, 0) / subscriptions.length
      : 0;

  return {
    settings,
    thresholds,
    subscriptions,
    recommendations,
    checkins: workspace.checkins || [],
    kpis: {
      spend: round(spend),
      savingsMonthly: round(savingsMonthly),
      savingsAnnual: round(savingsMonthly * 12),
      spendAfterActions: round(Math.max(0, spend - savingsMonthly)),
      utilization,
      seats,
      idleSeats,
      idleSeatCost: round(idleSeatCost),
      toolCount: subscriptions.length,
      avgValue,
      flagged: recommendations.length,
    },
  };
}

// The prototype prices in NZD, so a "today" check-in follows the NZ calendar day.
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Pacific/Auckland' });

export function recordCheckin(workspace, analysis, day = today()) {
  const entry = {
    date: day,
    spend: analysis.kpis.spend,
    savings: analysis.kpis.savingsMonthly,
    utilization: Math.round(analysis.kpis.utilization * 1000) / 1000,
    seats: analysis.kpis.seats,
    idleSeats: analysis.kpis.idleSeats,
    tools: analysis.kpis.toolCount,
  };
  workspace.checkins = workspace.checkins || [];
  const existing = workspace.checkins.findIndex((checkin) => checkin.date === day);
  if (existing >= 0) workspace.checkins[existing] = entry;
  else workspace.checkins.push(entry);
  workspace.checkins.sort((a, b) => a.date.localeCompare(b.date));
  if (workspace.checkins.length > 24) workspace.checkins = workspace.checkins.slice(-24);
  return entry;
}

export function normalizeSubscription(body = {}) {
  const toolName = String(body.toolName || '').trim();
  if (!toolName) return { error: 'Give the subscription a name' };

  const number = (value, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
  };

  const seats = Math.max(1, Math.round(number(body.seats, 1)));
  const creditsIncluded = Math.round(number(body.creditsIncluded));
  const creditsUsed = Math.round(number(body.creditsUsed));
  if (creditsIncluded > 0 && creditsUsed > creditsIncluded) {
    return { error: 'Credits used cannot be higher than credits included' };
  }

  return {
    value: {
      toolName: toolName.slice(0, 80),
      vendor: String(body.vendor || '').trim().slice(0, 80),
      category: CATEGORIES.includes(body.category) ? body.category : 'Other',
      plan: String(body.plan || '').trim().slice(0, 60) || 'Standard',
      seats,
      monthlyCost: Math.round(number(body.monthlyCost) * 100) / 100,
      creditsIncluded,
      creditsUsed,
      usagePercent: Math.min(100, Math.round(number(body.usagePercent))),
      idleSeats: Math.min(seats, Math.round(number(body.idleSeats))),
      usefulness: Math.min(5, Math.max(1, Math.round(number(body.usefulness, 3)))),
      renewalDate: String(body.renewalDate || '').trim().slice(0, 10),
      notes: String(body.notes || '').trim().slice(0, 500),
    },
  };
}

export function normalizeSettings(body = {}) {
  const number = (value, fallback) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const settings = {
    cancelBelowPct: Math.min(100, Math.max(1, Math.round(number(body.cancelBelowPct, DEFAULT_SETTINGS.cancelBelowPct)))),
    downgradeBelowPct: Math.min(100, Math.max(1, Math.round(number(body.downgradeBelowPct, DEFAULT_SETTINGS.downgradeBelowPct)))),
    reclaimMinSeats: Math.min(50, Math.max(1, Math.round(number(body.reclaimMinSeats, DEFAULT_SETTINGS.reclaimMinSeats)))),
    reviewScoreBelow: Math.min(100, Math.max(1, Math.round(number(body.reviewScoreBelow, DEFAULT_SETTINGS.reviewScoreBelow)))),
    idleDays: Math.min(120, Math.max(1, Math.round(number(body.idleDays, DEFAULT_SETTINGS.idleDays)))),
  };

  if (settings.cancelBelowPct >= settings.downgradeBelowPct) {
    return { error: 'The cancellation threshold must be below the downgrade threshold' };
  }
  return { value: settings };
}
