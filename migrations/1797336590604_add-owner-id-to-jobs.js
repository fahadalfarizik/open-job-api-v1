export const up = (pgm) => {
  pgm.addColumn('jobs', {
    owner_id: {
      type: 'VARCHAR(50)',
      references: 'users(id)',
      onDelete: 'SET NULL',
    },
  });

  pgm.createIndex('jobs', 'owner_id');
};

export const down = (pgm) => {
  pgm.dropIndex('jobs', 'owner_id');
  pgm.dropColumn('jobs', 'owner_id');
};
