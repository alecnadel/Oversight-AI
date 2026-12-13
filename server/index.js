import express from 'express';
import { readDb, writeDb } from './db.js';
import {
  buildOverview,
  buildRecommendations,
  listAlerts,
  listApprovals,
  listClients,
  listSeats,
  enrichSubscriptions,
} from './analytics.js';
import { syncThresholdAlerts } from './threshold-alerts.js';

const app = express();
const port = Number(process.env.PORT || 8000);

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'oversight-api' });
});

app.get('/api/overview', (req, res) => {
  const clientId = req.query.clientId || 'all';
  res.json(buildOverview(readDb(), clientId));
});

app.get('/api/clients', (_req, res) => {
  res.json(listClients(readDb()));
});

app.get('/api/subscriptions', (req, res) => {
  const db = readDb();
  const clientId = req.query.clientId || 'all';
  const subscriptions = enrichSubscriptions(db, clientId);
  const signals = new Map(buildRecommendations(db, subscriptions).map((r) => [r.subscriptionId, r]));
  res.json(subscriptions.map((s) => ({ ...s, signal: signals.get(s.id) || null })));
});

app.get('/api/counts', (req, res) => {
  const db = readDb();
  const clientId = req.query.clientId || 'all';
  res.json({
    alerts: db.alerts.filter((a) => (clientId === 'all' || a.clientId === clientId) && a.status !== 'resolved')
      .length,
    approvals: db.approvals.filter(
      (a) => (clientId === 'all' || a.clientId === clientId) && a.status === 'pending',
    ).length,
  });
});

app.get('/api/seats', (req, res) => {
  res.json(listSeats(readDb(), req.query.clientId || 'all'));
});

app.get('/api/alerts', (req, res) => {
  res.json(listAlerts(readDb(), { clientId: req.query.clientId || 'all', status: req.query.status || 'all' }));
});

app.post('/api/alerts/sync', (_req, res) => {
  res.json(writeDb((db) => syncThresholdAlerts(db)));
});

app.patch('/api/alerts/:id', (req, res) => {
  const { status } = req.body || {};
  if (!['open', 'acknowledged', 'resolved'].includes(status)) {
    return res.status(400).json({ error: 'status must be open, acknowledged or resolved' });
  }
  const updated = writeDb((db) => {
    const alert = db.alerts.find((a) => a.id === req.params.id);
    if (!alert) return null;
    alert.status = status;
    alert.updatedAt = new Date().toISOString();
    // A manual resolution is respected until the usage recovers and drops again.
    alert.resolvedAt = status === 'resolved' ? alert.updatedAt : null;
    alert.autoResolved = false;
    return alert;
  });
  if (!updated) return res.status(404).json({ error: 'alert not found' });
  return res.json(updated);
});

app.get('/api/approvals', (req, res) => {
  res.json(listApprovals(readDb(), req.query.clientId || 'all'));
});

app.patch('/api/approvals/:id', (req, res) => {
  const { status, note = '' } = req.body || {};
  if (!['approved', 'declined'].includes(status)) {
    return res.status(400).json({ error: 'status must be approved or declined' });
  }
  const updated = writeDb((db) => {
    const approval = db.approvals.find((a) => a.id === req.params.id);
    if (!approval) return null;
    if (approval.status !== 'pending') return { conflict: true };
    approval.status = status;
    approval.decidedAt = new Date().toISOString().slice(0, 10);
    approval.decisionNote = note || (status === 'approved' ? 'Approved.' : 'Declined.');
    return approval;
  });
  if (!updated) return res.status(404).json({ error: 'approval not found' });
  if (updated.conflict) return res.status(409).json({ error: 'approval already decided' });
  return res.json(updated);
});

app.listen(port, '0.0.0.0', () => {
  console.log(`oversight-api listening on ${port}`);
});
