import crypto from 'node:crypto';

const SESSION_DAYS = 30;
const COOKIE = 'oversight_sid';

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(password, salt, 64).toString('hex') };
}

export function verifyPassword(password, salt, hash) {
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export function parseCookies(header = '') {
  const jar = {};
  for (const part of String(header).split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    if (key) jar[key] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return jar;
}

export function createSession(db, userId) {
  db.sessions = db.sessions || [];
  const now = Date.now();
  db.sessions = db.sessions.filter((session) => session.expiresAt > now);
  const token = crypto.randomBytes(32).toString('hex');
  db.sessions.push({
    token,
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: now + SESSION_DAYS * 24 * 60 * 60 * 1000,
  });
  return token;
}

export function destroySession(db, token) {
  db.sessions = (db.sessions || []).filter((session) => session.token !== token);
}

export const sessionCookie = (token) =>
  `${COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_DAYS * 24 * 60 * 60}`;

export const clearedCookie = () => `${COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`;

// The session travels either as an HttpOnly cookie (same-origin deployments) or as
// a bearer token (SPA clients, and iframes where third-party cookies are blocked).
export const sessionToken = (req) => {
  const header = String(req.headers.authorization || '');
  if (header.startsWith('Bearer ')) {
    const bearer = header.slice(7).trim();
    if (bearer) return bearer;
  }
  return parseCookies(req.headers.cookie)[COOKIE] || null;
};

export function userFromRequest(db, req) {
  const token = sessionToken(req);
  if (!token) return null;
  const session = (db.sessions || []).find(
    (entry) => entry.token === token && entry.expiresAt > Date.now(),
  );
  if (!session) return null;
  return db.users.find((user) => user.id === session.userId) || null;
}

export const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  accountType: user.accountType,
  company: user.company,
  createdAt: user.createdAt,
});
