export const up = (pgm) => {
  pgm.createTable('applications', {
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
    status: { type: 'VARCHAR(20)', notNull: true, defaultValue: 'pending' },
    created_at: { type: 'TEXT', notNull: true },
    updated_at: { type: 'TEXT', notNull: true },
  });
  pgm.addConstraint('applications', 'unique_job_id_and_user_id', 'UNIQUE(job_id, user_id)');
};

export const down = (pgm) => {
  pgm.dropTable('applications');
};