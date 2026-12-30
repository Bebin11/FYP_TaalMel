const db = require('../src/db');
const { hashPassword, hashToken } = require('../src/utils/crypto');

const DEMO_PASSWORD = 'TaalMelDemo123';
const VERIFY_TOKEN = 'de'.repeat(32);
const fixtures = [
  { email: 'demo-login@example.test', name: 'Demo Musician', verified: true },
  { email: 'demo-verify@example.test', name: 'Demo Musician Pending', verified: false },
];

async function seed() {
  if (process.env.SEED_DEMO_DATA !== 'true') {
    throw new Error('Set SEED_DEMO_DATA=true to seed fictional demo users.');
  }

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const client = await db.getPool().connect();

  try {
    await client.query('BEGIN');
    for (const fixture of fixtures) {
      const existing = await client.query('SELECT id FROM users WHERE LOWER(email)=$1', [fixture.email]);
      let userId = existing.rows[0]?.id;

      if (userId) {
        await client.query(
          `UPDATE users
           SET display_name=$1, password_hash=$2,
             email_verified_at=CASE WHEN $3 THEN COALESCE(email_verified_at,NOW()) ELSE email_verified_at END
           WHERE id=$4`,
          [fixture.name, passwordHash, fixture.verified, userId],
        );
      } else {
        const inserted = await client.query(
          `INSERT INTO users(email,password_hash,display_name,email_verified_at)
           VALUES($1,$2,$3,CASE WHEN $4 THEN NOW() ELSE NULL END) RETURNING id`,
          [fixture.email, passwordHash, fixture.name, fixture.verified],
        );
        userId = inserted.rows[0].id;
      }

      await client.query(
        `INSERT INTO user_roles(user_id,role,status) VALUES($1,'musician','active')
         ON CONFLICT(user_id,role) DO NOTHING`,
        [userId],
      );

      if (!fixture.verified) {
        await client.query(
          `INSERT INTO email_verification_tokens(token_hash,user_id,expires_at)
           SELECT $1,$2,NOW()+INTERVAL '7 days'
           WHERE NOT EXISTS(SELECT 1 FROM email_verification_tokens WHERE token_hash=$1)
           AND EXISTS(SELECT 1 FROM users WHERE id=$2 AND email_verified_at IS NULL)`,
          [hashToken(VERIFY_TOKEN), userId],
        );
      }
    }
    await client.query('COMMIT');
    console.log('Seeded fictional demo accounts.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await db.getPool().end();
  }
}

seed().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
