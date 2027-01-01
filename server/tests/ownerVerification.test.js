const request = require("supertest");
const db = require("../src/db");
const app = require("../src/app");
const { generateToken, hashToken } = require("../src/utils/crypto");
const ids = [];

async function actor(role, status = "pending") {
  const sid = generateToken();
  const csrf = generateToken();
  const {
    rows: [{ id }],
  } = await db.query(
    "INSERT INTO users(email,display_name,password_hash) VALUES ($1,'Fixture','unused') RETURNING id",
    [sid + "@example.test"],
  );
  ids.push(id);
  await db.query(
    "INSERT INTO user_roles(user_id,role,status) VALUES($1,$2,$3)",
    [id, role, status],
  );
  await db.query(
    "INSERT INTO sessions(user_id,session_token_hash,csrf_token,expires_at) VALUES($1,$2,$3,now()+interval '1 hour')",
    [id, hashToken(sid), csrf],
  );
  const call = (method, token = csrf, path = "") =>
    request(app)
      [method]("/api/owner-verification" + path)
      .set("Cookie", "taalmel_sid=" + sid)
      .set("X-CSRF-Token", token);
  call.ownerAccess = () =>
    request(app).get("/api/test/venue-owner").set("Cookie", "taalmel_sid=" + sid);
  call.id = id;
  return call;
}
afterAll(async () => {
  await db.query("DELETE FROM owner_reviews WHERE user_id=ANY($1::uuid[])", [
    ids,
  ]);
  if (ids.length)
    await db.query("DELETE FROM users WHERE id=ANY($1::uuid[])", [ids]);
  await db.getPool().end();
});
it("limits PAN submission to the signed-in owner and never returns PAN data", async () => {
  const owner = await actor("venue_owner");
  const other = await actor("venue_owner");
  const organiser = await actor("organiser");
  const payload = {
    pan: "012345678",
    business: "Example",
    payee: "Example",
    user_id: ids[1],
  };
  await request(app).get("/api/owner-verification").expect(401);
  await organiser("post").send(payload).expect(403);
  await owner("post", "").send(payload).expect(403);
  await owner("post")
    .send({ ...payload, pan: "123" })
    .expect(400);
  const responses = await Promise.all([
    owner("post").send(payload),
    owner("post").send(payload),
  ]);
  expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
  for (const r of responses) expect(r.text).not.toContain(payload.pan);
  const result = await owner("get")
    .expect(200)
    .expect("Cache-Control", "no-store");
  expect(result.body.application.decision).toBe("pending");
  expect(result.body.application).not.toHaveProperty("pan");
  await other("get").expect(200, { application: null });
});

async function submit(owner, pan) {
  await owner("post")
    .send({ business: "Fixture", payee: "Fixture", pan })
    .expect(201);
  const { rows } = await db.query(
    "SELECT submission_id FROM owner_verifications WHERE user_id = $1",
    [owner.id],
  );
  return rows[0].submission_id;
}

function review(admin, submissionId, decision = "approved") {
  return admin("post", undefined, "/reviews").send({ submissionId, decision });
}

async function state(owner) {
  const { rows } = await db.query(
    `SELECT v.decision, r.status, a.reviewer_id FROM owner_verifications v
     JOIN user_roles r USING (user_id)
     LEFT JOIN owner_reviews a USING (submission_id)
     WHERE v.user_id = $1 AND r.role = 'venue_owner'`,
    [owner.id],
  );
  return rows[0];
}

it("grants only the approved owner access on the existing session", async () => {
  const admin = await actor("admin", "active");
  const owner = await actor("venue_owner");
  const other = await actor("venue_owner");
  const pan = require("crypto").randomInt(100000000, 1000000000).toString();

  await owner.ownerAccess().expect(403);
  const first = await submit(owner, pan);
  await owner.ownerAccess().expect(403);
  await review(admin, first, "rejected").expect(200);
  await owner.ownerAccess().expect(403);

  const second = await submit(owner, pan);
  await owner.ownerAccess().expect(403);
  await review(admin, second).expect(200);
  await owner.ownerAccess().expect(200, { ok: true, role: "venue_owner" });
  await other.ownerAccess().expect(403);
  await admin.ownerAccess().expect(403);
  await owner("get", undefined, "/reviews").expect(403);
});

it("restricts private details and decisions to independent active admins with CSRF", async () => {
  const admin = await actor("admin", "active");
  const owner = await actor("venue_owner");
  const pan = require("crypto").randomInt(100000000, 1000000000).toString();
  const id = await submit(owner, pan);
  const path = "/reviews/" + id;
  await request(app).post("/api/owner-verification/reviews").expect(401);
  for (const denied of [
    owner,
    await actor("admin"),
    await actor("musician", "active"),
  ]) {
    await denied("get", undefined, path).expect(403);
    await review(denied, id).expect(403);
  }
  await admin("post", "", "/reviews")
    .send({ submissionId: id, decision: "approved" })
    .expect(403);
  await review(admin, id, "pending").expect(400);
  await db.query(
    "INSERT INTO user_roles(user_id,role,status) VALUES($1,'admin','active')",
    [owner.id],
  );
  await owner("get", undefined, path).expect(404);
  await review(owner, id).expect(409);
  const queue = await admin("get", undefined, "/reviews").expect(200);
  expect(queue.body.submissions).toContainEqual({
    submission_id: id,
    submitted_at: expect.any(String),
  });
  const detail = await admin("get", undefined, path)
    .expect(200)
    .expect("Cache-Control", "no-store");
  expect(detail.body.application.pan === pan).toBe(true);
  await review(admin, id, "rejected").expect(200, { decision: "rejected" });
  expect(await state(owner)).toEqual({
    decision: "rejected",
    status: "pending",
    reviewer_id: admin.id,
  });
  await admin("get", undefined, path).expect(404);
  const replacement = await submit(owner, pan);
  await review(admin, id).expect(409);
  await review(admin, replacement).expect(200, { decision: "approved" });
  await review(admin, replacement, "rejected").expect(409);
  expect(await state(owner)).toEqual({
    decision: "approved",
    status: "active",
    reviewer_id: admin.id,
  });
  const history = await db.query(
    "SELECT decision FROM owner_reviews WHERE user_id=$1 ORDER BY decision",
    [owner.id],
  );
  expect(history.rows).toEqual([
    { decision: "approved" },
    { decision: "rejected" },
  ]);
});

it("serializes competing decisions and rolls back conflicting approvals", async () => {
  const admin = await actor("admin", "active");
  const other = await actor("admin", "active");
  const owner = await actor("venue_owner");
  const duplicate = await actor("venue_owner");
  const pan = require("crypto").randomInt(100000000, 1000000000).toString();
  const id = await submit(owner, pan);
  const second = await submit(duplicate, pan);
  const results = await Promise.all([review(admin, id), review(other, id)]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  expect(await state(owner)).toEqual({
    decision: "approved",
    status: "active",
    reviewer_id: results[0].status === 200 ? admin.id : other.id,
  });
  const conflict = await review(admin, second).expect(409);
  expect(conflict.text.includes(pan)).toBe(false);
  expect(await state(duplicate)).toEqual({
    decision: "pending",
    status: "pending",
    reviewer_id: null,
  });
});
