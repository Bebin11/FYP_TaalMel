const router = require("express").Router();
const db = require("../db");
const { requireAuth, requireCsrf } = require("../middleware/auth");
const { sanitizeString } = require("../utils/validation");

router.use(requireAuth, (req, res, next) => {
  res.set("Cache-Control", "no-store");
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
           decision = 'pending', submitted_at = now()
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
