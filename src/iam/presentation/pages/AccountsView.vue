<script setup>
import {ref,onMounted} from 'vue';
import {profile,readAccounts,updateAccountAccess,refreshWorkspace} from '../../../shared/application/workspace.js';
import {t} from '../../../shared/presentation/i18n.js';
import {errorText} from '../../../shared/presentation/feedback.js';
const accounts = ref([]), loading = ref(true), busy = ref('');
const loadError = ref(''), saveError = ref(''), saved = ref(false);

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
  if (busy.value || !changed(account)) return;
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
onMounted(load);
</script>
<template>
  <div class="page-heading"><div><h1>{{ t('accounts') }}</h1><p>{{ t('accountsHelp') }}</p></div></div>
  <PMessage v-if="saveError" severity="error" role="alert">{{ saveError }}</PMessage>
  <PMessage v-if="saved" severity="success" role="status">{{ t('accountAccessSaved') }}</PMessage>
  <section class="panel" :aria-busy="loading || !!busy">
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
              <select v-model="account.role" :aria-label="t('accountRole') + ' ' + account.name" :disabled="account.id === profile.id || !!busy">
                <option value="cargo-client">{{ t('cargo-client') }}</option>
                <option value="coordinator">{{ t('coordinator') }}</option>
              </select>
            </td>
            <td><input type="checkbox" v-model="account.enabled" :aria-label="t('accountEnabled') + ' ' + account.name" :disabled="account.id === profile.id || !!busy"/></td>
            <td><PButton :label="t('save')" :disabled="account.id === profile.id || !!busy || !changed(account)" :loading="busy === account.id" @click="save(account)"/></td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="analytics-note">{{ t('accountSecurityNote') }}</p>
  </section>
</template>
