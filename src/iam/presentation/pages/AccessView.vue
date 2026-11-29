<script setup>
import { computed, nextTick, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { login, register } from '../../../shared/application/workspace.js';
import { language, t } from '../../../shared/presentation/i18n.js';
import { errorText } from '../../../shared/presentation/feedback.js';
const route = useRoute(), router = useRouter();
const registering = computed(() => route.path === '/register');
const segment = computed(() => route.query.role === 'cargo-client' ? 'cargo-client' : 'coordinator');
const draft = reactive({ name: '', email: '', organization: '', password: '', confirmPassword: '' });
const consent = ref(false), error = ref(''), busy = ref(false), passwordVisible = ref(false);
const errorSummary = ref(null);
const invalidField = ref('');
const accessLink = computed(() => ({
  path: registering.value ? '/login' : '/register',
  query: { role: 'cargo-client', next: route.query.next },
}));

async function submit() {
  if (busy.value) return;
  error.value = ''; invalidField.value = ''; busy.value = true;
  try {
    if (registering.value) {
      if (!consent.value) {
        invalidField.value = 'consent';
        throw new Error('requiredConsent');
      }
      if (draft.password !== draft.confirmPassword) {
        invalidField.value = 'confirm-password';
        throw new Error('passwordMismatch');
      }
      await register({ name: draft.name, email: draft.email, organization: draft.organization, password: draft.password, consent: consent.value });
    } else await login({ email: draft.email, password: draft.password });
    draft.password = ''; draft.confirmPassword = '';
    const next = typeof route.query.next === 'string' && route.query.next.startsWith('/') && !route.query.next.startsWith('//') && !['/login', '/register'].some(p => route.query.next.startsWith(p)) ? route.query.next : '/dashboard';
    await router.push(next);
  } catch (failure) {
    error.value = errorText(failure);
  } finally {
    busy.value = false;
  }
  if (error.value) {
    await nextTick();
    if (invalidField.value) document.getElementById(invalidField.value)?.focus();
    else errorSummary.value?.focus();
  }
}
</script>
<template>
  <div class="access-layout">
    <section class="access-story"><div class="eyebrow light"><span></span>FRÍOTRACK</div><h1>{{ t('loginTitle') }}</h1><p>{{ t('loginDescription') }}</p><div class="access-benefits"><div><i class="pi pi-truck" aria-hidden="true"></i><span>{{ t('accessShipments') }}</span></div><div><i class="pi pi-chart-line" aria-hidden="true"></i><span>{{ t('accessConditions') }}</span></div><div><i class="pi pi-shield" aria-hidden="true"></i><span>{{ t('accessHistory') }}</span></div></div></section>
    <section class="access-form"><span class="eyebrow">{{ t(registering ? 'cargo-client' : segment) }}</span><h2>{{ t(registering ? 'register' : 'login') }}</h2><p>{{ t(registering ? 'createHelp' : 'loginNotice') }}</p>
      <form @submit.prevent="submit" :aria-busy="busy">
        <template v-if="registering"><div class="field"><label for="register-name">{{ t('name') }} *</label><PInputText id="register-name" v-model="draft.name" required autocomplete="name" maxlength="90" :disabled="busy"/></div><div class="field"><label for="register-organization">{{ t('organization') }} *</label><PInputText id="register-organization" v-model="draft.organization" required autocomplete="organization" maxlength="100" :disabled="busy"/></div></template>
        <div class="field"><label for="access-email">{{ t('email') }}</label><PInputText id="access-email" v-model="draft.email" required type="email" autocomplete="username" maxlength="140" :disabled="busy"/></div>
        <div class="field"><label for="access-password">{{ t('password') }}</label><div class="password-field"><PInputText id="access-password" v-model="draft.password" :type="passwordVisible ? 'text' : 'password'" required :minlength="registering ? 12 : undefined" maxlength="128" :autocomplete="registering ? 'new-password' : 'current-password'" :disabled="busy" :aria-describedby="registering ? 'password-help' : undefined"/><button type="button" class="password-toggle" :aria-label="t(passwordVisible ? 'hidePassword' : 'showPassword')" :aria-pressed="passwordVisible" @click="passwordVisible = !passwordVisible"><i :class="passwordVisible ? 'pi pi-eye-slash' : 'pi pi-eye'" aria-hidden="true"></i></button></div><small v-if="registering" id="password-help">{{ t('passwordHelp') }}</small></div>
        <template v-if="registering">
          <div class="field">
            <label for="confirm-password">{{ t('confirmPassword') }}</label>
            <PInputText id="confirm-password" v-model="draft.confirmPassword" type="password" required minlength="12" maxlength="128" autocomplete="new-password" :disabled="busy" :invalid="invalidField === 'confirm-password'" :aria-describedby="invalidField === 'confirm-password' ? 'access-error' : undefined"/>
          </div>
          <div class="checkbox-field">
            <PCheckbox v-model="consent" inputId="consent" aria-labelledby="consent-label consent-terms" :binary="true" :disabled="busy" :invalid="invalidField === 'consent'" :pt="{ input: { 'aria-describedby': invalidField === 'consent' ? 'access-error' : undefined } }"/>
            <div>
              <label id="consent-label" for="consent">{{ t('consent') }}</label>{{ ' ' }}
              <RouterLink id="consent-terms" :to="{ path: '/terms', query: { lang: language } }" target="_blank" rel="noopener noreferrer">{{ t('terms') }}</RouterLink>
            </div>
          </div>
        </template>
        <div v-if="error" id="access-error" ref="errorSummary" tabindex="-1">
          <PMessage severity="error" class="form-error">{{ error }}</PMessage>
        </div>
        <PButton type="submit" :label="t(registering ? 'register' : 'login')" icon="pi pi-arrow-right" iconPos="right" class="full-width" :loading="busy" :disabled="busy"/>
      </form>
      <div class="access-links"><RouterLink v-if="!registering" to="/forgot-password">{{ t('forgotPassword') }}</RouterLink><RouterLink :to="accessLink">{{ t(registering ? 'alreadyAccount' : 'newAccount') }}</RouterLink></div><div class="local-disclosure"><i class="pi pi-lock" aria-hidden="true"></i><p>{{ t('accessPermissions') }}</p></div>
    </section>
  </div>
</template>
