// Synthetic fixtures only: all API calls intercepted on a loopback preview.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const base = process.env.MOBILE_PREVIEW_URL || 'http://localhost:8082';
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));
const output = 'work/session-qa';
fs.mkdirSync(output, { recursive: true });
async function check(browser, mode) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  let release, started;
  const held = new Promise(resolve => { release = resolve; });
  const intercepted = new Promise(resolve => { started = resolve; });
  let firstCount = true, invalid = false;
  const profile = id => ({ id, name: id === 'a' ? 'Alice Sintética' : 'Beatriz Sintética', email: `${id}@example.invalid`, role: 'PATIENT', cpf: '52998224725', patient: { phones: [], insuranceProvider: null, responsibleDoctor: null } });
  await page.route('**/api/**', async route => {
    const request = route.request(), endpoint = new URL(request.url()).pathname;
    const id = request.headers().authorization === 'Bearer token-b' ? 'b' : 'a';
    if (endpoint === '/api/auth/login') {
      const account = request.postDataJSON().email[0];
      const user = profile(account);
      if (mode === 'staff') user.role = 'DOCTOR';
      return route.fulfill({ json: { accessToken: `token-${account}`, user } });
    }
    if (endpoint === '/api/profile/me') return route.fulfill({ json: profile(mode === 'mismatch' ? 'b' : id) });
    if (endpoint === '/api/notifications/unread-count') {
      if (firstCount && mode.startsWith('late-')) {
        firstCount = false; started(); await held;
        return mode === 'late-401'
          ? route.fulfill({ status: 401, json: { message: 'Conta anterior expirada' } })
          : route.fulfill({ json: { count: 73 } });
      }
      if (invalid) return route.fulfill({ status: 401, json: { message: 'Sessão expirada' } });
      return route.fulfill({ json: { count: id === 'b' ? 2 : 1 } });
    }
    if (['/api/appointments/mine','/api/schedule-requests/mine','/api/notifications'].includes(endpoint)) return route.fulfill({ json: [] });
    errors.push(`Unexpected ${endpoint}`); return route.fulfill({ status: 500, json: {} });
  });
  async function login(id) {
    await page.locator('input[type="email"]').fill(`${id}@example.invalid`);
    await page.locator('input[type="password"]').fill('fixture-password');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  }
  try {
    await page.goto(base); await login('a');
    if (mode === 'staff' || mode === 'mismatch') {
      await page.getByText(mode === 'staff' ? /exclusivo para pacientes/ : /confirmar seu perfil/).waitFor();
      assert.equal(await page.locator('a[href="/profile"]').count(), 0);
    } else {
      await page.getByRole('heading', { name: 'Olá, Alice!' }).waitFor();
      if (mode.startsWith('late-')) await intercepted;
      if (mode === 'current-401') {
        invalid = true;
        await page.getByRole('button', { name: 'Ver meus avisos' }).click();
        await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor();
      } else if (mode === 'web-reload') {
        await page.reload();
        await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor();
        assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
      } else {
        await page.locator('a[href="/profile"]').click();
        await page.getByRole('button', { name: 'Sair da conta' }).click();
        await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor();
        await login('b');
        await page.getByRole('heading', { name: 'Olá, Beatriz!' }).waitFor();
        release();
        // Give the deliberately delayed request time to reach the auth provider.
        await page.waitForTimeout(350);
        assert.equal(await page.getByRole('heading', { name: 'Olá, Beatriz!' }).isVisible(), true, 'Old response must not revoke or replace the new account');
        await page.getByText('2 avisos não lidos', { exact: true }).waitFor();
        assert.equal(await page.getByText('73 avisos não lidos', { exact: true }).count(), 0);
        assert.equal(await page.getByText('Alice Sintética', { exact: true }).count(), 0);
      }
    }
    assert.deepEqual(errors, []);
    await page.screenshot({ path: `${output}/${mode}.png` });
    console.log('PASS ' + mode);
  } finally { release(); await context.close(); }
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  try { for (const mode of ['late-401','late-success','current-401','staff','mismatch','web-reload']) await check(browser, mode); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
