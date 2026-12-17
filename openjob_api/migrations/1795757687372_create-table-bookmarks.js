export const up = (pgm) => {
  pgm.createTable('bookmarks', {
    id: { type: 'VARCHAR(50)', primaryKey: true },
    job_id: {
      type: 'VARCHAR(50)',
      notNull: true,
      references: 'jobs(id)',
      onDelete: 'CASCADE',
    },
    user_id: {
      type: 'VARCHAR(50)',
      notNull: true,
      references: 'users(id)',
      onDelete: 'CASCADE',
    },
    created_at: { type: 'TEXT', notNull: true },
  });
  pgm.addConstraint('bookmarks', 'unique_bookmark_job_id_and_user_id', 'UNIQUE(job_id, user_id)');
};

export const down = (pgm) => {
  pgm.dropTable('bookmarks');
};