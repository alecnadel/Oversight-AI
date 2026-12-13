import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSession,
  clearedCookie,
  destroySession,
  hashPassword,
  parseCookies,
  sessionCookie,
  userFromRequest,
  verifyPassword,
} from './auth.js';

const dbWithUser = () => ({
  users: [{ id: 'usr_1', email: 'a@b.co', name: 'A B' }],
  sessions: [],
});

describe('password hashing', () => {
  test('verifies the right password and rejects the wrong one', () => {
    const { salt, hash } = hashPassword('correct horse battery');
    assert.equal(verifyPassword('correct horse battery', salt, hash), true);
    assert.equal(verifyPassword('wrong password', salt, hash), false);
  });

  test('salts each hash separately', () => {
    const first = hashPassword('same password');
    const second = hashPassword('same password');
    assert.notEqual(first.salt, second.salt);
    assert.notEqual(first.hash, second.hash);
  });
});

describe('sessions', () => {
  test('a session token resolves to its user', () => {
    const db = dbWithUser();
    const token = createSession(db, 'usr_1');
    const req = { headers: { cookie: `other=1; oversight_sid=${token}` } };

    assert.equal(userFromRequest(db, req).id, 'usr_1');
  });

  test('a bearer token authenticates without a cookie', () => {
    const db = dbWithUser();
    const token = createSession(db, 'usr_1');
    const req = { headers: { authorization: `Bearer ${token}` } };

    assert.equal(userFromRequest(db, req).id, 'usr_1');
    assert.equal(userFromRequest(db, { headers: { authorization: 'Bearer nope' } }), null);
  });

  test('expired sessions and unknown tokens resolve to nobody', () => {
    const db = dbWithUser();
    const token = createSession(db, 'usr_1');
    db.sessions[0].expiresAt = Date.now() - 1000;

    assert.equal(userFromRequest(db, { headers: { cookie: `oversight_sid=${token}` } }), null);
    assert.equal(userFromRequest(db, { headers: { cookie: 'oversight_sid=nope' } }), null);
    assert.equal(userFromRequest(db, { headers: {} }), null);
  });

  test('signing out destroys the session', () => {
    const db = dbWithUser();
    const token = createSession(db, 'usr_1');
    destroySession(db, token);
    assert.equal(userFromRequest(db, { headers: { cookie: `oversight_sid=${token}` } }), null);
  });

  test('cookies are HttpOnly and expire on sign-out', () => {
    assert.match(sessionCookie('abc'), /HttpOnly/);
    assert.match(sessionCookie('abc'), /Path=\//);
    assert.match(clearedCookie(), /Max-Age=0/);
  });

  test('parses a cookie header with several cookies', () => {
    assert.deepEqual(parseCookies('a=1; b=two%20words'), { a: '1', b: 'two words' });
    assert.deepEqual(parseCookies(''), {});
  });
});
