/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */
export const shorthands = undefined;

/**
 * @param pgm {import('node-pg-migrate').MigrationBuilder}
 * @param run {() => void | undefined}
 * @returns {Promise<void> | void}
 */
export const up = (pgm) => {
  pgm.alterColumn('jobs', 'location_city', {
    notNull: false,
  });
};

export const down = (pgm) => {
  pgm.alterColumn('jobs', 'location_city', {
    notNull: true,
  });
};

