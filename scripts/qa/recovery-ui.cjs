// Every API request is intercepted; no email, production request or real credential.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const base = process.env.MOBILE_PREVIEW_URL || 'http://localhost:8082';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname));
const token = 'x'.repeat(43), link = `https://lepera-clinic.vercel.app/auth/reset-password?token=${token}`;
const output = 'work/recovery-qa'; fs.mkdirSync(output, { recursive: true });
async function check(browser, mode, width, colorScheme) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, colorScheme });
  const page = await context.newPage(); const errors = [], writes = [];
  let release, started;
  const held = new Promise(resolve => { release = resolve; });
  const intercepted = new Promise(resolve => { started = resolve; });
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/**', async route => {
    const request = route.request(), endpoint = new URL(request.url()).pathname;
    assert.equal(request.method(), 'POST'); assert.equal(request.headers().authorization, undefined);
    writes.push({ endpoint, body: request.postDataJSON() });
    if (endpoint === '/api/auth/forgot-password') {
      if (mode === 'mail-unavailable') return route.fulfill({ status: 503, json: { message: 'SENSITIVE_FIXTURE' } });
      if (mode === 'mail-rate-limit') return route.fulfill({ status: 429, json: { message: 'SENSITIVE_FIXTURE' } });
      await new Promise(resolve => setTimeout(resolve, 100));
      return route.fulfill({ json: { message: 'SENSITIVE_FIXTURE' } });
    }
    assert.equal(endpoint, '/api/auth/reset-password');
    if (mode === 'leave-pending') { started(); await held; }
    if (mode === 'invalid') return route.fulfill({ status: 400, json: { message: 'SENSITIVE_FIXTURE' } });
    if (mode === 'rate-limit') return route.fulfill({ status: 429, json: { message: 'SENSITIVE_FIXTURE' } });
    if (mode === 'lost-response') return route.abort('failed');
    if (mode === 'malformed') return route.fulfill({ json: { ok: true } });
    await new Promise(resolve => setTimeout(resolve, 100));
    return route.fulfill({ json: { message: 'SENSITIVE_FIXTURE' } });
  });
  const input = name => name === 'E-mail' ? page.getByRole('textbox', { name, exact: true }) : page.getByLabel(name, { exact: true }).filter({ visible: true });
  const save = () => page.getByRole('button', { name: 'Salvar nova senha', exact: true });
  try {
    await page.goto(base);
    await page.getByRole('button', { name: 'Esqueci minha senha' }).click();
    await page.getByRole('heading', { name: 'Recuperar minha senha' }).waitFor();
    if (mode === 'success' || mode.startsWith('mail-')) {
      await page.getByRole('button', { name: 'Enviar link de recuperação' }).click();
      assert.equal(await input('E-mail').evaluate(node => node === document.activeElement), true);
      assert.equal(writes.length, 0);
      await input('E-mail').fill('  PATIENT@Example.com  ');
      await page.getByRole('button', { name: 'Enviar link de recuperação' }).evaluate(button => { button.click(); button.click(); });
      if (mode.startsWith('mail-')) {
        await page.getByText(mode === 'mail-unavailable' ? /Não foi possível solicitar a recuperação/ : /Muitas tentativas/).waitFor();
        assert.equal(writes.length, 1);
      } else {
        await page.getByText(/Se existir uma conta ativa/).waitFor();
        assert.deepEqual(writes[0], { endpoint: '/api/auth/forgot-password', body: { email: 'patient@example.com' } });
        assert.equal(writes.length, 1);
      }
    }
    if (!mode.startsWith('mail-')) {
      await page.getByRole('button', { name: 'Já tenho o link' }).click();
      await page.getByRole('heading', { name: 'Definir nova senha' }).waitFor();
      if (mode === 'success') {
        await input('Link recebido por e-mail').fill('https://example.invalid/reset?token=' + token);
        await save().click();
        assert.equal(await input('Link recebido por e-mail').evaluate(node => node === document.activeElement), true);
        assert.equal(writes.length, 1);
      }
      await input('Link recebido por e-mail').fill(link);
      if (mode === 'success') {
        await save().click(); assert.equal(await input('Nova senha').evaluate(node => node === document.activeElement), true);
        await input('Nova senha').fill('Password1'); await input('Confirmar nova senha').fill('Different1');
        await save().click(); assert.equal(await input('Confirmar nova senha').evaluate(node => node === document.activeElement), true);
      }
      await input('Nova senha').fill('Password1'); await input('Confirmar nova senha').fill('Password1');
      assert.equal(await input('Link recebido por e-mail').getAttribute('type'), 'password');
      assert.equal(await input('Nova senha').getAttribute('type'), 'password');
      await save().evaluate(button => { button.click(); button.click(); });
      if (mode === 'leave-pending') {
        await intercepted; await page.goBack();
        await page.getByRole('heading', { name: 'Recuperar minha senha' }).waitFor();
        release(); await page.waitForTimeout(200); await page.goForward();
        await page.getByRole('heading', { name: 'Definir nova senha' }).waitFor();
        for (const field of ['Link recebido por e-mail','Nova senha','Confirmar nova senha']) assert.equal(await input(field).inputValue(), '');
      } else if (mode === 'rate-limit') {
        await page.getByText(/Muitas tentativas/).waitFor(); assert.equal(await save().isEnabled(), true);
      } else if (['invalid','lost-response','malformed'].includes(mode)) {
        await page.getByText(mode === 'invalid' ? /já foi utilizado ou expirou/ : /Ela pode ter sido concluída/).waitFor();
        assert.equal(await save().count(), 0); assert.equal(await input('Nova senha').count(), 0);
      } else {
        await page.getByText(/Sua senha foi redefinida/).waitFor();
        assert.equal(await input('Link recebido por e-mail').count(), 0);
        await page.getByRole('button', { name: 'Entrar com a nova senha' }).click();
        await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor();
        assert.equal(await input('Senha').inputValue(), '');
      }
      const resets = writes.filter(item => item.endpoint.endsWith('/reset-password'));
      assert.equal(resets.length, 1); assert.deepEqual(resets[0].body, { token, password: 'Password1' });
    }
    assert.equal(page.url().includes(token), false);
    assert.equal(await page.getByText('SENSITIVE_FIXTURE', { exact: true }).count(), 0);
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    await page.screenshot({ path: `${output}/${mode}-${width}-${colorScheme}.png`, animations: 'disabled' });
    console.log(`PASS ${mode}, ${width}px, ${colorScheme}`);
  } finally { release(); await context.close(); }
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  const modes = ['success','mail-unavailable','mail-rate-limit','invalid','rate-limit','lost-response','malformed','leave-pending'];
  try {
    for (let i = 0; i < modes.length; i++) await check(browser, modes[i], i % 2 ? 390 : 320, i % 2 ? 'dark' : 'light');
    fs.writeFileSync(`${output}/ui-results.json`, JSON.stringify({ passed: true, scenarios: modes }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
