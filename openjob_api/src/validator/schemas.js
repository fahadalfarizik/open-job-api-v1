import Joi from 'joi';


export const userPayloadSchema = Joi.object({
  name: Joi.string().trim().required().messages({
    'string.empty': 'Nama tidak boleh kosong',
    'any.required': 'Nama wajib diisi',
  }),

  email: Joi.string().trim().email().max(100).required().messages({
    'string.empty': 'Email tidak boleh kosong',
    'string.email': 'Format email tidak valid',
    'any.required': 'Email wajib diisi',
  }),

  password: Joi.string().min(6).required().messages({
    'string.empty': 'Password tidak boleh kosong',
    'string.min': 'Password minimal 6 karakter',
    'any.required': 'Password wajib diisi',
  }),
});


// Skema untuk POST /authentications (Login)
export const postAuthenticationPayloadSchema = Joi.object({
  email: Joi.string().trim().email().required().messages({
    'string.empty': 'Email wajib diisi',
    'string.email': 'Format email tidak valid',
    'any.required': 'Email wajib diisi',
  }),

  password: Joi.string().required().messages({
    'string.empty': 'Password wajib diisi',
    'any.required': 'Password wajib diisi',
  }),
});

// Skema untuk PUT /authentications (Perbarui Access Token)
export const putAuthenticationPayloadSchema = Joi.object({
  refreshToken: Joi.string().required().messages({
    'string.empty': 'Refresh token wajib diisi',
  }),
});

// Skema untuk DELETE /authentications (Logout)
export const deleteAuthenticationPayloadSchema = Joi.object({
  refreshToken: Joi.string().required().messages({
    'string.empty': 'Refresh token wajib diisi',
  }),
});
// Skema untuk Perusahaan (Companies)
export const companyPayloadSchema = Joi.object({
  name: Joi.string().trim().max(100).required().messages({
    'string.empty': 'Nama perusahaan tidak boleh kosong',
    'string.base': 'Nama perusahaan harus berupa string',
    'string.max': 'Nama perusahaan maksimal 100 karakter',
    'any.required': 'Nama perusahaan wajib diisi',
  }),
  location: Joi.string().trim().required().messages({
    'string.empty': 'Lokasi perusahaan tidak boleh kosong',
    'string.base': 'Lokasi perusahaan harus berupa string',
    'any.required': 'Lokasi perusahaan wajib diisi',
  }),
  description: Joi.string().allow('').optional(),
});

// Skema untuk Kategori (Categories)
export const categoryPayloadSchema = Joi.object({
  name: Joi.string().trim().max(100).required().messages({
    'string.base': 'Nama kategori harus berupa string',
    'string.empty': 'Nama kategori tidak boleh kosong',
    'string.max': 'Nama kategori maksimal 100 karakter',
    'any.required': 'Nama kategori wajib diisi',
  }),
});

// Skema untuk Payload Lowongan Pekerjaan (Jobs)
export const jobPayloadSchema = Joi.object({
  company_id: Joi.string().trim().required(),

  category_id: Joi.string().trim().required(),

  title: Joi.string().trim().required(),

  description: Joi.string().trim().required(),

  job_type: Joi.string().trim().required(),

  experience_level: Joi.string().trim().required(),

  location_type: Joi.string().trim().required(),

  location_city: Joi.string().trim().allow(null, '').optional(),

  salary_min: Joi.number()
    .integer()
    .min(0)
    .max(2147483647)
    .allow(null)
    .optional(),

  salary_max: Joi.number()
    .integer()
    .min(0)
    .max(2147483647)
    .allow(null)
    .optional(),

  is_salary_visible: Joi.boolean().default(false),

  status: Joi.string()
    .valid('open', 'close')
    .default('open'),
}).custom((value, helpers) => {
  const { salary_min, salary_max } = value;

  if (
    salary_min != null &&
    salary_max != null &&
    salary_max < salary_min
  ) {
    return helpers.message({
      custom: 'salary_max tidak boleh lebih kecil dari salary_min',
    });
  }

  return value;
});

// Skema untuk Query Parameter Filter Pencarian Pekerjaan
export const jobQuerySchema = Joi.object({
  title: Joi.string().trim().allow('').optional(),

  'company-name': Joi.string().trim().allow('').optional(),
});
// Skema untuk Payload Lamaran (Applications)
export const applicationPayloadSchema = Joi.object({
  user_id: Joi.string().trim().max(50).required().messages({
    'string.empty': 'ID pengguna tidak boleh kosong',
    'any.required': 'ID pengguna wajib diisi',
  }),

  job_id: Joi.string().trim().max(50).required().messages({
    'string.empty': 'ID pekerjaan tidak boleh kosong',
    'any.required': 'ID pekerjaan wajib diisi',
  }),

  status: Joi.string()
    .valid('pending')
    .default('pending')
    .messages({
      'any.only': 'Status awal lamaran harus pending',
    }),
});

// Skema untuk memperbarui status lamaran
export const applicationStatusSchema = Joi.object({
  status: Joi.string()
    .valid('pending', 'accepted', 'rejected')
    .required()
    .messages({
      'any.only': 'Status lamaran tidak valid',
      'string.empty': 'Status lamaran tidak boleh kosong',
      'any.required': 'Status lamaran wajib diisi',
    }),
});

// Skema untuk Payload Bookmark (Bookmarks)
export const bookmarkPayloadSchema = Joi.object({
  jobId: Joi.string().required().messages({
    'string.empty': 'ID pekerjaan tidak boleh kosong',
  }),
});
// Skema untuk memperbarui data pengguna
export const updateUserPayloadSchema = Joi.object({
  name: Joi.string().trim().optional().messages({
    'string.empty': 'Nama tidak boleh kosong',
    'string.base': 'Nama harus berupa string',
  }),

  email: Joi.string().trim().email().max(100).optional().messages({
    'string.empty': 'Email tidak boleh kosong',
    'string.email': 'Format email tidak valid',
  }),
}).min(1).messages({
  'object.min': 'Minimal satu data pengguna harus diperbarui',
});