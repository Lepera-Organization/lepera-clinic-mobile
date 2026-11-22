import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../src/lib/api.ts';
import { recoveryEmail, recoveryTokenFromLink, validateReset, recoveryFailure, RecoveryResponseSchema } from '../src/lib/password-recovery.ts';
const token = 'x'.repeat(43), link = `https://lepera-clinic.vercel.app/auth/reset-password?token=${token}`;
test('recovery email is normalized and bounded', () => {
  assert.equal(recoveryEmail('  PATIENT@Example.com '), 'patient@example.com');
  for (const value of ['', 'no-at', 'x@example', 'x y@example.com', 'a'.repeat(255) + '@example.com']) assert.equal(recoveryEmail(value), null);
});
test('only the exact clinic HTTPS recovery URL can provide one valid token', () => {
  assert.equal(recoveryTokenFromLink(`  ${link}  `), token);
  for (const value of [token, link.replace('https:', 'http:'), link.replace('lepera-clinic.vercel.app', 'lepera-clinic.vercel.app.evil.invalid'), link.replace('/auth/', '/admin/'), `${link}&token=${token}`, `${link}&next=https://example.invalid`, `${link}#private`, link.replace('https://', 'https://user:password@'), link.replace(token, 'x'.repeat(42)), link.replace(token, 'x'.repeat(44)), 'leperapiapaciente://reset-password?token=' + token, 'javascript:alert(1)', 'x'.repeat(513)]) assert.equal(recoveryTokenFromLink(value), null);
});
test('reset validation identifies first invalid fields and matches the password boundaries', () => {
  assert.deepEqual(validateReset(link, 'Password1', 'Password1'), {});
  assert.deepEqual(validateReset(link, 'a'.repeat(71) + '1', 'a'.repeat(71) + '1'), {});
  assert.ok(validateReset('bad', 'a1', 'different').link);
  assert.ok(validateReset(link, '12345678', '12345678').password);
  assert.ok(validateReset(link, 'password', 'password').password);
  assert.ok(validateReset(link, 'a'.repeat(72) + '1', 'a'.repeat(72) + '1').password);
  assert.ok(validateReset(link, 'Password1\n', 'Password1\n').password);
  assert.ok(validateReset(link, 'Password1', 'Password2').confirmation);
});
test('reset rejection distinguishes invalid links, rate limits and ambiguous completion', () => {
  assert.equal(recoveryFailure(new ApiError(400, 'private'), 'reset').invalid, true);
  assert.equal(recoveryFailure(new ApiError(429, 'private'), 'reset').uncertain, false);
  for (const error of [new Error('offline'), new ApiError(500, 'private'), new ApiError(0, 'timeout')]) assert.equal(recoveryFailure(error, 'reset').uncertain, true);
});
test('recovery errors never echo raw secrets or backend messages', () => {
  for (const phase of ['forgot', 'reset']) for (const status of [0,400,401,429,500,503]) {
    const result = recoveryFailure(new ApiError(status, `${token} Password1 ${link}`), phase);
    assert.equal(result.message.includes(token), false); assert.equal(result.message.includes('Password1'), false);
  }
});
test('malformed acknowledgement cannot confirm a reset or an email request', () => {
  for (const result of [null, {}, { message: '' }, { message: 1 }]) assert.equal(RecoveryResponseSchema.safeParse(result).success, false);
  assert.equal(RecoveryResponseSchema.safeParse({ message: 'ok' }).success, true);
});
