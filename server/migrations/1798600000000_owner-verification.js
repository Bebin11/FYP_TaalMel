exports.up = (pgm) => pgm.sql(`
  CREATE TABLE owner_verifications (
    user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    business varchar(120) NOT NULL CHECK (length(trim(business)) > 0),
    pan text NOT NULL CHECK (pan ~ '^[0-9]{9}$'),
    payee varchar(120) NOT NULL CHECK (length(trim(payee)) > 0),
    decision text NOT NULL DEFAULT 'pending'
      CHECK (decision IN ('pending', 'approved', 'rejected')),
    submitted_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE UNIQUE INDEX approved_owner_pan ON owner_verifications (pan)
    WHERE decision = 'approved';
`);

exports.down = (pgm) => pgm.sql('DROP TABLE owner_verifications');
