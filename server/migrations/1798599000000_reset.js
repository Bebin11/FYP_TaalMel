exports.up = (pgm) =>
  pgm.sql(`
  CREATE TABLE password_resets (
    user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    token_hash text UNIQUE NOT NULL,
    expires_at timestamptz NOT NULL
  )`);
exports.down = (pgm) => pgm.dropTable('password_resets');
