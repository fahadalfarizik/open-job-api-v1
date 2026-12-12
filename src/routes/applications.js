import { Router } from 'express';
import ApplicationsService from '../services/ApplicationsService.js';
import validationHandler from '../middlewares/validationHandler.js';
import authHandler from '../middlewares/authHandler.js';

import {
  applicationPayloadSchema,
  applicationStatusSchema,
} from '../validator/schemas.js';

const router = Router();

// Seluruh endpoint Applications memerlukan autentikasi
router.use(authHandler);

// Helper untuk memeriksa hak akses
const canAccessApplication = (user, application) => {
  return (
    user.role === 'admin' ||
    user.id === application.user_id
  );
};

const forbidden = (res) => {
  return res.status(403).json({
    status: 'failed',
    message: 'Anda tidak memiliki hak akses',
  });
};

// POST /applications
router.post(
  '/',
  validationHandler(applicationPayloadSchema),
  async (req, res, next) => {
    try {
      const { id: userId } = req.user;
      const { user_id, job_id, status } = req.body;

      // Mencegah pengguna melamar atas nama orang lain
      if (user_id !== userId) {
        return forbidden(res);
      }

      const applicationId =
        await ApplicationsService.addApplication(userId, {
          job_id,
          status,
        });

      return res.status(201).json({
        status: 'success',
        message: 'Lamaran berhasil dikirim',
        data: {
          id: applicationId,
        },
      });
    } catch (error) {
      return next(error);
    }
  }
);

// GET /applications
router.get('/', async (req, res, next) => {
  try {
    const { id: userId, role } = req.user;

    const applications =
      role === 'admin'
        ? await ApplicationsService.getApplications()
        : await ApplicationsService.getApplicationsByUserId(
            userId
          );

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

// GET /applications/user/:userId
router.get('/user/:userId', async (req, res, next) => {
  try {
    const { userId } = req.params;

    let applications =
      await ApplicationsService.getApplicationsByUserId(
        userId
      );

    if (req.user.role !== 'admin') {
      applications = applications.filter(
        (application) =>
          application.user_id === req.user.id
      );
    }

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

// GET /applications/job/:jobId
router.get('/job/:jobId', async (req, res, next) => {
  try {
    const { jobId } = req.params;

    let applications =
      await ApplicationsService.getApplicationsByJobId(
        jobId
      );

    if (req.user.role !== 'admin') {
      applications = applications.filter(
        (application) =>
          application.user_id === req.user.id
      );
    }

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

// GET /applications/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const application =
      await ApplicationsService.getApplicationById(id);

    if (!canAccessApplication(req.user, application)) {
      return forbidden(res);
    }

    return res.status(200).json({
      status: 'success',
      data: application,
    });
  } catch (error) {
    return next(error);
  }
});

// PUT /applications/:id
router.put(
  '/:id',
  validationHandler(applicationStatusSchema),
  async (req, res, next) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const application =
        await ApplicationsService.getApplicationById(id);

      if (!canAccessApplication(req.user, application)) {
        return forbidden(res);
      }

      await ApplicationsService.updateApplicationStatus(
        id,
        status
      );

      return res.status(200).json({
        status: 'success',
        message: 'Status lamaran berhasil diperbarui',
      });
    } catch (error) {
      return next(error);
    }
  }
);

// DELETE /applications/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const application =
      await ApplicationsService.getApplicationById(id);

    if (!canAccessApplication(req.user, application)) {
      return forbidden(res);
    }

    await ApplicationsService.deleteApplicationById(id);

    return res.status(200).json({
      status: 'success',
      message: 'Lamaran berhasil dihapus',
    });
  } catch (error) {
    return next(error);
  }
});

export default router;