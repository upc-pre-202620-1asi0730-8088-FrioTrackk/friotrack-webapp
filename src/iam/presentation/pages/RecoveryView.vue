<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { readCapabilities, requestPasswordRecovery, resetPassword } from '../../../shared/application/workspace.js';
import { t } from '../../../shared/presentation/i18n.js';
import { errorText } from '../../../shared/presentation/feedback.js';

const route = useRoute();
const router = useRouter();
const resetting = computed(() => route.path === '/reset-password');
const token = computed(() => typeof route.query.token === 'string' ? route.query.token : '');
const validTokenFormat = computed(() => /^[a-f0-9]{64}$/i.test(token.value));
const draft = reactive({ email: '', password: '', confirm: '' });
const available = ref(null), busy = ref(false), done = ref(false), expired = ref(false);
const error = ref(''), feedback = ref(null), confirmation = ref(null);
const capabilityFailed = ref(false);
const showResetForm = computed(() => validTokenFormat.value && !expired.value);

async function checkRecovery() {
  available.value = null;
  capabilityFailed.value = false;
  error.value = '';
  try {
    const capabilities = await readCapabilities();
    available.value = capabilities.passwordRecovery;
  } catch (failure) {
    capabilityFailed.value = true;
    error.value = errorText(failure);
    available.value = false;
  }
}

onMounted(() => {
  if (!resetting.value) checkRecovery();
});

watch(token, (newToken) => {
  if (newToken) {
    expired.value = false;
    done.value = false;
    error.value = '';
    draft.password = '';
    draft.confirm = '';
  }
});

async function submit() {
  if (busy.value || (resetting.value ? !showResetForm.value : available.value !== true)) return;
  if (resetting.value && draft.password !== draft.confirm) {
    error.value = t('passwordMismatch');
    await nextTick();
    confirmation.value?.$el?.focus();
    return;
  }

  const submittingRoute = route.fullPath;
  const changingPassword = resetting.value;
  error.value = '';
  busy.value = true;
  try {
    if (changingPassword) {
      await resetPassword({ token: token.value, password: draft.password });
    } else {
      await requestPasswordRecovery(draft.email);
    }
    if (route.fullPath !== submittingRoute) return;
    done.value = true;
    draft.password = '';
    draft.confirm = '';
    if (changingPassword) await router.replace({ path: '/reset-password' });
  } catch (failure) {
    if (route.fullPath !== submittingRoute) return;
    if (changingPassword && (failure?.code || failure?.message) === 'invalidResetToken') {
      expired.value = true;
      draft.password = '';
      draft.confirm = '';
    } else {
      error.value = errorText(failure);
    }
  } finally {
    busy.value = false;
  }
  await nextTick();
  feedback.value?.focus();
}
</script>

<template>
  <div class="access-layout">
    <section class="access-story">
      <div class="eyebrow light">FRÍOTRACK</div>
      <h1>{{ t('recoverAccess') }}</h1>
      <p>{{ t('recoveryHelp') }}</p>
    </section>
    <section class="access-form">
      <h2>{{ t(resetting ? 'resetPassword' : 'forgotPassword') }}</h2>
      <div v-if="done" ref="feedback" tabindex="-1">
        <PMessage severity="success" role="status">{{ t(resetting ? 'passwordResetDone' : 'recoveryRequested') }}</PMessage>
      </div>
      <div v-else-if="resetting && !showResetForm" ref="feedback" tabindex="-1">
        <PMessage severity="warn">{{ t('invalidResetToken') }}</PMessage>
        <div class="access-links"><RouterLink to="/forgot-password">{{ t('sendRecovery') }}</RouterLink></div>
      </div>
      <form v-else @submit.prevent="submit" :aria-busy="busy || (!resetting && available === null)">
        <PMessage v-if="!resetting && available === false && !error" severity="warn">{{ t('recoveryUnavailable') }}</PMessage>
        <template v-if="resetting">
          <div class="field">
            <label for="new-password">{{ t('password') }}</label>
            <PInputText id="new-password" v-model="draft.password" type="password" required minlength="12" maxlength="128" autocomplete="new-password" :disabled="busy" aria-describedby="reset-password-help"/>
            <small id="reset-password-help">{{ t('passwordHelp') }}</small>
          </div>
          <div class="field">
            <label for="reset-confirm">{{ t('confirmPassword') }}</label>
            <PInputText id="reset-confirm" ref="confirmation" v-model="draft.confirm" type="password" required minlength="12" maxlength="128" autocomplete="new-password" :disabled="busy" :aria-describedby="error ? 'recovery-error' : undefined"/>
          </div>
        </template>
        <div v-else class="field">
          <label for="recovery-email">{{ t('email') }}</label>
          <PInputText id="recovery-email" v-model="draft.email" type="email" required maxlength="140" autocomplete="email" :disabled="busy"/>
        </div>
        <div v-if="error" id="recovery-error" ref="feedback" tabindex="-1">
          <PMessage severity="error">{{ error }}</PMessage>
        </div>
        <PButton v-if="!resetting && capabilityFailed" type="button" :label="t('refresh')" outlined @click="checkRecovery"/>
        <PButton type="submit" :label="t(resetting ? 'resetPassword' : 'sendRecovery')" :loading="busy || (!resetting && available === null)" :disabled="busy || (!resetting && available !== true)" class="full-width"/>
      </form>
      <div class="access-links"><RouterLink to="/login">{{ t('backToLogin') }}</RouterLink></div>
    </section>
  </div>
</template>
