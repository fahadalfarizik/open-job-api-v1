
export const up = (pgm) => {
  pgm.createTable('documents', {
    id: {
      type: 'VARCHAR(50)',
      primaryKey: true,
    },
    user_id: {
      type: 'VARCHAR(50)',
      notNull: true,
      references: 'users(id)',
      onDelete: 'CASCADE',
    },
    filename: {
      type: 'TEXT',
      notNull: true,
      unique: true,
    },
    original_name: {
      type: 'TEXT',
      notNull: true,
    },
    mime_type: {
      type: 'VARCHAR(100)',
      notNull: true,
    },
    size: {
      type: 'INTEGER',
      notNull: true,
    },
    created_at: {
      type: 'TIMESTAMPTZ',
      notNull: true,
      default: pgm.func('CURRENT_TIMESTAMP'),
    },
  });

  pgm.addConstraint(
    'documents',
    'documents_size_check',
    {
      check: 'size > 0 AND size <= 5242880',
    }
  );

  pgm.addConstraint(
    'documents',
    'documents_mime_type_check',
    {
      check: "mime_type = 'application/pdf'",
    }
  );

  pgm.createIndex('documents', 'user_id');
};

export const down = (pgm) => {
  pgm.dropTable('documents');
};
