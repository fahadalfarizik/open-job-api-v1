export const up = (pgm) => {
  pgm.addColumns('companies', {
    location: {
      type: 'text',
      notNull: true,
    },
    description: {
      type: 'text',
      notNull: false,
    },
  });
};

export const down = (pgm) => {
  pgm.dropColumns('companies', [
    'location',
    'description',
  ]);
};