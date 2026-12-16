import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
import {
  clearedCookie,
  createSession,
  destroySession,
  hashPassword,
  publicUser,
  sessionCookie,
  sessionToken,
  userFromRequest,
  verifyPassword,
} from './auth.js';
import {
  analyzeWorkspace,
  newWorkspace,
  normalizeSettings,
  normalizeSubscription,
  recordCheckin,
  withDerived,
} from './workspace.js';

const app = express();
const port = Number(process.env.PORT || 8000);

app.use(express.json());

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireUser(req, res, next) {
  const user = userFromRequest(readDb(), req);
  if (!user) return res.status(401).json({ error: 'Sign in to open your workspace' });
  req.userId = user.id;
  return next();
}

const workspaceOf = (db, userId) => db.users.find((user) => user.id === userId).workspace;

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

// --- Accounts -----------------------------------------------------------------

app.post('/api/auth/signup', (req, res) => {
  const { name = '', email = '', password = '', accountType = 'business', company = '' } = req.body || {};
  const cleanName = String(name).trim();
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanCompany = String(company).trim();

  if (!cleanName) return res.status(400).json({ error: 'Tell us your name' });
  if (!EMAIL.test(cleanEmail)) return res.status(400).json({ error: 'Enter a valid email address' });
  if (String(password).length < 8) return res.status(400).json({ error: 'Use at least 8 characters for the password' });
  if (!['individual', 'business'].includes(accountType)) {
    return res.status(400).json({ error: 'Choose individual or business' });
  }
  if (accountType === 'business' && !cleanCompany) {
    return res.status(400).json({ error: 'Add your business name' });
  }

  const result = writeDb((db) => {
    if (db.users.some((user) => user.email === cleanEmail)) return { conflict: true };
    const { salt, hash } = hashPassword(String(password));
    const user = {
      id: `usr_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      email: cleanEmail,
      name: cleanName,
      accountType,
      company: accountType === 'business' ? cleanCompany : '',
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
      workspace: newWorkspace(),
    };
    db.users.push(user);
    return { user: publicUser(user), token: createSession(db, user.id) };
  });

  if (result.conflict) return res.status(409).json({ error: 'An account with that email already exists' });
  res.setHeader('Set-Cookie', sessionCookie(result.token));
  return res.status(201).json({ user: result.user, token: result.token });
});

app.post('/api/auth/signin', (req, res) => {
  const { email = '', password = '' } = req.body || {};
  const cleanEmail = String(email).trim().toLowerCase();

  const result = writeDb((db) => {
    const user = db.users.find((entry) => entry.email === cleanEmail);
    if (!user || !verifyPassword(String(password), user.passwordSalt, user.passwordHash)) return null;
    return { user: publicUser(user), token: createSession(db, user.id) };
  });

  if (!result) return res.status(401).json({ error: 'Email or password is incorrect' });
  res.setHeader('Set-Cookie', sessionCookie(result.token));
  return res.json({ user: result.user, token: result.token });
});

app.post('/api/auth/signout', (req, res) => {
  const token = sessionToken(req);
  if (token) writeDb((db) => destroySession(db, token));
  res.setHeader('Set-Cookie', clearedCookie());
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = userFromRequest(readDb(), req);
  res.json({ user: user ? publicUser(user) : null });
});

app.delete('/api/auth/account', requireUser, (req, res) => {
  writeDb((db) => {
    db.users = db.users.filter((user) => user.id !== req.userId);
    db.sessions = db.sessions.filter((session) => session.userId !== req.userId);
  });
  res.setHeader('Set-Cookie', clearedCookie());
  res.json({ ok: true });
});

// --- Self-serve workspace -----------------------------------------------------

app.get('/api/workspace', requireUser, (req, res) => {
  const db = readDb();
  const user = db.users.find((entry) => entry.id === req.userId);
  res.json({ user: publicUser(user), ...analyzeWorkspace(user.workspace) });
});

app.post('/api/workspace/subscriptions', requireUser, (req, res) => {
  const parsed = normalizeSubscription(req.body || {});
  if (parsed.error) return res.status(400).json({ error: parsed.error });

  const result = writeDb((db) => {
    const workspace = workspaceOf(db, req.userId);
    const now = new Date().toISOString();
    const subscription = {
      id: `ws_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      ...parsed.value,
      createdAt: now,
      updatedAt: now,
    };
    workspace.subscriptions.push(subscription);
    recordCheckin(workspace, analyzeWorkspace(workspace));
    return { subscription: withDerived(subscription), analysis: analyzeWorkspace(workspace) };
  });
  return res.status(201).json(result);
});

app.patch('/api/workspace/subscriptions/:id', requireUser, (req, res) => {
  const parsed = normalizeSubscription(req.body || {});
  if (parsed.error) return res.status(400).json({ error: parsed.error });

  const result = writeDb((db) => {
    const workspace = workspaceOf(db, req.userId);
    const subscription = workspace.subscriptions.find((entry) => entry.id === req.params.id);
    if (!subscription) return null;
    Object.assign(subscription, parsed.value, { updatedAt: new Date().toISOString() });
    recordCheckin(workspace, analyzeWorkspace(workspace));
    return { subscription: withDerived(subscription), analysis: analyzeWorkspace(workspace) };
  });

  if (!result) return res.status(404).json({ error: 'Subscription not found' });
  return res.json(result);
});

app.delete('/api/workspace/subscriptions/:id', requireUser, (req, res) => {
  const result = writeDb((db) => {
    const workspace = workspaceOf(db, req.userId);
    const before = workspace.subscriptions.length;
    workspace.subscriptions = workspace.subscriptions.filter((entry) => entry.id !== req.params.id);
    if (workspace.subscriptions.length === before) return null;
    recordCheckin(workspace, analyzeWorkspace(workspace));
    return { analysis: analyzeWorkspace(workspace) };
  });

  if (!result) return res.status(404).json({ error: 'Subscription not found' });
  return res.json(result);
});

app.put('/api/workspace/settings', requireUser, (req, res) => {
  const parsed = normalizeSettings(req.body || {});
  if (parsed.error) return res.status(400).json({ error: parsed.error });

  const result = writeDb((db) => {
    const workspace = workspaceOf(db, req.userId);
    workspace.settings = parsed.value;
    return { settings: parsed.value, analysis: analyzeWorkspace(workspace) };
  });
  return res.json(result);
});

app.post('/api/workspace/checkins', requireUser, (req, res) => {
  // An explicit date lets a user backfill a check-in they missed.
  const requested = String((req.body || {}).date || '');
  const day = /^\d{4}-\d{2}-\d{2}$/.test(requested) && !Number.isNaN(Date.parse(requested)) ? requested : undefined;

  const result = writeDb((db) => {
    const workspace = workspaceOf(db, req.userId);
    if (!workspace.subscriptions.length) return { error: 'Add a subscription before logging a check-in' };
    const analysis = analyzeWorkspace(workspace);
    const checkin = recordCheckin(workspace, analysis, day);
    return { checkin, analysis: analyzeWorkspace(workspace) };
  });

  if (result.error) return res.status(400).json({ error: result.error });
  return res.status(201).json(result);
});

// Production serves the built SPA from the same origin as the API, so one Node
// process runs the whole app. In development the Vite dev server serves the
// frontend and proxies /api here, so there is no dist directory and this is skipped.
const webDist = fileURLToPath(new URL('../web/dist/', import.meta.url));
if (fs.existsSync(path.join(webDist, 'index.html'))) {
  app.use(express.static(webDist, { index: false }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    return res.sendFile(path.join(webDist, 'index.html'));
  });
}

app.listen(port, '0.0.0.0', () => {
  console.log(`oversight-api listening on ${port}`);
});
