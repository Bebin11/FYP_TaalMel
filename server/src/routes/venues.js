const router = require('express').Router();
const db = require('../db');
const { requireAuth, requireRole, requireCsrf } = require('../middleware/auth');

router.use(requireAuth, requireRole('venue_owner'));
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const validText = (s, max) =>
  typeof s === 'string' && s.trim() && s.trim().length <= max && !s.includes('\0');
const positive = (n) => Number.isInteger(n) && n > 0 && n <= 2147483647;

function operation(handler) {
  return async (req, res, next) => {
    if (!Object.values(req.params).every((id) => uuid.test(id))) return res.sendStatus(400);
    try {
      await handler(req, res);
    } catch (err) {
      if (err.code === '23505' || err.code === '23503') return res.sendStatus(409);
      next(err);
    }
  };
}

router.get(
  '/',
  operation(async (req, res) => {
    const { rows } = await db.query(
      `
 SELECT v.id,v.name,v.address,
   COALESCE(json_agg(r ORDER BY r.name,r.id) FILTER (WHERE r.id IS NOT NULL),'[]') AS rooms
 FROM venues v LEFT JOIN rooms r ON r.venue_id=v.id
 WHERE v.owner_id=$1 GROUP BY v.id ORDER BY v.name,v.id`,
      [req.user.id],
    );
    res.json({ venues: rows });
  }),
);

function write(sql, room = false) {
  return operation(async (req, res) => {
    const {
      name,
      address,
      capacity,
      hourly_rate_npr,
      equipment = [],
      paused = false,
    } = req.body || {};
    if (!validText(name, 120)) return res.sendStatus(400);
    const values = [req.user.id, name.trim()];
    if (room) {
      if (
        !positive(capacity) ||
        !positive(hourly_rate_npr) ||
        typeof paused !== 'boolean' ||
        !Array.isArray(equipment) ||
        !equipment.every((s) => validText(s, 120))
      )
        return res.sendStatus(400);
      values.push(
        capacity,
        hourly_rate_npr,
        equipment.map((s) => s.trim()),
        paused,
      );
    } else {
      if (!validText(address, 300)) return res.sendStatus(400);
      values.push(address.trim());
    }
    const { venueId, roomId } = req.params;
    if (venueId) values.push(venueId);
    if (roomId) values.push(roomId);
    const { rows } = await db.query(sql, values);
    if (!rows.length) return res.sendStatus(404);
    res.status(req.method === 'POST' ? 201 : 200).json(rows[0]);
  });
}
router.post(
  '/',
  requireCsrf,
  write(`
 INSERT INTO venues(owner_id,name,address) VALUES($1,$2,$3) RETURNING id,name,address`),
);
router.put(
  '/:venueId',
  requireCsrf,
  write(`
 UPDATE venues SET name=$2,address=$3 WHERE owner_id=$1 AND id=$4 RETURNING id,name,address`),
);
router.post(
  '/:venueId/rooms',
  requireCsrf,
  write(
    `
 INSERT INTO rooms(venue_id,name,capacity,hourly_rate_npr,equipment,paused)
 SELECT id,$2,$3,$4,$5,$6 FROM venues WHERE owner_id=$1 AND id=$7 RETURNING *`,
    true,
  ),
);
router.put(
  '/:venueId/rooms/:roomId',
  requireCsrf,
  write(
    `
 UPDATE rooms r SET name=$2,capacity=$3,hourly_rate_npr=$4,equipment=$5,paused=$6
 FROM venues v WHERE v.owner_id=$1 AND v.id=$7 AND r.venue_id=v.id AND r.id=$8 RETURNING r.*`,
    true,
  ),
);
module.exports = router;
