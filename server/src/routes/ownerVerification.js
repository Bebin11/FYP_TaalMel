const router = require("express").Router();
const db = require("../db");
const { requireAuth, requireCsrf, requireRole } = require("../middleware/auth");
const { sanitizeString } = require("../utils/validation");

router.use(requireAuth, (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.get("/reviews", requireRole("admin"), async (req, res) => {
  const { rows } = await db.query(
    `SELECT submission_id, submitted_at FROM owner_verifications
     WHERE decision = 'pending' AND user_id <> $1
     ORDER BY submitted_at, submission_id`,
    [req.user.id],
  );
  res.json({ submissions: rows });
});

router.get("/reviews/:id", requireRole("admin"), async (req, res) => {
  const { rows } = await db.query(
    `SELECT business, payee, pan FROM owner_verifications
     WHERE submission_id::text = $1 AND user_id <> $2 AND decision = 'pending'`,
    [req.params.id, req.user.id],
  );
  if (!rows.length)
    return res.status(404).json({ error: "Submission unavailable." });
  res.json({ application: rows[0] });
});

router.post("/reviews", requireRole("admin"), requireCsrf, async (req, res) => {
  const { submissionId, decision } = req.body ?? {};
  if (
    typeof submissionId !== "string" ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(submissionId) ||
    !["approved", "rejected"].includes(decision)
  ) {
    return res.status(400).json({ error: "Invalid submission or decision." });
  }

  const client = await db.getPool().connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `SELECT v.user_id FROM owner_verifications v
       JOIN user_roles r ON r.user_id = v.user_id
       WHERE v.submission_id = $1 AND v.decision = 'pending'
         AND v.user_id <> $2 AND r.role = 'venue_owner' AND r.status = 'pending'
       FOR UPDATE OF v, r`,
      [submissionId, req.user.id],
    );
    if (!rows.length) {
      await client.query("ROLLBACK");
      return res.status(409).json({ error: "Submission unavailable." });
    }

    const ownerId = rows[0].user_id;
    await client.query(
      `INSERT INTO owner_reviews (submission_id, user_id, reviewer_id, decision)
       VALUES ($1, $2, $3, $4)`,
      [submissionId, ownerId, req.user.id, decision],
    );
    await client.query(
      "UPDATE owner_verifications SET decision = $2 WHERE submission_id = $1",
      [submissionId, decision],
    );
    if (decision === "approved") {
      await client.query(
        `UPDATE user_roles SET status = 'active'
         WHERE user_id = $1 AND role = 'venue_owner'`,
        [ownerId],
      );
    }
    await client.query("COMMIT");
    res.json({ decision });
  } catch (err) {
    await client.query("ROLLBACK");
    if (err.code === "23505") {
      return res
        .status(409)
        .json({ error: "Review conflicts with an existing record." });
    }
    throw err;
  } finally {
    client.release();
  }
});

router.use((req, res, next) => {
  if (
    !req.user.roles.some(
      (r) => r.role === "venue_owner" && r.status === "pending",
    )
  ) {
    return res
      .status(403)
      .json({ error: "A pending venue owner role is required." });
  }
  next();
});

router.get("/", async (req, res) => {
  const { rows } = await db.query(
    "SELECT decision, submitted_at FROM owner_verifications WHERE user_id = $1",
    [req.user.id],
  );
  res.json({ application: rows[0] ?? null });
});

router.post("/", requireCsrf, async (req, res) => {
  const business = sanitizeString(req.body?.business);
  const payee = sanitizeString(req.body?.payee);
  const pan = req.body?.pan;
  if (!business || !payee || business.length > 120 || payee.length > 120) {
    return res
      .status(400)
      .json({ error: "Provide both names using up to 120 characters each." });
  }
  if (typeof pan !== "string" || !/^[0-9]{9}$/.test(pan)) {
    return res
      .status(400)
      .json({ error: "Business PAN must contain exactly nine digits." });
  }

  const { rows } = await db.query(
    `INSERT INTO owner_verifications (user_id, business, pan, payee)
     SELECT user_id, $2, $3, $4 FROM user_roles
     WHERE user_id = $1 AND role = 'venue_owner' AND status = 'pending'
     ON CONFLICT (user_id) DO UPDATE
       SET business = EXCLUDED.business, payee = EXCLUDED.payee, pan = EXCLUDED.pan,
           submission_id = DEFAULT, decision = 'pending', submitted_at = now()
       WHERE owner_verifications.decision = 'rejected'
     RETURNING decision, submitted_at`,
    [req.user.id, business, pan, payee],
  );
  if (!rows.length) {
    return res
      .status(409)
      .json({ error: "Refresh to see your current application status." });
  }
  res.status(201).json({ application: rows[0] });
});

module.exports = router;
