import pool from '../config/database.js';
import InvariantError from '../exceptions/InvariantError.js';

class AuthenticationsService {
  constructor() {
    this._pool = pool;
  }

  // Menyimpan refresh token baru ke database
  async addRefreshToken(token) {
    const query = {
      text: 'INSERT INTO authentications VALUES($1)',
      values: [token],
    };

    await this._pool.query(query);
  }

  // Memeriksa apakah refresh token terdaftar di database
  async verifyRefreshToken(token) {
    const query = {
      text: 'SELECT token FROM authentications WHERE token = $1',
      values: [token],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new InvariantError('Refresh token tidak valid');
    }
  }

  // Menghapus refresh token dari database saat user logout
  async deleteRefreshToken(token) {
    const query = {
      text: 'DELETE FROM authentications WHERE token = $1',
      values: [token],
    };

    await this._pool.query(query);
  }
}

export default new AuthenticationsService();