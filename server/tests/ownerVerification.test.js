const request = require("supertest");
const db = require("../src/db");
const app = require("../src/app");
const { generateToken, hashToken } = require("../src/utils/crypto");
const ids = [];

async function actor(role) {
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
    "INSERT INTO user_roles(user_id,role,status) VALUES($1,$2,'pending')",
    [id, role],
  );
  await db.query(
    "INSERT INTO sessions(user_id,session_token_hash,csrf_token,expires_at) VALUES($1,$2,$3,now()+interval '1 hour')",
    [id, hashToken(sid), csrf],
  );
  return (method, token = csrf) =>
    request(app)
      [method]("/api/owner-verification")
      .set("Cookie", "taalmel_sid=" + sid)
      .set("X-CSRF-Token", token);
}
afterAll(async () => {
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
