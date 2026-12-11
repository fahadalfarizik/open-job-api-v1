import { Router } from 'express';
import UsersService from '../services/UsersService.js';
import AuthenticationsService from '../services/AuthenticationsService.js';
import TokenManager from '../tokenize/TokenManager.js';
import validationHandler from '../middlewares/validationHandler.js';
import {
  postAuthenticationPayloadSchema,
  putAuthenticationPayloadSchema,
  deleteAuthenticationPayloadSchema,
} from '../validator/schemas.js';

const router = Router();

// POST /authentications - Login & Generasi Token
router.post('/', validationHandler(postAuthenticationPayloadSchema), async (req, res, next) => {
  try {
    const { username, password } = req.body;
    
    // Verifikasi kredensial username & password
    const { id, role } = await UsersService.verifyUserCredential(username, password);

    // Buat Access Token dan Refresh Token
    const accessToken = TokenManager.generateAccessToken({ id, role });
    const refreshToken = TokenManager.generateRefreshToken({ id, role });

    // Simpan Refresh Token ke database
    await AuthenticationsService.addRefreshToken(refreshToken);

    return res.status(201).json({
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

// PUT /authentications - Memperbarui Access Token Menggunakan Refresh Token
router.put('/', validationHandler(putAuthenticationPayloadSchema), async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    // Memastikan refresh token ada di database
    await AuthenticationsService.verifyRefreshToken(refreshToken);

    // Memverifikasi signature JWT dan mengekstrak payload
    const { id, role } = TokenManager.verifyRefreshToken(refreshToken);

    // Generasi Access Token baru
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

// DELETE /authentications - Logout / Menghapus Refresh Token
router.delete('/', validationHandler(deleteAuthenticationPayloadSchema), async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    // Memastikan refresh token terdaftar di database
    await AuthenticationsService.verifyRefreshToken(refreshToken);

    // Hapus refresh token dari database
    await AuthenticationsService.deleteRefreshToken(refreshToken);

    return res.status(200).json({
      status: 'success',
      message: 'Refresh token berhasil dihapus',
    });
  } catch (error) {
    return next(error);
  }
});

export default router;