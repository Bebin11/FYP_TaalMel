const db = require('../src/db');

const canConnect = async () => {
  try {
    await db.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
};

let connected = false;

beforeAll(async () => {
  connected = await canConnect();
  if (!connected) console.warn('⚠ Skipping DB tests — no database connection');
});

afterAll(async () => {
  if (connected) await db.getPool().end();
});

describe('Database constraints', () => {
  let userId;

  it('enforces case-insensitive unique email', async () => {
    if (!connected) return;

    const { rows } = await db.query(
      `INSERT INTO users (email, password_hash, display_name) VALUES ($1, $2, $3) RETURNING id`,
      ['Test@Example.com', 'hash', 'Test']
    );
    userId = rows[0].id;

    await expect(
      db.query(
        `INSERT INTO users (email, password_hash, display_name) VALUES ($1, $2, $3)`,
        ['test@example.com', 'hash', 'Dup']
      )
    ).rejects.toThrow(/duplicate key/i);
  });

  it('enforces unique (user_id, role)', async () => {
    if (!connected) return;

    await db.query(
      `INSERT INTO user_roles (user_id, role, status) VALUES ($1, $2, $3)`,
      [userId, 'musician', 'active']
    );

    await expect(
      db.query(
        `INSERT INTO user_roles (user_id, role, status) VALUES ($1, $2, $3)`,
        [userId, 'musician', 'pending']
      )
    ).rejects.toThrow(/duplicate key/i);
  });

  afterAll(async () => {
    if (userId) await db.query('DELETE FROM users WHERE id = $1', [userId]);
  });
});
