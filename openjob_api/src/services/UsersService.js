
import { nanoid } from 'nanoid';
import bcrypt from 'bcrypt';
import pool from '../config/database.js';
import InvariantError from '../exceptions/InvariantError.js';
import NotFoundError from '../exceptions/NotFoundError.js';
import AuthenticationError from '../exceptions/AuthenticationError.js';

class UsersService {
  constructor() {
    this._pool = pool;
  }

  // Menambahkan pengguna baru
  async addUser({ name, email, password }) {
    await this.verifyNewEmail(email);

    const id = `user-${nanoid(16)}`;
    const hashedPassword = await bcrypt.hash(password, 10);
    const role = 'user';
    const createdAt = new Date().toISOString();
    const updatedAt = createdAt;

    const query = {
      text: `
        INSERT INTO users (
          id,
          fullname,
          email,
          password,
          role,
          created_at,
          updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id
      `,
      values: [
        id,
        name,
        email,
        hashedPassword,
        role,
        createdAt,
        updatedAt,
      ],
    };

    try {
      const result = await this._pool.query(query);

      if (!result.rows.length) {
        throw new InvariantError('User gagal ditambahkan');
      }

      return result.rows[0].id;
    } catch (error) {
      if (
        error.code === '23505' &&
        error.constraint === 'users_email_key'
      ) {
        throw new InvariantError(
          'Gagal menambahkan user. Email sudah digunakan.'
        );
      }

      throw error;
    }
  }

  // Memastikan email belum terdaftar
  async verifyNewEmail(email) {
    const query = {
      text: 'SELECT id FROM users WHERE email = $1',
      values: [email],
    };

    const result = await this._pool.query(query);

    if (result.rows.length > 0) {
      throw new InvariantError(
        'Gagal menambahkan user. Email sudah digunakan.'
      );
    }
  }

  // Mendapatkan detail pengguna berdasarkan ID
  async getUserById(userId) {
    const query = {
      text: `
        SELECT
          id,
          fullname AS name,
          email,
          role,
          created_at AS "createdAt",
          updated_at AS "updatedAt"
        FROM users
        WHERE id = $1
      `,
      values: [userId],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new NotFoundError('User tidak ditemukan');
    }

    return result.rows[0];
  }
    // Memperbarui data pengguna berdasarkan ID
  async updateUserById(userId, { name, email }) {
    const updatedAt = new Date().toISOString();

    const query = {
      text: `
        UPDATE users
        SET
          fullname = COALESCE($1, fullname),
          email = COALESCE($2, email),
          updated_at = $3
        WHERE id = $4
        RETURNING id
      `,
      values: [
        name ?? null,
        email ?? null,
        updatedAt,
        userId,
      ],
    };

    try {
      const result = await this._pool.query(query);

      if (!result.rows.length) {
        throw new NotFoundError('User tidak ditemukan');
      }

      return result.rows[0].id;
    } catch (error) {
      if (
        error.code === '23505' &&
        error.constraint === 'users_email_key'
      ) {
        throw new InvariantError(
          'Gagal memperbarui user. Email sudah digunakan.'
        );
      }

      throw error;
    }
  }
  // Memverifikasi kredensial pengguna saat login
  async verifyUserCredential(email, password) {
    const query = {
      text: `
        SELECT id, password, role
        FROM users
        WHERE email = $1
      `,
      values: [email],
    };

    const result = await this._pool.query(query);

    if (!result.rows.length) {
      throw new AuthenticationError(
        'Kredensial yang Anda berikan salah'
      );
    }

    const {
      id,
      password: hashedPassword,
      role,
    } = result.rows[0];

    const match = await bcrypt.compare(
      password,
      hashedPassword
    );

    if (!match) {
      throw new AuthenticationError(
        'Kredensial yang Anda berikan salah'
      );
    }

    return { id, role };
  }
}

export default new UsersService();
