import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyAccountDraft, validateAccountDraft } from '../src/iam/application/account-form.js';

test('new account drafts default to a cargo-client role', () => {
  assert.deepEqual(emptyAccountDraft(), { name: '', email: '', organization: '', password: '', role: 'cargo-client' });
});

test('account form validation reports profile, password and role errors', () => {
  const errors = validateAccountDraft({ name: '', email: 'not-an-email', organization: '', password: 'short', role: 'administrator' });
  assert.deepEqual(errors, { name: 'invalidProfile', email: 'invalidProfile', organization: 'invalidProfile', password: 'invalidPassword', role: 'forbidden' });
});

test('account form validation accepts a coordinator with bounded fields', () => {
  assert.deepEqual(validateAccountDraft({ name: 'Coordinator', email: 'coord@example.test', organization: 'Demo', password: 'long-enough-password', role: 'coordinator' }), {});
});
