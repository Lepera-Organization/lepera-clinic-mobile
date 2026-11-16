// Real API/UI writes are restricted to this named loopback QA database and owned fixtures.
const assert = require('node:assert/strict');
const { randomUUID, createHash } = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const database = new URL(process.env.NOTIFICATIONS_QA_DATABASE_URL);
assert.equal(database.hostname, '127.0.0.1');
assert.equal(database.pathname, '/lepera_native_qa');
assert.equal(database.port, '51235');
const api = process.env.NOTIFICATIONS_QA_API_URL || 'http://127.0.0.1:3338/api';
const preview = process.env.MOBILE_PREVIEW_URL || 'http://localhost:8082';
for (const value of [api, preview]) assert.ok(['127.0.0.1', 'localhost'].includes(new URL(value).hostname));
const root = process.env.LEPERA_MONOREPO_PATH || path.resolve(__dirname, '../../../lepera-clinic');
const { createPrismaClient } = require(path.join(root, 'packages/database/dist'));
const db = createPrismaClient(database.toString());
const users = [], appointmentIds = [], results = [];
const password = 'QaNotice@123';
let browser, baseline;
const pass = label => { results.push(label); console.log('PASS ' + label); };
async function call(route, token, method = 'GET', body) {
  const response = await fetch(api + route, { method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(15000),
  });
  return { status: response.status, data: await response.json(), cache: response.headers.get('cache-control') };
}
async function snapshot() {
  const tables = {};
  for (const table of ['user', 'patient', 'patientPhone', 'patientAddress', 'appointment', 'clinicalRecord', 'waitlist', 'notification']) {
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
async function createPatient() {
  const email = `notice-qa-${randomUUID()}@example.invalid`;
  let cpf;
  do { cpf = cpfFromBase(100000000 + Math.floor(Math.random() * 899999999)); }
  while (await db.user.findUnique({ where: { cpf } }));
  const registered = await call('/auth/register', null, 'POST', {
    name: 'Paciente QA Avisos', email, password, cpf, birthDate: '2000-02-29', phone: '11987654321',
  });
  const user = await db.user.findUnique({ where: { email }, include: { patient: true } });
  if (user) users.push(user.id);
  assert.equal(registered.status, 201); assert.ok(user?.patient);
  const login = await call('/auth/login', null, 'POST', { email, password });
  assert.equal(login.status, 201);
  return { ...user, token: login.data.accessToken };
}
(async () => {
  try {
    assert.equal((await call('/health')).status, 200);
    baseline = await snapshot();
    const patient = await createPatient(), other = await createPatient();
    const doctor = await db.doctor.findFirstOrThrow();
    async function appointment(patientId, offset) {
      const start = Date.now() + (30 + offset) * 86400000;
      const item = await db.appointment.create({ data: {
        patientId, doctorId: doctor.id, startDatetime: new Date(start), endDatetime: new Date(start + 3000000),
        durationMinutes: 50, status: 'CONFIRMED',
      } });
      appointmentIds.push(item.id); return item;
    }
    const target = await appointment(patient.patient.id, 0);
    const additional = await appointment(patient.patient.id, 1);
    const foreignAppointment = await appointment(other.patient.id, 2);
    async function notice(title, userId = patient.id, appointmentId = target.id, isRead = false) {
      return db.notification.create({ data: { userId, appointmentId, isRead, type: 'confirmacao', title, message: 'Aviso sintético para QA.' } });
    }
    const first = await notice('Confirmação QA');
    const second = await notice('Atualização por outro acesso QA');
    const legacy = await notice('Aviso sem consulta QA', patient.id, null, true);
    const wrongLink = await notice('Referência indisponível QA', patient.id, foreignAppointment.id, true);
    const foreignNotice = await notice('Aviso privado de outro paciente', other.id, foreignAppointment.id);
    const listed = await call('/notifications', patient.token);
    assert.equal(listed.status, 200); assert.equal(listed.cache, 'private, no-store');
    assert.equal(listed.data.length, 4); assert.ok(listed.data.every(item => item.id !== foreignNotice.id));
    assert.equal((await call('/notifications/unread-count', patient.token)).data.count, 2);
    for (const route of ['/notifications', '/notifications/unread-count']) assert.equal((await call(route)).status, 401);
    assert.equal((await call(`/notifications/${first.id}/read`, null, 'PATCH')).status, 401);
    assert.equal((await call(`/notifications/${foreignNotice.id}/read`, patient.token, 'PATCH')).status, 404);
    assert.equal((await call(`/notifications/${randomUUID()}/read`, patient.token, 'PATCH')).status, 404);
    assert.equal((await db.notification.findUniqueOrThrow({ where: { id: foreignNotice.id } })).isRead, false);
    pass('Real API isolates notices/counts and rejects anonymous, foreign and missing reads');

    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    const errors = [], writes = [], detailRequests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
      const endpoint = new URL(request.url()).pathname;
      if (request.method() === 'PATCH') writes.push(endpoint);
      if (/\/appointments\/[0-9a-f-]{36}$/.test(endpoint)) detailRequests.push(endpoint);
    });
    await page.goto(preview);
    await page.locator('input[type="email"]').fill(patient.email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.getByRole('button', { name: 'Ver meus avisos', exact: true }).click();
    const card = id => page.getByTestId(`notification-${id}`);
    await card(first.id).getByRole('button', { name: 'Marcar como lido', exact: true }).click();
    await card(first.id).getByText('Lido', { exact: true }).waitFor();
    await page.getByText('1 aviso não lido', { exact: true }).last().waitFor();
    assert.equal((await db.notification.findUniqueOrThrow({ where: { id: first.id } })).isRead, true);
    assert.equal((await call('/notifications/unread-count', patient.token)).data.count, 1);
    assert.deepEqual(writes, [`/api/notifications/${first.id}/read`]);
    pass('Mobile UI marks an own notice as read and persists the same unread count in PostgreSQL');

    await card(first.id).getByRole('button', { name: 'Ver consulta', exact: true }).click();
    const list = page.getByTestId('appointments-list');
    await list.getByTestId(`appointment-${target.id}`).waitFor();
    assert.equal(await list.getByTestId(`appointment-${additional.id}`).count(), 0);
    await page.getByRole('button', { name: 'Voltar aos avisos' }).click();
    await card(legacy.id).getByRole('button', { name: 'Ver minhas consultas' }).click();
    await list.getByTestId(`appointment-${additional.id}`).waitFor();
    await page.locator('a[href="/notifications"]').click();
    await card(wrongLink.id).getByRole('button', { name: 'Ver consulta', exact: true }).click();
    await page.getByText('Consulta não disponível', { exact: true }).waitFor();
    assert.equal(await list.getByTestId(`appointment-${foreignAppointment.id}`).count(), 0);
    assert.deepEqual(detailRequests, []);
    pass('Own appointment opens; legacy opens own list; foreign reference never fetches another patient detail');

    await page.locator('a[href="/notifications"]').click();
    assert.equal((await call(`/notifications/${second.id}/read`, patient.token, 'PATCH')).status, 200);
    await page.getByRole('button', { name: 'Atualizar avisos', exact: true }).click();
    await card(second.id).getByText('Lido', { exact: true }).waitFor();
    await page.getByText('Nenhum aviso não lido', { exact: true }).last().waitFor();
    assert.equal((await call(`/notifications/${first.id}/read`, patient.token, 'PATCH')).status, 200);
    assert.equal((await call('/notifications/unread-count', patient.token)).data.count, 0);
    assert.equal((await call('/notifications/unread-count', other.token)).data.count, 1);
    pass('Read status from a second API client refreshes in the app; repeated marking is idempotent');

    await db.notification.createMany({ data: Array.from({ length: 51 }, (_, index) => ({
      userId: patient.id, type: 'alerta', title: `Aviso QA ${index}`, message: 'Somente teste local.',
      createdAt: new Date(Date.now() + index * 1000),
    })) });
    const limited = await call('/notifications', patient.token);
    assert.equal(limited.data.length, 50);
    assert.ok(limited.data.every((item, i, items) => !i || new Date(item.createdAt) <= new Date(items[i - 1].createdAt)));
    assert.equal((await call('/notifications/unread-count', patient.token)).data.count, 51);
    await page.getByRole('button', { name: 'Atualizar avisos', exact: true }).click();
    await page.getByText('51 avisos não lidos', { exact: true }).last().waitFor();
    assert.deepEqual(errors, []);
    pass('API returns the 50 most recent notices while the app keeps the full unread count');
  } finally {
    if (browser) await browser.close();
    await db.notification.deleteMany({ where: { userId: { in: users } } });
    await db.appointment.deleteMany({ where: { id: { in: appointmentIds } } });
    await db.user.deleteMany({ where: { id: { in: users } } });
    if (baseline) {
      assert.equal(await snapshot(), baseline, 'Existing profiles, notices/read states and clinical data must be preserved');
      pass('Owned fixtures removed; existing users, notices/read states, appointments and clinical data preserved');
    }
    await db.$disconnect();
  }
  fs.mkdirSync('work/notifications-qa', { recursive: true });
  fs.writeFileSync('work/notifications-qa/api-results.json', JSON.stringify({ passed: true, results }, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
