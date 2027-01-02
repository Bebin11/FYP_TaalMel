exports.up = (pgm) =>
  pgm.sql(`
  CREATE TABLE venues (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL,
    owner_role text GENERATED ALWAYS AS ('venue_owner'::text) STORED,
    FOREIGN KEY (owner_id, owner_role) REFERENCES user_roles(user_id, role),
    name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120 AND name ~ '[^[:space:]]'),
    address text NOT NULL CHECK (length(address) BETWEEN 1 AND 300 AND address ~ '[^[:space:]]')
  );
  CREATE INDEX venues_owner ON venues(owner_id);
  CREATE TABLE rooms (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    venue_id uuid NOT NULL REFERENCES venues(id),
    name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120 AND name ~ '[^[:space:]]'),
    capacity integer NOT NULL CHECK (capacity > 0),
    hourly_rate_npr integer NOT NULL CHECK (hourly_rate_npr > 0),
    equipment text[] NOT NULL DEFAULT '{}',
    paused boolean NOT NULL DEFAULT false
  );
  CREATE UNIQUE INDEX room_name_per_venue ON rooms(venue_id, lower(btrim(name)));
`);
exports.down = (pgm) => pgm.sql('DROP TABLE rooms; DROP TABLE venues;');
