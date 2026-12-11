import { Router } from 'express';
import ApplicationsService from '../services/ApplicationsService.js';
import validationHandler from '../middlewares/validationHandler.js';
import authHandler from '../middlewares/authHandler.js';
import { applicationPayloadSchema } from '../validator/schemas.js';

const router = Router();

// POST /applications - Melamar Pekerjaan
router.post('/', authHandler, validationHandler(applicationPayloadSchema), async (req, res, next) => {
  try {
    const { id: userId } = req.user;
    const applicationId = await ApplicationsService.addApplication(userId, req.body);

    return res.status(201).json({
      status: 'success',
      message: 'Lamaran berhasil dikirim',
      data: {
        applicationId,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /applications - Mengambil Riwayat Lamaran User Login
router.get('/', authHandler, async (req, res, next) => {
  try {
    const { id: userId } = req.user;
    const applications = await ApplicationsService.getApplicationsByUserId(userId);

    return res.status(200).json({
      status: 'success',
      data: {
        applications,
      },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;