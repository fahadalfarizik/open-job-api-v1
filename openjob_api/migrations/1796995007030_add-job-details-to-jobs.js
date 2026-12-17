
export const up = (pgm) => {
  pgm.addColumns('jobs', {
    job_type: {
      type: 'text',
      notNull: true,
    },

    experience_level: {
      type: 'text',
      notNull: true,
    },

    location_type: {
      type: 'text',
      notNull: true,
    },

    location_city: {
      type: 'text',
      notNull: true,
    },

    salary_min: {
      type: 'integer',
      notNull: false,
    },

    salary_max: {
      type: 'integer',
      notNull: false,
    },

    is_salary_visible: {
      type: 'boolean',
      notNull: true,
      default: false,
    },

    status: {
      type: 'text',
      notNull: true,
      default: 'open',
    },
  });
};

export const down = (pgm) => {
  pgm.dropColumns('jobs', [
    'job_type',
    'experience_level',
    'location_type',
    'location_city',
    'salary_min',
    'salary_max',
    'is_salary_visible',
    'status',
  ]);
};
