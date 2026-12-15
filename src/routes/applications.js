
import { Router } from 'express';
import ApplicationsService from '../services/ApplicationsService.js';
import CacheService from '../services/CacheService.js';
import ProducerService from '../services/ProducerService.js';
import validationHandler from '../middlewares/validationHandler.js';
import authHandler from '../middlewares/authHandler.js';

import {
  applicationPayloadSchema,
  applicationStatusSchema,
} from '../validator/schemas.js';

import {
  getCachedData,
  setCacheHeader,
} from '../utils/cacheHelper.js';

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

// Helper cache invalidation
const invalidateApplicationCache = async ({
  id,
  userId,
  jobId,
}) => {
  const keys = [
    `applications:user:${userId}`,
    `applications:job:${jobId}`,
  ];

  if (id) {
    keys.push(`applications:${id}`);
  }

  await Promise.all(
    keys.map((key) => CacheService.delete(key)),
  );
};

// POST /applications
router.post(
  '/',
  validationHandler(applicationPayloadSchema),
  async (req, res, next) => {
    try {
      const { id: userId } = req.user;
      const { user_id, job_id, status } = req.body;

      if (user_id !== userId) {
        return forbidden(res);
      }

      const applicationId =
        await ApplicationsService.addApplication(userId, {
          job_id,
          status,
        });

      await invalidateApplicationCache({
        id: applicationId,
        userId,
        jobId: job_id,
      });

      await ProducerService.sendApplicationNotification(
        applicationId,
      );

      return res.status(201).json({
        status: 'success',
        message: 'Lamaran berhasil dikirim',
        data: {
          id: applicationId,
          user_id: userId,
          job_id,
          status,
        },
      });
    } catch (error) {
      return next(error);
    }
  },
);
// GET /applications
router.get('/', async (req, res, next) => {
  try {
    const { id: userId, role } = req.user;

    const applications =
      role === 'admin'
        ? await ApplicationsService.getApplications()
        : await ApplicationsService.getApplicationsByUserId(
            userId,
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

    const { data, source } = await getCachedData(
      `applications:user:${userId}`,
      () => ApplicationsService.getApplicationsByUserId(userId),
    );

    const applications =
      req.user.role === 'admin'
        ? data
        : data.filter(
            (application) =>
              application.user_id === req.user.id,
          );

    setCacheHeader(res, source);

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

    const { data, source } = await getCachedData(
      `applications:job:${jobId}`,
      () => ApplicationsService.getApplicationsByJobId(jobId),
    );

    const applications =
      req.user.role === 'admin'
        ? data
        : data.filter(
            (application) =>
              application.user_id === req.user.id,
          );

    setCacheHeader(res, source);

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

    const { data: application, source } =
      await getCachedData(
        `applications:${id}`,
        () => ApplicationsService.getApplicationById(id),
      );

    if (!canAccessApplication(req.user, application)) {
      return forbidden(res);
    }

    setCacheHeader(res, source);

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
        status,
      );

      await invalidateApplicationCache({
        id,
        userId: application.user_id,
        jobId: application.job_id,
      });

      return res.status(200).json({
        status: 'success',
        message: 'Status lamaran berhasil diperbarui',
      });
    } catch (error) {
      return next(error);
    }
  },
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

    await invalidateApplicationCache({
      id,
      userId: application.user_id,
      jobId: application.job_id,
    });

    return res.status(200).json({
      status: 'success',
      message: 'Lamaran berhasil dihapus',
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
