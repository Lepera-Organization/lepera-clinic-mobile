// Synthetic UI cases only: every API request is intercepted; localhost required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const base = process.env.MOBILE_PREVIEW_URL || 'http://localhost:8082';
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));
const output = path.resolve('work/profile-qa');
fs.mkdirSync(output, { recursive: true });

async function check(browser, mode, width, colorScheme) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, colorScheme });
  const page = await context.newPage();
  const errors = [], writes = [];
  let failNextRead = false;
  const profile = {
    id: 'patient-test', name: 'Paciente Teste', email: 'patient@example.invalid', role: 'PATIENT',
    cpf: '52998224725', birthDate: '2000-02-29T12:00:00.000Z',
    patient: { phones: [{ phone: '11987654321' }], addresses: [], insuranceProvider: 'Plano antigo',
      insuranceNumber: '123', emergencyContactName: null, emergencyContactPhone: null, responsibleDoctor: null },
  };
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/**', async route => {
    const request = route.request(), endpoint = new URL(request.url()).pathname;
    if (endpoint === '/api/auth/login') return route.fulfill({ json: { accessToken: 'fixture-token', user: profile } });
    if (endpoint === '/api/notifications/unread-count') return route.fulfill({ json: { count: 0 } });
    if (endpoint === '/api/profile/me') {
      if (failNextRead) { failNextRead = false; return route.abort('failed'); }
      return route.fulfill({ json: profile });
    }
    if (endpoint === '/api/patients/me') {
      assert.equal(request.method(), 'PATCH');
      assert.equal(request.headers().authorization, 'Bearer fixture-token');
      const body = request.postDataJSON(); writes.push(body);
      if (mode === 'unauthorized') return route.fulfill({ status: 401, json: { message: 'Sessão expirada' } });
      if (mode === 'offline' && writes.length === 1) return route.abort('failed');
      if (mode === 'validation' && writes.length === 1) return route.fulfill({ status: 400, json: { message: 'Confira o nome informado.' } });
      if (body.name) profile.name = body.name;
      if (body.phone) profile.patient.phones[0].phone = body.phone;
      for (const key of ['insuranceProvider', 'insuranceNumber', 'emergencyContactName', 'emergencyContactPhone']) {
        if (key in body) profile.patient[key] = body[key];
      }
      if (mode === 'lost-response') return route.abort('failed');
      if (mode === 'readback') failNextRead = true;
      await new Promise(resolve => setTimeout(resolve, 200));
      return route.fulfill({ json: { id: 'patient-profile', user: profile } });
    }
    if (['/api/appointments/mine', '/api/schedule-requests/mine'].includes(endpoint)) return route.fulfill({ json: [] });
    errors.push(`Unexpected request ${request.method()} ${endpoint}`);
    return route.fulfill({ status: 500, json: { message: 'Unexpected test request' } });
  });
  try {
    await page.goto(base);
    await page.locator('input[type="email"]').fill(profile.email);
    await page.locator('input[type="password"]').fill('fixture-password');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.locator('a[href="/profile"]').click();
    await page.getByRole('button', { name: 'Editar meus dados' }).click();
    const name = page.getByRole('textbox', { name: 'Nome completo', exact: true });
    const save = page.getByRole('button', { name: 'Salvar alterações', exact: true });
    await name.waitFor();
    assert.equal(await save.isDisabled(), true);
    assert.equal(await page.getByRole('textbox', { name: 'CPF', exact: true }).evaluate(input => input.readOnly || input.disabled), true);
    if (mode === 'success') {
      await name.fill('X'); await save.click();
      await page.getByText('Informe o nome completo (pelo menos 2 caracteres).', { exact: true }).waitFor();
      assert.equal(await name.evaluate(el => el === document.activeElement), true);
      assert.equal(writes.length, 0);
      await name.fill('Rascunho');
      await page.getByRole('button', { name: 'Fechar edição' }).click();
      await page.getByRole('button', { name: 'Continuar editando' }).click();
      assert.equal(await name.inputValue(), 'Rascunho');
      await page.getByRole('textbox', { name: 'Telefone com DDD', exact: true }).fill('(11) 98765-4322');
      await page.getByRole('textbox', { name: 'Operadora (opcional)', exact: true }).fill('');
    }
    await name.fill('Nome Atualizado');
    if (mode === 'conflict') profile.name = 'Alterado pela Recepção';
    else profile.patient.insuranceNumber = 'Alterado na clínica';
    await page.screenshot({ path: path.join(output, `${mode}-${width}-${colorScheme}.png`), animations: 'disabled' });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await save.evaluate(button => { button.click(); button.click(); });
    if (mode === 'conflict') {
      await page.getByRole('button', { name: 'Carregar cadastro atual e descartar edição' }).click();
      assert.equal(await name.inputValue(), 'Alterado pela Recepção');
      assert.equal(writes.length, 0);
    } else if (mode === 'unauthorized') {
      await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor();
      assert.equal(writes.length, 1);
    } else {
      if (['lost-response', 'readback', 'offline'].includes(mode)) {
        await page.getByRole('button', { name: 'Conferir dados salvos' }).click();
        if (mode === 'offline') {
          await page.getByText(/A alteração ainda não consta/).waitFor();
          assert.equal(await name.inputValue(), 'Nome Atualizado');
          await save.click();
        }
      } else if (mode === 'validation') {
        await page.getByText('Confira o nome informado.', { exact: true }).waitFor();
        assert.equal(await name.inputValue(), 'Nome Atualizado');
        await save.click();
      }
      await page.getByText(/Perfil atualizado\. Seus dados|Seus dados já estão atualizados/).waitFor();
      assert.equal(writes.length, ['offline', 'validation'].includes(mode) ? 2 : 1);
      assert.deepEqual(writes[0], mode === 'success' ? { name: 'Nome Atualizado', phone: '11987654322', insuranceProvider: null } : { name: 'Nome Atualizado' });
      assert.equal(profile.patient.insuranceNumber, 'Alterado na clínica');
      await page.locator('a[href="/"]').click();
      await page.getByText(/Olá, Nome/).waitFor();
      await page.locator('a[href="/profile"]').click();
      await page.getByRole('button', { name: 'Editar meus dados' }).click();
      assert.equal(await name.inputValue(), 'Nome Atualizado');
    }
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
      ['success', 320, 'light'], ['conflict', 390, 'dark'], ['lost-response', 320, 'light'],
      ['readback', 390, 'dark'], ['offline', 390, 'light'], ['validation', 390, 'light'], ['unauthorized', 390, 'light'],
    ]) results.push(await check(browser, mode, width, theme));
    fs.writeFileSync(path.join(output, 'ui-results.json'), JSON.stringify(results, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
