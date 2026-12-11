import { Router } from 'express';
import UsersService from '../services/UsersService.js';
import validationHandler from '../middlewares/validationHandler.js';
import { userPayloadSchema } from '../validator/schemas.js';

const router = Router();

// POST /users - Pendaftaran User Baru
router.post('/', validationHandler(userPayloadSchema), async (req, res, next) => {
  try {
    const { username, password, fullname, role } = req.body;
    const userId = await UsersService.addUser({ username, password, fullname, role });

    return res.status(201).json({
      status: 'success',
      message: 'User berhasil ditambahkan',
      data: {
        userId,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /users/:id - Mendapatkan Detail User berdasarkan ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await UsersService.getUserById(id);

    return res.status(200).json({
      status: 'success',
      data: {
        user,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /users - Mencari User Berdasarkan Username (Query Param)
router.get('/', async (req, res, next) => {
  try {
    const { username = '' } = req.query;
    const users = await UsersService.getUsersByUsername(username);

    return res.status(200).json({
      status: 'success',
      data: {
        users,
      },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;