export const up = (pgm) => {
  pgm.addColumns('categories', {
    created_at: {
      type: 'text',
      notNull: true,
      default: pgm.func('CURRENT_TIMESTAMP::text'),
    },
    updated_at: {
      type: 'text',
      notNull: true,
      default: pgm.func('CURRENT_TIMESTAMP::text'),
    },
  });
};

export const down = (pgm) => {
  pgm.dropColumns('categories', [
    'created_at',
    'updated_at',
  ]);
};