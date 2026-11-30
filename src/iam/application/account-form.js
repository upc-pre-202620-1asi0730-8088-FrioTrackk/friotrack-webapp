const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const emptyAccountDraft = () => ({ name: '', email: '', organization: '', password: '', role: 'cargo-client' });

export function validateAccountDraft(draft) {
  const errors = {};
  if (!draft.name?.trim() || draft.name.trim().length > 90) errors.name = 'invalidProfile';
  if (!emailPattern.test(draft.email?.trim() || '') || draft.email.trim().length > 140) errors.email = 'invalidProfile';
  if (!draft.organization?.trim() || draft.organization.trim().length > 100) errors.organization = 'invalidProfile';
  if (!Number.isInteger(draft.password?.length) || draft.password.length < 12 || draft.password.length > 128) errors.password = 'invalidPassword';
  if (!['cargo-client', 'coordinator'].includes(draft.role)) errors.role = 'forbidden';
  return errors;
}
