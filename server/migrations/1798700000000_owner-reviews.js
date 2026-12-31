exports.up = (pgm) =>
  pgm.sql(`
  ALTER TABLE owner_verifications
    ADD COLUMN submission_id uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE;

  CREATE TABLE owner_reviews (
    submission_id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reviewer_id uuid NOT NULL REFERENCES users(id),
    decision text NOT NULL CHECK (decision IN ('approved', 'rejected')),
    reviewed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    CHECK (user_id <> reviewer_id)
  );
`);

exports.down = (pgm) =>
  pgm.sql(`
  DROP TABLE owner_reviews;
  ALTER TABLE owner_verifications DROP COLUMN submission_id;
`);
