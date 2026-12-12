
import pool from '../config/database.js';
import InvariantError from '../exceptions/InvariantError.js';
import AuthorizationError from '../exceptions/AuthorizationError.js';
import TokenManager from '../tokenize/TokenManager.js';

class AuthenticationsService {
  constructor() {
    this._pool = pool;
  }

  // Store a hashed refresh token and its session metadata.
  async addRefreshToken(token, userId) {
    const payload = TokenManager.verifyRefreshToken(token);

    if (
      payload.id !== userId ||
      !Number.isInteger(payload.iat) ||
      !Number.isInteger(payload.exp)
    ) {
      throw new InvariantError('Refresh token tidak valid');
    }

    const tokenHash = TokenManager.hashRefreshToken(token);

    const createdAt = new Date(payload.iat * 1000);
    const expiresAt = new Date(payload.exp * 1000);

    const query = {
      text: `
        INSERT INTO authentications (
          token,
          user_id,
          created_at,
          expires_at
        )
        VALUES ($1, $2, $3, $4)
      `,
      values: [
        tokenHash,
        userId,
        createdAt,
        expiresAt,
      ],
    };

    await this._pool.query(query);
  }

  // Verify that a refresh token belongs to an active session.
  async verifyRefreshToken(token) {
    const payload = TokenManager.verifyRefreshToken(token);

    const tokenHash = TokenManager.hashRefreshToken(token);

    const query = {
      text: `
        SELECT
          authentications.user_id,
          users.role
        FROM authentications
        INNER JOIN users
          ON users.id = authentications.user_id
        WHERE authentications.token = $1
          AND authentications.expires_at > CURRENT_TIMESTAMP
      `,
      values: [tokenHash],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new InvariantError(
        'Refresh token tidak valid atau telah kedaluwarsa'
      );
    }

    const session = result.rows[0];

    if (session.user_id !== payload.id) {
      throw new InvariantError('Refresh token tidak valid');
    }

    return {
      id: session.user_id,
      role: session.role,
    };
  }

  // Revoke a session owned by the authenticated user.
  async deleteRefreshToken(token, userId) {
    const session = await this.verifyRefreshToken(token);

    if (session.id !== userId) {
      throw new AuthorizationError(
        'Anda tidak memiliki akses terhadap refresh token ini'
      );
    }

    const tokenHash = TokenManager.hashRefreshToken(token);

    const query = {
      text: `
        DELETE FROM authentications
        WHERE token = $1
          AND user_id = $2
        RETURNING user_id
      `,
      values: [tokenHash, userId],
    };

    const result = await this._pool.query(query);

    if (!result.rowCount) {
      throw new InvariantError('Refresh token tidak valid');
    }
  }
}

export default new AuthenticationsService();
