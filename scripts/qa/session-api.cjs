// Mutations are restricted to one owned account in the named loopback QA database.
const assert = require('node:assert/strict');
const { randomUUID, randomBytes, createHash } = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const database = new URL(process.env.SESSION_QA_DATABASE_URL);
assert.equal(database.hostname, '127.0.0.1'); assert.equal(database.port, '51235'); assert.equal(database.pathname, '/lepera_native_qa');
const api = process.env.SESSION_QA_API_URL || 'http://127.0.0.1:3338/api';
const preview = process.env.MOBILE_PREVIEW_URL || 'http://localhost:8082';
for (const url of [api, preview]) assert.ok(['localhost', '127.0.0.1'].includes(new URL(url).hostname));
const root = process.env.LEPERA_MONOREPO_PATH || path.resolve(__dirname, '../../../lepera-clinic');
const { createPrismaClient } = require(path.join(root, 'packages/database/dist'));
const db = createPrismaClient(database.toString());
const email = `session-qa-${randomUUID()}@example.invalid`, password = 'QaSession@123', newPassword = 'QaSession@456';
let browser, userId, baseline;
const results = [], pass = label => { results.push(label); console.log('PASS ' + label); };
async function call(route, token, method = 'GET', body) {
  const response = await fetch(api + route, { method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(15000),
  });
  return { status: response.status, data: await response.json() };
}
async function snapshot() {
  const tables = {};
  for (const table of ['user','patient','patientPhone','patientAddress','appointment','clinicalRecord','waitlist','notification','passwordResetToken']) {
    tables[table] = await db[table].findMany({ orderBy: { id: 'asc' } });
  }
  return createHash('sha256').update(JSON.stringify(tables)).digest('hex');
}
function cpfFromBase(base) {
  let cpf = String(base);
  for (const size of [9,10]) cpf += (([...cpf].reduce((sum, digit, i) => sum + Number(digit) * (size + 1 - i), 0) * 10) % 11) % 10;
  return cpf;
}
(async () => {
  try {
    assert.equal((await call('/health')).status, 200); baseline = await snapshot();
    let cpf;
    do { cpf = cpfFromBase(100000000 + Math.floor(Math.random() * 899999999)); } while (await db.user.findUnique({ where: { cpf } }));
    const registered = await call('/auth/register', null, 'POST', { name: 'Paciente QA Sessão', email, password, cpf, birthDate: '2000-02-29', phone: '11987654321' });
    userId = (await db.user.findUnique({ where: { email } }))?.id;
    assert.equal(registered.status, 201); assert.ok(userId);
    const login = await call('/auth/login', null, 'POST', { email, password });
    assert.equal(login.status, 201); const oldToken = login.data.accessToken;
    assert.equal((await call('/profile/me', oldToken)).status, 200);
    const parts = oldToken.split('.'); parts[2] = (parts[2][0] === 'a' ? 'b' : 'a') + parts[2].slice(1);
    assert.equal((await call('/profile/me', parts.join('.'))).status, 401);
    pass('Real patient login works; a forged token is rejected');

    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    const errors = []; page.on('pageerror', error => errors.push(error.message));
    async function enter(secret) {
      await page.locator('input[type="email"]').fill(email); await page.locator('input[type="password"]').fill(secret);
      await page.getByRole('button', { name: 'Entrar', exact: true }).click();
      await page.getByRole('heading', { name: 'Olá, Paciente!' }).waitFor();
    }
    await page.goto(preview); await enter(password);
    await db.user.update({ where: { id: userId }, data: { isActive: false } });
    assert.equal((await call('/profile/me', oldToken)).status, 401);
    await page.getByRole('button', { name: 'Ver meus avisos' }).click();
    await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor();
    assert.equal(await page.locator('a[href="/profile"]').count(), 0);
    pass('Account deactivation rejects the real session and removes the mobile private screens');

    await db.user.update({ where: { id: userId }, data: { isActive: true } }); await enter(password);
    // Seed only the owned recovery credential; never send an email or print its raw value.
    const reset = randomBytes(32).toString('base64url');
    await db.passwordResetToken.create({ data: { userId, tokenHash: createHash('sha256').update(reset).digest('hex'), expiresAt: new Date(Date.now() + 60000) } });
    assert.equal((await call('/auth/reset-password', null, 'POST', { token: reset, password: newPassword })).status, 201);
    assert.equal((await call('/profile/me', oldToken)).status, 401);
    await page.getByRole('button', { name: 'Ver meus avisos' }).click();
    await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor();
    assert.equal((await call('/auth/reset-password', null, 'POST', { token: reset, password: newPassword })).status, 400);
    assert.equal((await call('/auth/login', null, 'POST', { email, password })).status, 401);
    pass('Actual password reset invalidates old app sessions, is single-use and rejects the old password');

    await enter(newPassword);
    await db.user.update({ where: { id: userId }, data: { role: 'RECEPTIONIST' } });
    await page.locator('a[href="/profile"]').click();
    await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor();
    assert.equal(await page.getByRole('heading', { name: 'Meu perfil', exact: true }).count(), 0);
    assert.deepEqual(errors, []);
    pass('Role change returned by the real profile endpoint closes the patient app session');
  } finally {
    if (browser) await browser.close();
    if (userId) await db.user.delete({ where: { id: userId } });
    if (baseline) { assert.equal(await snapshot(), baseline, 'Existing accounts, recovery credentials and clinical data must be preserved'); pass('Owned fixture removed; existing accounts, credentials, notices and clinical data preserved'); }
    await db.$disconnect();
  }
  fs.mkdirSync('work/session-qa', { recursive: true });
  fs.writeFileSync('work/session-qa/api-results.json', JSON.stringify({ passed: true, results }, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
