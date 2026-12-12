
import jwt from 'jsonwebtoken';
import { randomUUID, createHash } from 'node:crypto';
import InvariantError from '../exceptions/InvariantError.js';
import AuthenticationError from '../exceptions/AuthenticationError.js';

const TokenManager = {
  generateAccessToken: (payload) =>
    jwt.sign(payload, process.env.ACCESS_TOKEN_KEY, {
      algorithm: 'HS256',
      expiresIn: '3h',
    }),

  generateRefreshToken: (payload) =>
    jwt.sign(payload, process.env.REFRESH_TOKEN_KEY, {
      algorithm: 'HS256',
      expiresIn: '7d',
      jwtid: randomUUID(),
    }),

  verifyAccessToken: (accessToken) => {
    try {
      return jwt.verify(
        accessToken,
        process.env.ACCESS_TOKEN_KEY,
        {
          algorithms: ['HS256'],
        }
      );
    } catch {
      throw new AuthenticationError(
        'Access token tidak valid atau telah kedaluwarsa'
      );
    }
  },

  verifyRefreshToken: (refreshToken) => {
    try {
      return jwt.verify(
        refreshToken,
        process.env.REFRESH_TOKEN_KEY,
        {
          algorithms: ['HS256'],
        }
      );
    } catch {
      throw new InvariantError(
        'Refresh token tidak valid atau telah kedaluwarsa'
      );
    }
  },

  hashRefreshToken: (refreshToken) =>
    createHash('sha256')
      .update(refreshToken)
      .digest('hex'),
};

export default TokenManager;
