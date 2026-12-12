
import { Router } from 'express';
import UsersService from '../services/UsersService.js';
import AuthenticationsService from '../services/AuthenticationsService.js';
import TokenManager from '../tokenize/TokenManager.js';
import validationHandler from '../middlewares/validationHandler.js';
import authHandler from '../middlewares/authHandler.js';
import {
  postAuthenticationPayloadSchema,
  putAuthenticationPayloadSchema,
  deleteAuthenticationPayloadSchema,
} from '../validator/schemas.js';

const router = Router();

// POST /authentications - Login pengguna
router.post('/', validationHandler(postAuthenticationPayloadSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { id, role } = await UsersService.verifyUserCredential(
      email,
      password
    );

    const accessToken = TokenManager.generateAccessToken({ id, role });
    const refreshToken = TokenManager.generateRefreshToken({ id, role });

    await AuthenticationsService.addRefreshToken(refreshToken);

    return res.status(200).json({
      status: 'success',
      message: 'Authentication berhasil ditambahkan',
      data: {
        accessToken,
        refreshToken,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// PUT /authentications - Memperbarui access token
router.put('/', validationHandler(putAuthenticationPayloadSchema), async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    await AuthenticationsService.verifyRefreshToken(refreshToken);

    const { id, role } = TokenManager.verifyRefreshToken(refreshToken);

    const accessToken = TokenManager.generateAccessToken({ id, role });

    return res.status(200).json({
      status: 'success',
      message: 'Access Token berhasil diperbarui',
      data: {
        accessToken,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// DELETE /authentications - Logout pengguna
router.delete(
  '/',
  authHandler,
  validationHandler(deleteAuthenticationPayloadSchema),
  async (req, res, next) => {
    try {
      const { refreshToken } = req.body;

      await AuthenticationsService.verifyRefreshToken(refreshToken);

      TokenManager.verifyRefreshToken(refreshToken);

      await AuthenticationsService.deleteRefreshToken(refreshToken);

      return res.status(200).json({
        status: 'success',
        message: 'Refresh token berhasil dihapus',
      });
    } catch (error) {
      return next(error);
    }
  }
);

export default router;
