import assert from 'node:assert/strict';
import test from 'node:test';
import { createAuthController } from '../src/lib/auth-controller.ts';
import { ApiError } from '../src/lib/api.ts';

const profile = (id = 'a') => ({ id, name: `Paciente ${id}`, email: `${id}@example.invalid`, role: 'PATIENT', cpf: null, patient: { phones: [], insuranceProvider: null, responsibleDoctor: null } });
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function fixture(initial = null) {
  const f = { token: initial, calls: [], clears: 0, saves: [] };
  f.read = async () => f.token;
  f.clear = async () => { f.clears++; f.token = null; };
  f.save = async token => { f.saves.push(token); f.token = token; };
  f.fetch = async (path, token, init) => {
    if (path === '/auth/login') { const id = JSON.parse(init.body).email[0]; return { accessToken: id, user: profile(id) }; }
    if (path === '/profile/me') return profile(token);
    return { ok: true };
  };
  f.auth = createAuthController({
    readToken: () => f.read(), clearToken: () => f.clear(), saveToken: token => f.save(token),
    fetch: (...args) => { f.calls.push(args); return f.fetch(...args); },
  });
  f.login = id => f.auth.login(`${id}@example.invalid`, 'fixture-password');
  f.credential = () => { const { revision, session } = f.auth.getSnapshot(); return [revision, session?.token]; };
  return f;
}

test('startup verifies the saved token before exposing a patient; storage contains only the token', async () => {
  const f = fixture('a'), wait = deferred();
  f.fetch = () => wait.promise;
  const pending = f.auth.restore();
  assert.equal(f.auth.getSnapshot().session, null);
  wait.resolve(profile('a')); await pending;
  assert.equal(f.auth.getSnapshot().session.user.id, 'a');
  assert.equal(f.auth.getSnapshot().loading, false);
  assert.equal(f.token, 'a'); assert.deepEqual(f.saves, []);
});
test('the local lock may accept a new password login but never mistakes a restored token for one', async () => {
  const f = fixture();
  await f.login('a');
  assert.equal(f.auth.getSnapshot().signedInWithPassword, true);
  await f.auth.restore();
  assert.equal(f.auth.getSnapshot().session.user.id, 'a');
  assert.equal(f.auth.getSnapshot().signedInWithPassword, false);
  await f.auth.logout();
  assert.equal(f.auth.getSnapshot().signedInWithPassword, false);
});
test('expired token is erased and restored staff/missing patient profiles are rejected', async () => {
  for (const result of [new ApiError(401, 'Expired'), { ...profile(), role: 'ADMIN' }, { ...profile(), patient: null }]) {
    const f = fixture('a'); f.fetch = async () => { if (result instanceof Error) throw result; return result; };
    await f.auth.restore();
    assert.equal(f.auth.getSnapshot().session, null); assert.equal(f.token, null); assert.equal(f.clears, 1);
  }
});
test('offline or malformed restoration never exposes data and retains the token for a retry', async () => {
  for (const result of [new Error('Offline'), { bad: true }]) {
    const f = fixture('a'); f.fetch = async () => { if (result instanceof Error) throw result; return result; };
    await f.auth.restore();
    assert.equal(f.auth.getSnapshot().session, null); assert.ok(f.auth.getSnapshot().restoreError);
    assert.equal(f.token, 'a'); assert.equal(f.clears, 0);
    f.fetch = async () => profile('a'); await f.auth.restore();
    assert.equal(f.auth.getSnapshot().session.user.id, 'a'); assert.equal(f.auth.getSnapshot().restoreError, null);
  }
});
test('storage read failure does not call the API or admit a session', async () => {
  const f = fixture('a'); f.read = async () => { throw new Error('Storage unavailable'); };
  await f.auth.restore(); assert.equal(f.calls.length, 0); assert.equal(f.auth.getSnapshot().session, null);
  assert.ok(f.auth.getSnapshot().restoreError);
});
test('login rejects staff, missing patient and identity mismatch without persisting a credential', async () => {
  for (const mode of ['staff', 'missing', 'mismatch']) {
    const f = fixture(), original = f.fetch;
    f.fetch = async (...args) => {
      const result = await original(...args);
      if (args[0] === '/auth/login' && mode === 'staff') result.user.role = 'DOCTOR';
      if (args[0] === '/profile/me') { if (mode === 'missing') result.patient = null; if (mode === 'mismatch') result.id = 'other'; }
      return result;
    };
    await assert.rejects(f.login('a')); assert.equal(f.auth.getSnapshot().session, null); assert.deepEqual(f.saves, []);
  }
});
for (const outcome of ['401', 'success']) test(`late ${outcome} from an old account cannot revoke or expose data to a new account`, async () => {
  const f = fixture(); await f.login('a'); const credential = f.credential(), wait = deferred();
  const original = f.fetch; f.fetch = (...args) => args[0] === '/held' ? wait.promise : original(...args);
  const oldRequest = f.auth.request(...credential, '/held');
  const rejected = assert.rejects(oldRequest, /sessão mudou/);
  await f.auth.logout(); await f.login('b');
  const clears = f.clears;
  if (outcome === '401') wait.reject(new ApiError(401, 'Old session')); else wait.resolve({ private: 'old data' });
  await rejected;
  assert.equal(f.auth.getSnapshot().session.user.id, 'b'); assert.equal(f.token, 'b'); assert.equal(f.clears, clears);
  const count = f.calls.length;
  await assert.rejects(f.auth.request(...credential, '/not-sent'), /sessão mudou/);
  assert.equal(f.calls.length, count);
});
test('a 401 for the current session removes data before slow storage completes', async () => {
  const f = fixture(); await f.login('a'); const credential = f.credential(), wait = deferred();
  f.fetch = async () => { throw new ApiError(401, 'Expired'); };
  f.clear = async () => { await wait.promise; f.token = null; };
  const pending = f.auth.request(...credential, '/private'); const rejected = assert.rejects(pending, /Expired/);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(f.auth.getSnapshot().session, null);
  wait.resolve(); await rejected; assert.equal(f.token, null);
});
test('failed logout blocks restoration until deletion succeeds; it never revives the stored account', async () => {
  const f = fixture(); await f.login('a'); const original = f.clear;
  f.clear = async () => { throw new Error('Native delete failed'); };
  await f.auth.logout();
  assert.equal(f.auth.getSnapshot().session, null); assert.ok(f.auth.getSnapshot().restoreError);
  const calls = f.calls.length; await f.auth.restore();
  assert.equal(f.calls.length, calls); assert.equal(f.auth.getSnapshot().session, null); assert.equal(f.token, 'a');
  f.clear = original; await f.auth.restore();
  assert.equal(f.token, null); assert.equal(f.auth.getSnapshot().session, null); assert.equal(f.auth.getSnapshot().restoreError, null);
});
test('a pending delete cannot erase the next login token', async () => {
  const f = fixture(); await f.login('a'); const wait = deferred(), started = deferred();
  f.clear = async () => { started.resolve(); await wait.promise; f.token = null; };
  const logout = f.auth.logout(); await started.promise;
  const login = f.login('b'); wait.resolve(); await Promise.all([logout, login]);
  assert.equal(f.token, 'b'); assert.equal(f.auth.getSnapshot().session.user.id, 'b');
});
test('logout during a native token write wins and clears the credential after the write', async () => {
  const f = fixture(), wait = deferred(), started = deferred();
  f.save = async token => { started.resolve(); await wait.promise; f.token = token; };
  const login = f.login('a'), rejected = assert.rejects(login, /sessão mudou/); await started.promise;
  const logout = f.auth.logout(); wait.resolve(); await Promise.all([rejected, logout]);
  assert.equal(f.token, null); assert.equal(f.auth.getSnapshot().session, null);
});
test('partial native save failure is cleaned up and never becomes authenticated', async () => {
  const f = fixture(); f.save = async token => { f.token = token; throw new Error('Write failed'); };
  await assert.rejects(f.login('a'), /salvar o acesso/);
  assert.equal(f.token, null); assert.equal(f.auth.getSnapshot().session, null);
});
test('failed write and failed cleanup stay locked, with a recoverable cleanup message', async () => {
  const f = fixture(); f.save = async token => { f.token = token; throw new Error('Write failed'); };
  f.clear = async () => { if (f.token) throw new Error('Delete failed'); };
  await assert.rejects(f.login('a')); assert.ok(f.auth.getSnapshot().restoreError);
  assert.equal(f.auth.getSnapshot().session, null); const calls = f.calls.length;
  await assert.rejects(f.login('b')); assert.equal(f.calls.length, calls);
});
test('a late restore cannot replace a newer login, even with the same user/token', async () => {
  const f = fixture('a'), wait = deferred(), started = deferred(), original = f.fetch;
  let first = true;
  f.fetch = (...args) => { if (first && args[0] === '/profile/me') { first = false; started.resolve(); return wait.promise; } return original(...args); };
  const restore = f.auth.restore(); await started.promise; await f.login('a');
  const revision = f.auth.getSnapshot().revision;
  wait.resolve({ ...profile('a'), name: 'Outdated' }); await restore;
  assert.equal(f.auth.getSnapshot().session.user.name, 'Paciente a'); assert.equal(f.auth.getSnapshot().revision, revision);
});
test('two competing logins keep only the newest one', async () => {
  const f = fixture(), wait = deferred(), started = deferred(), original = f.fetch;
  f.fetch = (...args) => { if (args[0] === '/auth/login' && JSON.parse(args[2].body).email.startsWith('a')) { started.resolve(); return wait.promise; } return original(...args); };
  const first = f.login('a'), rejected = assert.rejects(first, /sessão mudou/); await started.promise; await f.login('b');
  wait.resolve({ accessToken: 'a', user: profile('a') }); await rejected;
  assert.equal(f.token, 'b'); assert.deepEqual(f.saves, ['b']);
});
test('failed second login does not leave an interrupted first login stored on disk', async () => {
  const f = fixture(), wait = deferred(), started = deferred(), original = f.fetch;
  f.save = async token => { started.resolve(); await wait.promise; f.token = token; };
  f.fetch = (...args) => {
    if (args[0] === '/auth/login' && JSON.parse(args[2].body).email.startsWith('b')) throw new ApiError(401, 'Invalid password');
    return original(...args);
  };
  const first = f.login('a'), rejectedFirst = assert.rejects(first, /sessão mudou/); await started.promise;
  const second = f.login('b'), rejectedSecond = assert.rejects(second, /Invalid password/);
  wait.resolve(); await Promise.all([rejectedFirst, rejectedSecond]);
  assert.equal(f.token, null); assert.equal(f.auth.getSnapshot().session, null);
});
test('profile refresh rejects a changed role/identity and clears cached identity', async () => {
  for (const user of [{ ...profile('a'), role: 'ADMIN' }, profile('b')]) {
    const f = fixture(); await f.login('a'); const credential = f.credential(); f.fetch = async () => user;
    await assert.rejects(f.auth.refreshProfile(...credential), /confirmar seu perfil/);
    assert.equal(f.auth.getSnapshot().session, null); assert.equal(f.token, null);
  }
});
test('unmounted controller cannot accept late work', async () => {
  const f = fixture('a'), wait = deferred(), started = deferred(); f.fetch = () => { started.resolve(); return wait.promise; };
  const pending = f.auth.restore(); await started.promise; f.auth.invalidate(); wait.resolve(profile('a')); await pending;
  assert.equal(f.auth.getSnapshot().session, null);
});
