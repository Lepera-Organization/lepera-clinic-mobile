// Real writes ONLY in the explicitly named loopback QA database; own fixture is removed.
const assert = require('node:assert/strict');
const { randomUUID, createHash } = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const database = new URL(process.env.PROFILE_QA_DATABASE_URL);
assert.equal(database.hostname, '127.0.0.1');
assert.equal(database.pathname, '/lepera_native_qa');
assert.equal(database.port, '51235');
const api = process.env.PROFILE_QA_API_URL || 'http://127.0.0.1:3338/api';
const preview = process.env.MOBILE_PREVIEW_URL || 'http://localhost:8082';
for (const value of [api, preview]) assert.ok(['127.0.0.1', 'localhost'].includes(new URL(value).hostname));
const root = process.env.LEPERA_MONOREPO_PATH || path.resolve(__dirname, '../../../lepera-clinic');
const { createPrismaClient } = require(path.join(root, 'packages/database/dist'));
const db = createPrismaClient(database.toString());
const results = [];
const email = `profile-qa-${randomUUID()}@example.invalid`;
const password = 'QaProfile@123';
let userId, browser, baseline;
const pass = label => { results.push(label); console.log('PASS ' + label); };
async function call(route, token, method = 'GET', body) {
  const response = await fetch(api + route, { method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(15000),
  });
  return { status: response.status, data: await response.json() };
}
async function snapshot() {
  const tables = {};
  for (const table of ['user', 'patient', 'patientPhone', 'patientAddress', 'appointment', 'clinicalRecord', 'waitlist']) {
    tables[table] = await db[table].findMany({ orderBy: { id: 'asc' } });
  }
  return createHash('sha256').update(JSON.stringify(tables)).digest('hex');
}
function cpfFromBase(base) {
  let cpf = String(base);
  for (const size of [9, 10]) {
    const sum = [...cpf].reduce((total, digit, i) => total + Number(digit) * (size + 1 - i), 0);
    cpf += ((sum * 10) % 11) % 10;
  }
  return cpf;
}
(async () => {
  try {
    assert.equal((await call('/health')).status, 200);
    baseline = await snapshot();
    let cpf;
    do { cpf = cpfFromBase(100000000 + Math.floor(Math.random() * 899999999)); }
    while (await db.user.findUnique({ where: { cpf } }));
    const registered = await call('/auth/register', null, 'POST', {
      name: 'Paciente QA Perfil', email, password, cpf, birthDate: '2000-02-29', phone: '11987654321',
    });
    // Find the owned fixture even if the registration response differs from the expected contract.
    userId = (await db.user.findUnique({ where: { email }, select: { id: true } }))?.id;
    assert.equal(registered.status, 201);
    assert.ok(userId);
    const login = await call('/auth/login', null, 'POST', { email, password });
    assert.equal(login.status, 201);
    const token = login.data.accessToken;
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(preview);
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.locator('a[href="/profile"]').click();
    await page.getByRole('button', { name: 'Editar meus dados' }).click();
    const entries = {
      'Nome completo': 'Paciente QA Atualizado', 'Nascimento (DD/MM/AAAA)': '01032000',
      'Telefone com DDD': '21987654321', CEP: '01001000', Rua: 'Rua Sintética', Número: '42',
      'Complemento (opcional)': 'Sala QA', Bairro: 'Centro', Cidade: 'São Paulo', UF: 'sp',
      'Operadora (opcional)': 'Convênio Sintético', 'Número do plano (opcional)': 'QA-123',
      'Nome do contato ou responsável': 'Contato Sintético', 'Telefone do contato com DDD': '11999990000',
    };
    for (const [label, value] of Object.entries(entries)) await page.getByRole('textbox', { name: label, exact: true }).fill(value);
    await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click();
    await page.getByText('Perfil atualizado. Seus dados foram salvos na clínica.', { exact: true }).waitFor();
    const saved = (await call('/profile/me', token)).data;
    assert.equal(saved.name, 'Paciente QA Atualizado'); assert.equal(saved.cpf, cpf);
    assert.equal(saved.birthDate.slice(0, 10), '2000-03-01');
    assert.equal(saved.patient.phones[0].phone, '21987654321');
    assert.equal(saved.patient.insuranceNumber, 'QA-123');
    assert.equal(saved.patient.emergencyContactPhone, '11999990000');
    assert.deepEqual(Object.fromEntries(['street', 'number', 'complement', 'neighborhood', 'city', 'state', 'zipCode'].map(key => [key, saved.patient.addresses[0][key]])), {
      street: 'Rua Sintética', number: '42', complement: 'Sala QA', neighborhood: 'Centro', city: 'São Paulo', state: 'SP', zipCode: '01001-000',
    });
    const persisted = await db.user.findUniqueOrThrow({ where: { id: userId }, include: { patient: { include: { addresses: true, phones: true } } } });
    assert.equal(persisted.patient.addresses.length, 1); assert.equal(persisted.patient.phones.length, 1);
    pass('Mobile UI persisted all editable field groups in real NestJS/PostgreSQL');
    await page.locator('a[href="/"]').click();
    await page.getByText(/Olá, Paciente/).waitFor();
    await page.locator('a[href="/profile"]').click();
    await page.getByRole('button', { name: 'Editar meus dados' }).click();
    assert.equal(await page.getByRole('textbox', { name: 'Nome completo', exact: true }).inputValue(), 'Paciente QA Atualizado');
    assert.equal(await page.getByRole('textbox', { name: 'Nascimento (DD/MM/AAAA)', exact: true }).inputValue(), '01/03/2000');
    assert.equal(await page.getByRole('textbox', { name: 'CEP', exact: true }).inputValue(), '01001-000');
    pass('Reopened editor reads the saved values and preserves the birth date');
    const other = await db.patient.findFirstOrThrow({ where: { userId: { not: userId } } });
    assert.equal((await call(`/patients/${other.id}`, token, 'PATCH', { name: 'Forbidden' })).status, 403);
    assert.equal((await call('/patients/me', token, 'PATCH', { cpf: cpfFromBase(987654321) })).status, 400);
    assert.equal((await call('/patients/me', token, 'PATCH', { role: 'ADMIN' })).status, 400);
    assert.equal((await call('/patients/me', token, 'PATCH', { phone: '123' })).status, 400);
    assert.equal((await call('/patients/me', token, 'PATCH', { birthDate: '2001-02-29' })).status, 400);
    assert.equal((await call('/patients/me', null, 'PATCH', { name: 'Forbidden' })).status, 401);
    pass('API rejects another patient, locked CPF, role injection, invalid phone/date and anonymous writes');
    assert.equal((await call('/patients/me', token, 'PATCH', { insuranceProvider: null, insuranceNumber: null, emergencyContactName: null, emergencyContactPhone: null })).status, 200);
    const cleared = (await call('/profile/me', token)).data;
    assert.equal(cleared.patient.insuranceProvider, null); assert.equal(cleared.patient.emergencyContactPhone, null);
    assert.equal(cleared.patient.addresses.length, 1); assert.equal(cleared.patient.phones.length, 1);
    assert.equal(cleared.cpf, cpf); assert.equal(cleared.name, 'Paciente QA Atualizado');
    assert.deepEqual(errors, []);
    pass('Optional fields clear explicitly without deleting phone, address or identity');
  } finally {
    if (browser) await browser.close();
    if (userId) await db.user.delete({ where: { id: userId } });
    if (baseline) {
      assert.equal(await snapshot(), baseline, 'Existing users, profiles and clinical/agenda records must be preserved');
      pass('Owned fixture removed; existing profile, appointment, clinical and waitlist data preserved');
    }
    await db.$disconnect();
  }
  fs.mkdirSync('work/profile-qa', { recursive: true });
  fs.writeFileSync('work/profile-qa/api-results.json', JSON.stringify({ passed: true, results }, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
