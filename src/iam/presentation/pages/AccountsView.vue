<script setup>
import {ref,onMounted,nextTick} from 'vue';
import {profile,readAccounts,createAccount,updateAccountAccess,refreshWorkspace} from '../../../shared/application/workspace.js';
import {emptyAccountDraft,validateAccountDraft} from '../../application/account-form.js';
import {t} from '../../../shared/presentation/i18n.js';
import {errorText} from '../../../shared/presentation/feedback.js';
import '../account-view.css';
const accounts = ref([]), loading = ref(true), busy = ref('');
const draft = ref(emptyAccountDraft()), loadingCreate = ref(false);
const loadError = ref(''), saveError = ref(''), saved = ref(false), createError = ref(''), created = ref(false);
const createFeedback = ref(null);

function changed(account) {
  return account.role !== account.originalRole || account.enabled !== account.originalEnabled;
}

async function load() {
  loading.value = true;
  loadError.value = '';
  try {
    accounts.value = (await readAccounts()).map(account => ({
      ...account,
      originalRole: account.role,
      originalEnabled: account.enabled,
    }));
  } catch (failure) {
    loadError.value = errorText(failure);
  } finally {
    loading.value = false;
  }
}

async function save(account) {
  if (busy.value || loadingCreate.value || !changed(account)) return;
  busy.value = account.id;
  saveError.value = '';
  saved.value = false;
  try {
    await updateAccountAccess(account.id, { role: account.role, enabled: account.enabled });
    account.originalRole = account.role;
    account.originalEnabled = account.enabled;
    saved.value = true;
    try {
      await refreshWorkspace();
    } catch {
      saveError.value = t('accountRefreshFailed');
    }
  } catch (failure) {
    saveError.value = errorText(failure);
  } finally {
    busy.value = '';
  }
}
async function create() {
  if (loadingCreate.value || busy.value || loading.value || loadError.value) return;
  createError.value = '';
  created.value = false;
  const errors = validateAccountDraft(draft.value);
  if (Object.keys(errors).length) { createError.value = errorText(new Error(Object.values(errors)[0])); await nextTick(); createFeedback.value?.focus(); return; }
  loadingCreate.value = true;
  try {
    const account = await createAccount({ ...draft.value, name: draft.value.name.trim(), email: draft.value.email.trim(), organization: draft.value.organization.trim() });
    accounts.value = [...accounts.value, { ...account, originalRole: account.role, originalEnabled: account.enabled }].sort((left,right)=>left.name.localeCompare(right.name));
    draft.value = emptyAccountDraft();
    created.value = true;
    try { await refreshWorkspace(); }
    catch { createError.value = t('accountCreateRefreshFailed'); }
  } catch (failure) {
    createError.value = errorText(failure);
  } finally {
    loadingCreate.value = false;
  }
  await nextTick();
  createFeedback.value?.focus();
}
onMounted(load);
</script>
<template>
  <div class="page-heading"><div><h1>{{ t('accounts') }}</h1><p>{{ t('accountsHelp') }}</p></div></div>
  <PMessage v-if="saveError" severity="error" role="alert">{{ saveError }}</PMessage>
  <PMessage v-if="saved" severity="success" role="status">{{ t('accountAccessSaved') }}</PMessage>
  <div v-if="createError || created" ref="createFeedback" tabindex="-1">
    <PMessage v-if="createError" severity="error" role="alert">{{ createError }}</PMessage>
    <PMessage v-if="created" severity="success" role="status">{{ t('accountCreated') }}</PMessage>
  </div>
  <section class="panel" :aria-busy="loading || loadingCreate || !!busy">
    <form class="account-create" @submit.prevent="create" :aria-busy="loadingCreate">
      <h2>{{ t('createAccount') }}</h2>
      <p>{{ t('createAccountHelp') }}</p>
      <fieldset class="form-grid" :disabled="loading || loadingCreate || !!busy || !!loadError">
        <div class="field"><label for="account-name">{{ t('name') }}</label><input id="account-name" v-model="draft.name" required maxlength="90" autocomplete="name"/></div>
        <div class="field"><label for="account-email">{{ t('email') }}</label><input id="account-email" v-model="draft.email" required type="email" maxlength="140" autocomplete="email"/></div>
        <div class="field"><label for="account-organization">{{ t('organization') }}</label><input id="account-organization" v-model="draft.organization" required maxlength="100" autocomplete="organization"/></div>
        <div class="field"><label for="account-password">{{ t('password') }}</label><input id="account-password" v-model="draft.password" required type="password" minlength="12" maxlength="128" autocomplete="new-password"/></div>
        <div class="field"><label for="account-role">{{ t('accountRole') }}</label><select id="account-role" v-model="draft.role"><option value="cargo-client">{{ t('cargo-client') }}</option><option value="coordinator">{{ t('coordinator') }}</option></select></div>
      </fieldset>
      <PButton type="submit" :label="t('createAccount')" :loading="loadingCreate" :disabled="loading || loadingCreate || !!busy || !!loadError"/>
    </form>
    <p v-if="loading" role="status">{{ t('loading') }}</p>
    <template v-else-if="loadError">
      <PMessage severity="error" role="alert">{{ loadError }}</PMessage>
      <PButton :label="t('refresh')" outlined @click="load"/>
    </template>
    <p v-else-if="!accounts.length" class="empty-state">{{ t('noOrganizationAccounts') }}</p>
    <div v-else class="table-scroll">
      <table>
        <thead><tr><th>{{ t('name') }}</th><th>{{ t('email') }}</th><th>{{ t('accountRole') }}</th><th>{{ t('accountEnabled') }}</th><th>{{ t('accountActions') }}</th></tr></thead>
        <tbody>
          <tr v-for="account in accounts" :key="account.id">
            <th scope="row">{{ account.name }}</th>
            <td>{{ account.email }}</td>
            <td>
              <select v-model="account.role" :aria-label="t('accountRole') + ' ' + account.name" :disabled="account.id === profile.id || !!busy || loadingCreate">
                <option value="cargo-client">{{ t('cargo-client') }}</option>
                <option value="coordinator">{{ t('coordinator') }}</option>
              </select>
            </td>
            <td><input type="checkbox" v-model="account.enabled" :aria-label="t('accountEnabled') + ' ' + account.name" :disabled="account.id === profile.id || !!busy || loadingCreate"/></td>
            <td><PButton :label="t('save')" :disabled="account.id === profile.id || !!busy || loadingCreate || !changed(account)" :loading="busy === account.id" @click="save(account)"/></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="analytics-note">{{ t('accountSecurityNote') }}</p>
  </section>
</template>
