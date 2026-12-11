import { Router } from 'express';
import CompaniesService from '../services/CompaniesService.js';
import validationHandler from '../middlewares/validationHandler.js';
import authHandler from '../middlewares/authHandler.js';
import { companyPayloadSchema } from '../validator/schemas.js';

const router = Router();

// POST /companies - Tambah Perusahaan Baru (Membutuhkan Auth Token)
router.post('/', authHandler, validationHandler(companyPayloadSchema), async (req, res, next) => {
  try {
    const { name, location, email, description } = req.body;
    const companyId = await CompaniesService.addCompany({ name, location, email, description });

    return res.status(201).json({
      status: 'success',
      message: 'Perusahaan berhasil ditambahkan',
      data: {
        companyId,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /companies - Ambil Semua Daftar Perusahaan (Publik)
router.get('/', async (req, res, next) => {
  try {
    const companies = await CompaniesService.getCompanies();

    return res.status(200).json({
      status: 'success',
      data: {
        companies,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// GET /companies/:id - Ambil Detail Perusahaan berdasarkan ID (Publik)
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const company = await CompaniesService.getCompanyById(id);

    return res.status(200).json({
      status: 'success',
      data: {
        company,
      },
    });
  } catch (error) {
    return next(error);
  }
});

// PUT /companies/:id - Perbarui Perusahaan (Membutuhkan Auth Token)
router.put('/:id', authHandler, validationHandler(companyPayloadSchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    await CompaniesService.editCompanyById(id, req.body);

    return res.status(200).json({
      status: 'success',
      message: 'Perusahaan berhasil diperbarui',
    });
  } catch (error) {
    return next(error);
  }
});

// DELETE /companies/:id - Hapus Perusahaan (Membutuhkan Auth Token)
router.delete('/:id', authHandler, async (req, res, next) => {
  try {
    const { id } = req.params;
    await CompaniesService.deleteCompanyById(id);

    return res.status(200).json({
      status: 'success',
      message: 'Perusahaan berhasil dihapus',
    });
  } catch (error) {
    return next(error);
  }
});

export default router;