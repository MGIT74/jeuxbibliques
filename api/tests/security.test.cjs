const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../src/middleware/auth.js'), 'utf8');
function middleware(user, payload) {
  const module = { exports: {} };
  const query = async sql => sql.startsWith('SELECT') ? [[user]] : [];
  vm.runInNewContext(source, { module, process: { env: { JWT_SECRET: 'test-only' } }, require: id => id === 'jsonwebtoken' ? { verify: () => payload } : { query } });
  return module.exports;
}
async function request(m) {
  let status = 200, next = false;
  const req = { headers: { authorization: 'Bearer test' } };
  const res = { status(n) { status = n; return this; }, json() {}, set() {} };
  await m.requireAuth(req, res, () => { next = true; });
  return { status, next, req };
}
const fresh = () => ({ sub: 'u', ver: 2, iat: Math.floor(Date.now()/1000) });
test('sanitize strips credentials and recovery tokens', () => {
  const m = middleware({}, fresh());
  const safe = m.sanitizeUser({ id:'u', password:'hash', verification_token:'v', password_reset_token:'r', auth_version:2 });
  assert.equal(JSON.stringify(safe), '{"id":"u"}');
});
test('revoked token is rejected', async () => {
  const result = await request(middleware({ id:'u', auth_version:3 }, fresh()));
  assert.equal(result.status, 401); assert.equal(result.next, false);
});
test('blocked account is rejected', async () => {
  assert.equal((await request(middleware({ id:'u', auth_version:2, is_blocked:1 }, fresh()))).status,403);
});
test('admin session limit is enforced', async () => {
  const payload = {...fresh(), iat: Math.floor(Date.now()/1000)-90000};
  assert.equal((await request(middleware({ id:'u', auth_version:2, is_admin:1 },payload))).status,401);
});
test('password hash stays available internally for password confirmation', async () => {
  const result = await request(middleware({ id:'u', auth_version:2, password:'hash' }, fresh()));
  assert.equal(result.next,true); assert.equal(result.req.user.password,'hash');
});
