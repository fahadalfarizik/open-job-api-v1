
import { Router } from 'express';
import UsersService from '../services/UsersService.js';
import validationHandler from '../middlewares/validationHandler.js';
import { userPayloadSchema } from '../validator/schemas.js';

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
    const user = await UsersService.getUserById(id);

    return res.status(200).json({
      status: 'success',
      data: user,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
