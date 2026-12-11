import { Router } from 'express';
import UsersService from '../services/UsersService.js';
import authHandler from '../middlewares/authHandler.js';

const router = Router();

// GET /users/me atau /profile - Mengambil data user yang sedang login
router.get('/', authHandler, async (req, res, next) => {
  try {
    const { id } = req.user;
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

export default router;