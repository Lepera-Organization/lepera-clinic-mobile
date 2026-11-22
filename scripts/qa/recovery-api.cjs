// Real reset writes use only this named local QA database and an owned synthetic account.
const assert = require('node:assert/strict');
const { randomUUID, randomBytes, createHash } = require('node:crypto');
const path = require('node:path'), fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const database = new URL(process.env.RECOVERY_QA_DATABASE_URL);
assert.equal(database.hostname, '127.0.0.1'); assert.equal(database.port, '51235'); assert.equal(database.pathname, '/lepera_native_qa');
const api = process.env.RECOVERY_QA_API_URL || 'http://127.0.0.1:3338/api';
const preview = process.env.MOBILE_PREVIEW_URL || 'http://localhost:8082';
for (const value of [api, preview]) assert.ok(['localhost','127.0.0.1'].includes(new URL(value).hostname));
const root = process.env.LEPERA_MONOREPO_PATH || path.resolve(__dirname, '../../../lepera-clinic');
const { createPrismaClient } = require(path.join(root, 'packages/database/dist'));
const db = createPrismaClient(database.toString());
const email = `recovery-qa-${randomUUID()}@example.invalid`, password = 'QaRecovery@123', nextPassword = 'QaRecovery@456';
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
  for (const table of ['user','patient','patientPhone','patientAddress','appointment','clinicalRecord','waitlist','notification','passwordResetToken']) tables[table] = await db[table].findMany({ orderBy: { id: 'asc' } });
  return createHash('sha256').update(JSON.stringify(tables)).digest('hex');
}
function cpfFromBase(base) {
  let cpf = String(base);
  for (const size of [9,10]) cpf += (([...cpf].reduce((sum, digit, i) => sum + Number(digit) * (size + 1 - i), 0) * 10) % 11) % 10;
  return cpf;
}
async function credential(expired = false) {
  const token = randomBytes(32).toString('base64url');
  await db.passwordResetToken.create({ data: { userId, tokenHash: createHash('sha256').update(token).digest('hex'), expiresAt: new Date(Date.now() + (expired ? -60000 : 60000)) } });
  return token;
}
(async () => {
  try {
    assert.equal((await call('/health')).status, 200); baseline = await snapshot();
    let cpf; do { cpf = cpfFromBase(100000000 + Math.floor(Math.random() * 899999999)); } while (await db.user.findUnique({ where: { cpf } }));
    const registered = await call('/auth/register', null, 'POST', { name: 'Paciente QA Recuperação', email, password, cpf, birthDate: '2000-02-29', phone: '11987654321' });
    userId = (await db.user.findUnique({ where: { email } }))?.id; assert.equal(registered.status, 201); assert.ok(userId);
    const login = await call('/auth/login', null, 'POST', { email, password }); assert.equal(login.status, 201);
    const previousSession = login.data.accessToken;
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    const errors = [], resetWrites = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (new URL(request.url()).pathname === '/api/auth/reset-password') resetWrites.push(request.method()); });
    const field = name => page.getByLabel(name, { exact: true }).filter({ visible: true });
    async function openForm() {
      await page.goto(preview);
      await page.getByRole('button', { name: 'Esqueci minha senha' }).click();
      await page.getByRole('button', { name: 'Já tenho o link' }).click();
      await page.getByRole('heading', { name: 'Definir nova senha' }).waitFor();
    }
    async function submit(token, secret = nextPassword) {
      await field('Link recebido por e-mail').fill(`https://lepera-clinic.vercel.app/auth/reset-password?token=${token}`);
      await field('Nova senha').fill(secret); await field('Confirmar nova senha').fill(secret);
      await page.getByRole('button', { name: 'Salvar nova senha' }).click();
    }
    async function enter(secret) {
      await page.getByRole('textbox', { name: 'E-mail', exact: true }).fill(email);
      await field('Senha').fill(secret); await page.getByRole('button', { name: 'Entrar', exact: true }).click();
      await page.getByRole('heading', { name: 'Olá, Paciente!' }).waitFor();
    }
    await page.goto(preview); await page.getByRole('button', { name: 'Esqueci minha senha' }).click();
    await page.getByRole('textbox', { name: 'E-mail', exact: true }).fill(email);
    await page.getByRole('button', { name: 'Enviar link de recuperação' }).click();
    await page.getByText(/Não foi possível solicitar a recuperação/).waitFor();
    assert.equal(await db.passwordResetToken.count({ where: { userId } }), 0);
    pass('Native request handles the real local API with SMTP disabled without claiming email delivery');

    const token = await credential();
    await openForm(); await submit(token);
    await page.getByText(/Sua senha foi redefinida/).waitFor();
    assert.equal((await call('/profile/me', previousSession)).status, 401);
    const saved = await db.user.findUniqueOrThrow({ where: { id: userId } }); assert.equal(saved.sessionVersion, 1);
    const used = await db.passwordResetToken.findUniqueOrThrow({ where: { tokenHash: createHash('sha256').update(token).digest('hex') } }); assert.ok(used.usedAt);
    assert.equal(resetWrites.length, 1);
    await page.getByRole('button', { name: 'Entrar com a nova senha' }).click(); await enter(nextPassword);
    pass('Native reset persists the new password, consumes the hashed credential, invalidates prior sessions and logs in');

    for (const bad of [token, await credential(true)]) {
      await openForm(); await submit(bad);
      await page.getByText(/já foi utilizado ou expirou/).waitFor();
      assert.equal(await field('Nova senha').count(), 0);
      assert.equal((await db.user.findUniqueOrThrow({ where: { id: userId } })).sessionVersion, 1);
    }
    await db.user.update({ where: { id: userId }, data: { isActive: false } });
    await openForm(); await submit(await credential());
    await page.getByText(/já foi utilizado ou expirou/).waitFor();
    await db.user.update({ where: { id: userId }, data: { isActive: true } });
    pass('Used, expired and inactive-account credentials are rejected without changing the password/session version');

    const last = await credential(), finalPassword = 'QaRecovery@789';
    let intercepted = 0;
    await page.route('**/api/auth/reset-password', async route => {
      intercepted++; const response = await route.fetch(); assert.equal(response.status(), 201); await route.abort('failed');
    });
    await openForm(); await submit(last, finalPassword);
    await page.getByText(/Ela pode ter sido concluída/).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Salvar nova senha' }).count(), 0);
    assert.equal(intercepted, 1); assert.equal((await db.user.findUniqueOrThrow({ where: { id: userId } })).sessionVersion, 2);
    await page.getByRole('button', { name: 'Voltar ao login' }).click(); await enter(finalPassword);
    assert.deepEqual(errors, []);
    pass('Lost response after real commit blocks blind retry; the new password still logs in with one reset POST');
  } finally {
    if (browser) await browser.close();
    if (userId) await db.user.delete({ where: { id: userId } });
    if (baseline) { assert.equal(await snapshot(), baseline, 'Existing accounts, reset credentials and clinical data must be preserved'); pass('Owned account/credentials removed; pre-existing data preserved'); }
    await db.$disconnect();
  }
  fs.mkdirSync('work/recovery-qa', { recursive: true });
  fs.writeFileSync('work/recovery-qa/api-results.json', JSON.stringify({ passed: true, results }, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
