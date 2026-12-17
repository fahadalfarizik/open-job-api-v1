
import { Router } from 'express';
import UsersService from '../services/UsersService.js';
import CacheService from '../services/CacheService.js';
import validationHandler from '../middlewares/validationHandler.js';
import authHandler from '../middlewares/authHandler.js';

import {
  userPayloadSchema,
  updateUserPayloadSchema,
} from '../validator/schemas.js';

import {
  getCachedData,
  setCacheHeader,
} from '../utils/cacheHelper.js';

import {
  invalidateApplicationsCache,
} from '../utils/cacheInvalidation.js';

const router = Router();

// POST /users - Registrasi pengguna baru
router.post('/', validationHandler(userPayloadSchema), async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const userId = await UsersService.addUser({
      name,
      email,
      password,
    });

    return res.status(201).json({
      status: 'success',
      message: 'User berhasil ditambahkan',
      data: {
        id: userId,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /users/:id - Mendapatkan detail pengguna
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const { data: user, source } = await getCachedData(
      `users:${id}`,
      () => UsersService.getUserById(id),
    );

    setCacheHeader(res, source);

    return res.status(200).json({
      status: 'success',
      data: user,
    });
  } catch (error) {
    return next(error);
  }
});

// PUT /users/:id - Memperbarui data pengguna
router.put(
  '/:id',
  authHandler,
  validationHandler(updateUserPayloadSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { name, email } = req.body;

      if (
        req.user.id !== id &&
        req.user.role !== 'admin'
      ) {
        return res.status(403).json({
          status: 'failed',
          message: 'Anda tidak memiliki hak akses',
        });
      }

      await UsersService.updateUserById(id, {
        name,
        email,
      });

      await Promise.all([
        CacheService.delete(`users:${id}`),
        invalidateApplicationsCache(),
      ]);

      return res.status(200).json({
        status: 'success',
        message: 'User berhasil diperbarui',
      });
    } catch (error) {
      return next(error);
    }
  },
);

export default router;
