
export const up = (pgm) => {
  // Revoke legacy refresh tokens before changing the schema.
  pgm.sql('DELETE FROM authentications');

  // Add authentication ownership and session metadata.
  pgm.addColumns('authentications', {
    user_id: {
      type: 'VARCHAR(50)',
      notNull: true,
      references: 'users(id)',
      onDelete: 'CASCADE',
    },
    created_at: {
      type: 'TIMESTAMPTZ',
      notNull: true,
      default: pgm.func('CURRENT_TIMESTAMP'),
    },
    expires_at: {
      type: 'TIMESTAMPTZ',
      notNull: true,
    },
  });

  // Prevent duplicate refresh token hashes.
  pgm.addConstraint(
    'authentications',
    'authentications_pkey',
    {
      primaryKey: 'token',
    }
  );

  // Ensure expiration is later than creation.
  pgm.addConstraint(
    'authentications',
    'authentications_expiration_check',
    {
      check: 'expires_at > created_at',
    }
  );

  // Optimize queries by user and expiration.
  pgm.createIndex('authentications', 'user_id');
  pgm.createIndex('authentications', 'expires_at');
};

export const down = (pgm) => {
  // Hashed tokens cannot be restored to their original form.
  pgm.sql('DELETE FROM authentications');

  pgm.dropIndex('authentications', 'expires_at');
  pgm.dropIndex('authentications', 'user_id');

  pgm.dropConstraint(
    'authentications',
    'authentications_expiration_check'
  );

  pgm.dropConstraint(
    'authentications',
    'authentications_pkey'
  );

  pgm.dropColumns('authentications', [
    'user_id',
    'created_at',
    'expires_at',
  ]);
};
