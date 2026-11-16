// Run against an exported mobile web preview. Every API call is intercepted.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const base = process.env.MOBILE_PREVIEW_URL || 'http://localhost:8082';
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname), 'Use a local preview');
const output = path.resolve('work/cancellation-qa');
fs.mkdirSync(output, { recursive: true });
const now = Date.parse('2026-11-14T15:00:00Z');
const profile = {
  id: 'patient-test', name: 'Paciente de Teste', email: 'paciente@example.invalid',
  role: 'PATIENT', cpf: null,
  patient: { insuranceProvider: null, phones: [], responsibleDoctor: null },
};

async function check(browser, mode, width, colorScheme) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, colorScheme });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.install({ time: now });
  const future = {
    id: 'own-future', startDatetime: '2026-11-17T15:00:00Z', durationMinutes: 50,
    modality: 'IN_PERSON', status: 'CONFIRMED', doctor: { user: { name: 'Dra. Teste' } },
  };
  const appointments = [
    future,
    { ...future, id: 'near', startDatetime: '2026-11-14T17:00:00Z', doctor: { user: { name: 'Dr. Breve' } } },
    { ...future, id: 'finished', status: 'COMPLETED' },
  ];
  const payloads = [];
  let reads = 0;
  await page.route('**/api/**', async route => {
    const req = route.request();
    const endpoint = new URL(req.url()).pathname;
    if (endpoint === '/api/auth/login') return route.fulfill({ json: { accessToken: 'fixture-token', user: profile } });
    if (endpoint === '/api/notifications/unread-count') return route.fulfill({ json: { count: 0 } });
    if (endpoint === '/api/profile/me') return route.fulfill({ json: profile });
    if (endpoint === '/api/appointments/mine') {
      reads++;
      return route.fulfill({ json: appointments });
    }
    if (endpoint === '/api/schedule-requests/mine') return route.fulfill({ json: [] });
    if (endpoint === '/api/appointments/available-slots') return route.fulfill({ json: { items: [] } });
    if (endpoint === '/api/appointments/own-future/cancel') {
      assert.equal(req.method(), 'PATCH');
      assert.equal(req.headers().authorization, 'Bearer fixture-token');
      payloads.push(req.postDataJSON());
      if (mode === 'conflict') {
        future.status = 'RESCHEDULED';
        return route.fulfill({ status: 409, json: { message: 'Esta consulta não pode mais ser cancelada' } });
      }
      if (mode === 'unauthorized') return route.fulfill({ status: 401, json: { message: 'Sessão expirada' } });
      future.status = 'CANCELLED';
      future.cancelReason = req.postDataJSON().reason ?? null;
      if (mode === 'lost-response') return route.abort('failed');
      await new Promise(resolve => setTimeout(resolve, 250));
      return route.fulfill({ json: { id: future.id, status: future.status } });
    }
    errors.push(`Unexpected API call ${req.method()} ${endpoint}`);
    return route.fulfill({ status: 500, json: { message: 'Unexpected test request' } });
  });
  try {
    await page.goto(base);
    await page.locator('input[autocomplete="email"],input[type="email"]').first().fill(profile.email);
    await page.locator('input[type="password"]').fill('fixture-password');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.locator('a[href="/appointments"]').click();
    await page.getByText('Para cancelar com menos de 24 horas, fale com a recepção.', { exact: true }).waitFor();
    const cancel = page.getByRole('button', { name: /^Cancelar consulta com/ });
    assert.equal(await cancel.count(), 1, 'Only the eligible consultation has a cancel action');
    await cancel.click();
    await page.getByText('Cancelar esta consulta?', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Manter consulta', exact: true }).click();
    assert.equal(payloads.length, 0, 'Keeping the appointment does not write');
    await cancel.click();
    await page.getByRole('textbox', { name: 'Motivo do cancelamento (opcional)', exact: true }).fill(mode === 'optional' ? '' : '  Preciso de outro dia.  ');
    await page.clock.runFor(500);
    await page.screenshot({ path: path.join(output, `${mode}-${width}-${colorScheme}.png`), animations: 'disabled' });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'No horizontal overflow');
    const confirm = page.getByRole('button', { name: 'Confirmar cancelamento', exact: true });
    await confirm.evaluate(button => { button.click(); button.click(); });
    if (mode === 'unauthorized') {
      await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor();
    } else if (mode === 'conflict' || mode === 'lost-response') {
      await page.getByRole('button', { name: 'Atualizar consulta', exact: true }).waitFor();
      assert.equal(await page.getByText('Consulta cancelada. O horário foi liberado e a equipe foi avisada.', { exact: true }).count(), 0);
      assert.equal(await confirm.count(), 0, 'Read before retrying a failed write');
      await page.getByRole('button', { name: 'Atualizar consulta', exact: true }).click();
      await page.getByText(mode === 'conflict' ? /A consulta foi atualizada e não pode ser cancelada/ : /A consulta já consta como cancelada/).waitFor();
      await page.getByText(mode === 'conflict' ? 'Remarcada' : 'Cancelada', { exact: true }).waitFor();
    } else {
      await page.getByText('Consulta cancelada. O horário foi liberado e a equipe foi avisada.', { exact: true }).waitFor();
      await page.getByText('Cancelada', { exact: true }).waitFor();
      if (mode !== 'optional') await page.getByText('Motivo do cancelamento: Preciso de outro dia.', { exact: true }).waitFor();
      const before = reads;
      await page.locator('a[href="/calendar"]').click();
      await page.getByText('Meu calendário', { exact: true }).waitFor();
      await page.getByText('Nenhum horário livre informado', { exact: true }).waitFor();
      assert.ok(reads > before, 'Calendar reloads appointments on focus');
    }
    assert.equal(payloads.length, 1, 'Repeated tap sends one PATCH');
    assert.deepEqual(payloads[0], mode === 'optional' ? {} : { reason: 'Preciso de outro dia.' });
    assert.deepEqual(errors, []);
    console.log(`PASS ${mode}, ${width}px, ${colorScheme}`);
    return { mode, width, colorScheme, passed: true };
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  try {
    for (const [mode, width, theme] of [
      ['success', 320, 'light'], ['optional', 390, 'dark'],
      ['conflict', 390, 'dark'], ['lost-response', 320, 'light'], ['unauthorized', 390, 'light'],
    ]) results.push(await check(browser, mode, width, theme));
    fs.writeFileSync(path.join(output, 'ui-results.json'), JSON.stringify(results, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
