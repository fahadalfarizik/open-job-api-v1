
import 'dotenv/config';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import pool from '../src/config/database.js';
import TokenManager from '../src/tokenize/TokenManager.js';

const BASE_URL = 'http://127.0.0.1:3001';
const suffix = randomUUID();
const password = 'PersonalTest123!';
const results = [];

const emailA = `test-a-${suffix}@example.com`;
const emailB = `test-b-${suffix}@example.com`;

let userA;
let userB;

async function request(method, path, body, token) {
  const headers = {
    'Content-Type': 'application/json',
    'Connection': 'close',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined
      ? undefined
      : JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });

  return {
    status: response.status,
    body: await response.json(),
  };
}

async function test(name, callback) {
  try {
    await callback();
    results.push({ test: name, status: 'PASS' });
    console.log(`PASS: ${name}`);
  } catch (error) {
    results.push({ test: name, status: 'FAIL' });
    console.log(`FAIL: ${name}`);
    throw error;
  }
}

async function verifyDatabase() {
  const result = await pool.query(
    'SELECT current_database() AS database'
  );

  assert.equal(
    result.rows[0].database,
    'openjobdb_personal_test'
  );
}

async function findSession(token) {
  const hash = TokenManager.hashRefreshToken(token);

  return pool.query(
    'SELECT * FROM authentications WHERE token = $1',
    [hash]
  );
}

try {
  await verifyDatabase();

  console.log('TEST DATABASE CONFIRMED');

  await test('Register user A', async () => {
    const result = await request('POST', '/users', {
      name: 'Personal Test A',
      email: emailA,
      password,
    });

    assert.equal(result.status, 201);

    const stored = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [emailA]
    );

    assert.equal(stored.rowCount, 1);
  });

  await test('Register user B', async () => {
    const result = await request('POST', '/users', {
      name: 'Personal Test B',
      email: emailB,
      password,
    });

    assert.equal(result.status, 201);

    const stored = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [emailB]
    );

    assert.equal(stored.rowCount, 1);
  });

  await test('Login user A', async () => {
    const result = await request(
      'POST', '/authentications',
      { email: emailA, password }
    );

    assert.equal(result.status, 200);
    userA = result.body.data;
    assert.ok(userA.accessToken);
    assert.ok(userA.refreshToken);
  });

  await test('Login user B', async () => {
    const result = await request(
      'POST', '/authentications',
      { email: emailB, password }
    );

    assert.equal(result.status, 200);
    userB = result.body.data;
    assert.ok(userB.accessToken);
    assert.ok(userB.refreshToken);
  });

  await test('Reject wrong password', async () => {
    const result = await request(
      'POST', '/authentications',
      {
        email: emailA,
        password: 'WrongPassword123!',
      }
    );

    assert.equal(result.status, 401);
  });

  await test('Multiple login produces unique tokens', async () => {
    const result = await request(
      'POST', '/authentications',
      { email: emailA, password }
    );

    assert.equal(result.status, 200);

    assert.notEqual(
      result.body.data.refreshToken,
      userA.refreshToken
    );
  });

  await test('Raw refresh token is not stored', async () => {
    const result = await pool.query(
      'SELECT token FROM authentications WHERE token = $1',
      [userA.refreshToken]
    );

    assert.equal(result.rowCount, 0);
  });

  await test('SHA-256 token hash is stored', async () => {
    const result = await findSession(userA.refreshToken);

    assert.equal(result.rowCount, 1);
    assert.equal(result.rows[0].token.length, 64);
  });

  await test('Token owner matches registered user', async () => {
    const result = await findSession(userA.refreshToken);

    assert.equal(result.rowCount, 1);

    const owner = await pool.query(
      'SELECT email FROM users WHERE id = $1',
      [result.rows[0].user_id]
    );

    assert.equal(owner.rowCount, 1);
    assert.equal(owner.rows[0].email, emailA);
  });

  await test('Expiration metadata matches JWT', async () => {
    const payload = TokenManager.verifyRefreshToken(
      userA.refreshToken
    );

    const result = await findSession(userA.refreshToken);

    assert.equal(result.rowCount, 1);

    const session = result.rows[0];

    assert.equal(
      session.created_at.getTime(),
      payload.iat * 1000
    );

    assert.equal(
      session.expires_at.getTime(),
      payload.exp * 1000
    );
  });

  await test('Refresh access token', async () => {
    const result = await request(
      'PUT', '/authentications',
      { refreshToken: userA.refreshToken }
    );

    assert.equal(result.status, 200);
    assert.ok(result.body.data.accessToken);

    const refreshed = TokenManager.verifyAccessToken(
      result.body.data.accessToken
    );

    const original = TokenManager.verifyAccessToken(
      userA.accessToken
    );

    assert.equal(refreshed.id, original.id);
  });

  await test('Reject invalid refresh token', async () => {
    const result = await request(
      'PUT', '/authentications',
      { refreshToken: 'invalid-token' }
    );

    assert.equal(result.status, 400);
  });

  await test('Reject expired refresh token', async () => {
    const payload = TokenManager.verifyRefreshToken(
      userA.refreshToken
    );

    const expiredToken = jwt.sign(
      { id: payload.id, role: payload.role },
      process.env.REFRESH_TOKEN_KEY,
      {
        algorithm: 'HS256',
        expiresIn: -60,
        jwtid: randomUUID(),
      }
    );

    const expiredPayload = jwt.decode(expiredToken);

    await pool.query(`
      INSERT INTO authentications (
        token, user_id, created_at, expires_at
      )
      VALUES ($1, $2, $3, $4)
    `, [
      TokenManager.hashRefreshToken(expiredToken),
      payload.id,
      new Date((expiredPayload.exp - 3600) * 1000),
      new Date(expiredPayload.exp * 1000),
    ]);

    const result = await request(
      'PUT', '/authentications',
      { refreshToken: expiredToken }
    );

    assert.equal(result.status, 400);
  });

  await test('Reject logout without access token', async () => {
    const result = await request(
      'DELETE', '/authentications',
      { refreshToken: userA.refreshToken }
    );

    assert.equal(result.status, 401);
  });

  await test('Reject cross-user logout', async () => {
    const result = await request(
      'DELETE', '/authentications',
      { refreshToken: userB.refreshToken },
      userA.accessToken
    );

    assert.equal(result.status, 403);
  });

  await test('Victim session remains valid', async () => {
    const result = await request(
      'PUT', '/authentications',
      { refreshToken: userB.refreshToken }
    );

    assert.equal(result.status, 200);
  });

  await test('Logout own session', async () => {
    const result = await request(
      'DELETE', '/authentications',
      { refreshToken: userA.refreshToken },
      userA.accessToken
    );

    assert.equal(result.status, 200);

    const stored = await findSession(userA.refreshToken);

    assert.equal(stored.rowCount, 0);
  });

  await test('Reject revoked refresh token', async () => {
    const result = await request(
      'PUT', '/authentications',
      { refreshToken: userA.refreshToken }
    );

    assert.equal(result.status, 400);
  });

  await test('Other user session remains active', async () => {
    const result = await request(
      'PUT', '/authentications',
      { refreshToken: userB.refreshToken }
    );

    assert.equal(result.status, 200);
  });

  await test('Reject repeated logout', async () => {
    const result = await request(
      'DELETE', '/authentications',
      { refreshToken: userA.refreshToken },
      userA.accessToken
    );

    assert.equal(result.status, 400);
  });

  console.log('ALL AUTHENTICATION TESTS COMPLETED');

} catch (error) {
  console.error('TEST FAILED:', error.message);
  console.error('ERROR CAUSE:', error.cause);
  process.exitCode = 1;

} finally {
  console.table(results);

  const passed = results.filter(
    item => item.status === 'PASS'
  ).length;

  console.log(`PASSED: ${passed}/20`);

  try {
    await verifyDatabase();

    await pool.query(
      'DELETE FROM users WHERE email IN ($1, $2)',
      [emailA, emailB]
    );

    console.log('TEST USERS AND SESSIONS CLEANED UP');

  } catch (error) {
    console.error('CLEANUP FAILED:', error.message);
    process.exitCode = 1;

  } finally {
    await pool.end();
  }
}
