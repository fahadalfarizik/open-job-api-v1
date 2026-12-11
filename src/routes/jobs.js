import { Router } from 'express';
import JobsService from '../services/JobsService.js';
import validationHandler from '../middlewares/validationHandler.js';
import authHandler from '../middlewares/authHandler.js';
import { jobPayloadSchema } from '../validator/schemas.js';

const router = Router();

// POST /jobs - Membuat Lowongan Pekerjaan Baru (Membutuhkan Auth Token)
router.post('/', authHandler, validationHandler(jobPayloadSchema), async (req, res, next) => {
  try {
    const jobId = await JobsService.addJob(req.body);

    return res.status(201).json({
      status: 'success',
      message: 'Pekerjaan berhasil ditambahkan',
      data: {
        jobId,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /jobs - Mendapatkan Daftar Pekerjaan (Publik, Mendukung Filter Query Params)
router.get('/', async (req, res, next) => {
  try {
    const { title, companyId, categoryId, location } = req.query;
    const jobs = await JobsService.getJobs({ title, companyId, categoryId, location });

    return res.status(200).json({
      status: 'success',
      data: {
        jobs,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /jobs/:id - Mendapatkan Detail Pekerjaan berdasarkan ID (Publik)
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const job = await JobsService.getJobById(id);

    return res.status(200).json({
      status: 'success',
      data: {
        job,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// PUT /jobs/:id - Memperbarui Data Pekerjaan (Membutuhkan Auth Token)
router.put('/:id', authHandler, validationHandler(jobPayloadSchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    await JobsService.editJobById(id, req.body);

    return res.status(200).json({
      status: 'success',
      message: 'Pekerjaan berhasil diperbarui',
    });
  } catch (error) {
    return next(error);
  }
});

// DELETE /jobs/:id - Menghapus Pekerjaan (Membutuhkan Auth Token)
router.delete('/:id', authHandler, async (req, res, next) => {
  try {
    const { id } = req.params;
    await JobsService.deleteJobById(id);

    return res.status(200).json({
      status: 'success',
      message: 'Pekerjaan berhasil dihapus',
    });
  } catch (error) {
    return next(error);
  }
});

export default router;