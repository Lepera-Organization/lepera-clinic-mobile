// Local browser tests; every API call is intercepted with synthetic fixtures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const base = process.env.MOBILE_PREVIEW_URL || 'http://localhost:8082';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname));
const output = path.resolve('work/notifications-qa');
fs.mkdirSync(output, { recursive: true });

async function check(browser, mode, width, colorScheme) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, colorScheme });
  const page = await context.newPage();
  const errors = [], writes = [];
  page.on('pageerror', error => errors.push(error.message));
  const profile = { id: 'patient-1', name: 'Paciente Teste', email: 'qa@example.invalid', role: 'PATIENT', cpf: '52998224725', patient: { insuranceProvider: null, phones: [], responsibleDoctor: null } };
  const own = { id: 'own-target', status: 'CONFIRMED', startDatetime: '2026-11-30T15:00:00Z', durationMinutes: 50, modality: 'IN_PERSON', doctor: { user: { name: 'Dra. Teste' } } };
  const appointments = [own, { ...own, id: 'own-other' }];
  let items = [
    { id: 'n1', type: 'confirmacao', title: 'Consulta confirmada de teste', message: 'Seu atendimento foi confirmado.', appointmentId: 'own-target', isRead: false, createdAt: '2026-11-15T15:00:00Z' },
  ];
  if (mode === 'success') items.push(
    { ...items[0], id: 'legacy', appointmentId: null, isRead: true, title: 'Aviso antigo' },
    { ...items[0], id: 'missing', appointmentId: 'other-patient-or-deleted', isRead: true, title: 'Consulta indisponível' },
    { ...items[0], id: 'free', type: 'vaga_liberada', appointmentId: null, isRead: true, title: 'Vaga disponível' },
    { ...items[0], id: 'generic', type: 'alerta', appointmentId: 'own-target', isRead: true, title: 'Aviso geral' },
  );
  if (mode === 'capped') items[0].isRead = true;
  let listFailure = mode === 'list-failure';
  let account = 1;
  await page.route('**/api/**', async route => {
    const req = route.request(), endpoint = new URL(req.url()).pathname;
    if (endpoint === '/api/auth/login') {
      account = req.postDataJSON().email.startsWith('other') ? 2 : 1;
      return route.fulfill({ json: { accessToken: `token-${account}`, user: { ...profile, id: `patient-${account}` } } });
    }
    if (endpoint === '/api/profile/me') return route.fulfill({ json: { ...profile, id: `patient-${account}` } });
    if (endpoint === '/api/notifications/unread-count') {
      if (mode === 'count-failure') return route.fulfill({ status: 500, json: { message: 'Indisponível' } });
      return route.fulfill({ json: { count: account === 2 ? 0 : mode === 'capped' ? 105 : items.filter(x => !x.isRead).length } });
    }
    if (endpoint === '/api/notifications') {
      if (listFailure) return route.fulfill({ status: 500, json: { message: 'Falha temporária de teste' } });
      return route.fulfill({ json: account === 2 ? [] : items });
    }
    if (endpoint === '/api/notifications/n1/read') {
      assert.equal(req.method(), 'PATCH'); assert.equal(req.headers().authorization, 'Bearer token-1');
      writes.push(endpoint);
      if (mode === 'unauthorized') return route.fulfill({ status: 401, json: { message: 'Sessão expirada' } });
      if (mode === 'removed') { items = []; return route.fulfill({ status: 404, json: { message: 'Notificação não encontrada' } }); }
      items[0].isRead = true;
      if (mode === 'lost-response') return route.abort('failed');
      await new Promise(resolve => setTimeout(resolve, 150));
      return route.fulfill({ json: { ok: true } });
    }
    if (endpoint === '/api/appointments/mine') return route.fulfill({ json: appointments });
    if (endpoint === '/api/schedule-requests/mine') return route.fulfill({ json: [] });
    if (endpoint === '/api/appointments/available-slots') return route.fulfill({ json: { items: [] } });
    errors.push(`Unexpected ${req.method()} ${endpoint}`);
    return route.fulfill({ status: 500, json: { message: 'Unexpected request' } });
  });
  async function login(email) {
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill('fixture-password');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.getByRole('button', { name: 'Ver meus avisos', exact: true }).click();
    await page.getByText('Meus avisos', { exact: true }).waitFor();
  }
  const card = id => page.getByTestId(`notification-${id}`);
  const appointmentCards = () => page.getByTestId('appointments-list').getByTestId(/^appointment-(own-target|own-other)$/);
  const refresh = () => page.getByRole('button', { name: 'Atualizar avisos', exact: true }).click();
  try {
    await page.goto(base); await login(profile.email);
    if (mode === 'list-failure') {
      await page.getByText('Falha temporária de teste', { exact: true }).waitFor();
      listFailure = false; await refresh(); await card('n1').waitFor();
    } else if (mode === 'count-failure') {
      await page.getByText('Contagem de avisos indisponível', { exact: true }).last().waitFor();
      await card('n1').waitFor();
      assert.equal(await page.getByText('Nenhum aviso não lido', { exact: true }).isVisible(), false);
    } else if (mode === 'capped') {
      await page.getByText('105 avisos não lidos', { exact: true }).last().waitFor();
      await page.getByText('99+', { exact: true }).waitFor();
      await page.getByRole('button', { name: 'Não lidos', exact: true }).click();
      await page.getByText('Nenhum não lido nesta lista', { exact: true }).waitFor();
    } else if (mode === 'portal') {
      await card('n1').getByText('Não lido', { exact: true }).waitFor();
      items[0].isRead = true; await refresh();
      await card('n1').getByText('Lido', { exact: true }).waitFor();
      await page.getByText('Nenhum aviso não lido', { exact: true }).last().waitFor();
      assert.equal(writes.length, 0);
    } else {
      const mark = card('n1').getByRole('button', { name: 'Marcar como lido', exact: true });
      await mark.evaluate(button => { button.click(); button.click(); });
      if (mode === 'unauthorized') {
        await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor();
        await login('other@example.invalid');
        await page.getByText('Nenhum aviso recebido', { exact: true }).waitFor();
        assert.equal(await card('n1').count(), 0);
      } else if (mode === 'removed' || mode === 'lost-response') {
        await page.getByText(/Atualize os avisos para conferir/).waitFor();
        assert.equal(await mark.isDisabled(), true);
        await refresh();
        await page.getByText(mode === 'removed' ? 'Nenhum aviso recebido' : 'Lido', { exact: true }).waitFor();
      } else {
        await card('n1').getByText('Lido', { exact: true }).waitFor();
        await page.getByText('Nenhum aviso não lido', { exact: true }).last().waitFor();
        assert.equal(await page.locator('a[href="/notifications"]').getAttribute('aria-label'), 'Avisos. Nenhum aviso não lido');
        await card('n1').getByRole('button', { name: 'Ver consulta', exact: true }).click();
        await page.getByText('Consulta do aviso', { exact: true }).waitFor();
        assert.equal(await appointmentCards().count(), 1);
        await page.getByTestId('appointments-list').getByTestId('appointment-own-target').waitFor();
        await page.getByRole('button', { name: 'Voltar aos avisos', exact: true }).click();
        await card('legacy').getByRole('button', { name: 'Ver minhas consultas' }).click();
        await page.getByText('Solicitações', { exact: true }).waitFor();
        assert.equal(await appointmentCards().count(), 2);
        await page.locator('a[href="/notifications"]').click();
        await card('missing').getByRole('button', { name: 'Ver consulta', exact: true }).click();
        await page.getByText('Consulta não disponível', { exact: true }).waitFor();
        assert.equal(await appointmentCards().count(), 0);
        await page.getByRole('button', { name: 'Ver todas as consultas' }).click();
        await page.getByTestId('appointments-list').getByTestId('appointment-own-other').waitFor();
        assert.equal(await appointmentCards().count(), 2);
        await page.locator('a[href="/notifications"]').click();
        assert.equal(await card('generic').getByRole('button').count(), 0);
        await card('free').getByRole('button', { name: 'Ver horários livres' }).click();
        await page.getByText('Meu calendário', { exact: true }).waitFor();
        await page.locator('a[href="/notifications"]').click();
        await page.getByRole('heading', { name: 'Meus avisos', exact: true }).waitFor();
      }
      assert.equal(writes.length, 1, 'One PATCH for a double tap and no implicit read when opening a link');
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    // Allow the native navigator's JS-driven badge/route animations to settle before a capture.
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(output, `${mode}-${width}-${colorScheme}.png`), animations: 'disabled' });
    assert.deepEqual(errors, []);
    console.log(`PASS ${mode}, ${width}px, ${colorScheme}`);
    return { mode, width, colorScheme, passed: true };
  } catch (error) {
    await page.screenshot({ path: path.join(output, `failed-${mode}.png`), animations: 'disabled' });
    throw error;
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  try {
    for (const [mode, width, theme] of [
      ['success', 320, 'light'], ['portal', 390, 'dark'], ['lost-response', 320, 'dark'],
      ['removed', 390, 'light'], ['unauthorized', 390, 'light'], ['count-failure', 390, 'dark'],
      ['list-failure', 390, 'light'], ['capped', 320, 'light'],
    ]) results.push(await check(browser, mode, width, theme));
    fs.writeFileSync(path.join(output, 'ui-results.json'), JSON.stringify(results, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
