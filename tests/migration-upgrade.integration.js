
import 'dotenv/config';
import assert from 'node:assert/strict';
import pool from '../src/config/database.js';
import TokenManager from '../src/tokenize/TokenManager.js';

const BASE_URL = 'http://127.0.0.1:3001';
const PASSWORD = 'LegacyTest123!';
const results = [];

const legacyUsers = [
  {
    id: 'user-legacy-test-a',
    email: 'legacy-a@example.com',
  },
  {
    id: 'user-legacy-test-b',
    email: 'legacy-b@example.com',
  },
];

async function request(method, body, token) {
  const headers = {
    'Content-Type': 'application/json',
    'Connection': 'close',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `${BASE_URL}/authentications`,
    {
      method,
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    }
  );

  return {
    status: response.status,
    body: await response.json(),
  };
}

async function test(name, callback) {
  try {
    await callback();

    results.push({
      test: name,
      status: 'PASS',
    });

    console.log(`PASS: ${name}`);

  } catch (error) {
    results.push({
      test: name,
      status: 'FAIL',
    });

    console.error(`FAIL: ${name}`);
    throw error;
  }
}

try {
  const database = await pool.query(`
    SELECT
      current_database() AS database,
      (SELECT COUNT(*)::int FROM users) AS users,
      (SELECT COUNT(*)::int FROM authentications) AS tokens,
      (SELECT COUNT(*)::int FROM pgmigrations) AS migrations
  `);

  const state = database.rows[0];

  assert.equal(state.database, 'openjobdb_personal_test');
  assert.equal(state.users, 2);
  assert.equal(state.tokens, 0);
  assert.equal(state.migrations, 11);

  console.log('UPGRADED TEST DATABASE CONFIRMED');

  for (const user of legacyUsers) {
    let session;

    await test(`Login ${user.email}`, async () => {
      const result = await request('POST', {
        email: user.email,
        password: PASSWORD,
      });

      assert.equal(result.status, 200);

      session = result.body.data;

      assert.ok(session.accessToken);
      assert.ok(session.refreshToken);

      const payload = TokenManager.verifyAccessToken(
        session.accessToken
      );

      assert.equal(payload.id, user.id);
    });

    await test(`Verify new session ${user.email}`, async () => {
      const hash = TokenManager.hashRefreshToken(
        session.refreshToken
      );

      const stored = await pool.query(`
        SELECT token, user_id, created_at, expires_at
        FROM authentications
        WHERE token = $1
      `, [hash]);

      assert.equal(stored.rowCount, 1);
      assert.equal(stored.rows[0].user_id, user.id);
      assert.equal(stored.rows[0].token.length, 64);

      assert.notEqual(
        stored.rows[0].token,
        session.refreshToken
      );

      const payload = TokenManager.verifyRefreshToken(
        session.refreshToken
      );

      assert.equal(
        payload.exp - payload.iat,
        604800
      );

      assert.equal(
        stored.rows[0].expires_at.getTime(),
        payload.exp * 1000
      );
    });

    await test(`Refresh session ${user.email}`, async () => {
      const result = await request('PUT', {
        refreshToken: session.refreshToken,
      });

      assert.equal(result.status, 200);

      const payload = TokenManager.verifyAccessToken(
        result.body.data.accessToken
      );

      assert.equal(payload.id, user.id);
    });

    await test(`Logout ${user.email}`, async () => {
      const result = await request(
        'DELETE',
        {
          refreshToken: session.refreshToken,
        },
        session.accessToken
      );

      assert.equal(result.status, 200);
    });

    await test(`Reject revoked session ${user.email}`, async () => {
      const result = await request('PUT', {
        refreshToken: session.refreshToken,
      });

      assert.equal(result.status, 400);
    });
  }

  await test('Preserve users after authentication', async () => {
    const result = await pool.query(`
      SELECT COUNT(*)::int AS total
      FROM users
      WHERE id IN ($1, $2)
    `, legacyUsers.map(user => user.id));

    assert.equal(result.rows[0].total, 2);
  });

  await test('No remaining refresh tokens', async () => {
    const result = await pool.query(`
      SELECT COUNT(*)::int AS total
      FROM authentications
    `);

    assert.equal(result.rows[0].total, 0);
  });

  console.log('ALL MIGRATION UPGRADE API TESTS COMPLETED');

} catch (error) {
  console.error('TEST FAILED:', error.message);
  console.error('ERROR CAUSE:', error.cause);
  process.exitCode = 1;

} finally {
  console.table(results);

  const passed = results.filter(
    item => item.status === 'PASS'
  ).length;

  console.log(`PASSED: ${passed}/12`);

  await pool.end();
}
