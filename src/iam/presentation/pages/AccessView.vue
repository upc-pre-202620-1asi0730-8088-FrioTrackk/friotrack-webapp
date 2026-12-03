<script setup>
import { computed, nextTick, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { login, register, registerCompany } from '../../../shared/application/workspace.js';
import {checkoutContext,accessQuery,billingLocation,safeNext} from '../../../billing/application/checkout-context.js';
import { language, t } from '../../../shared/presentation/i18n.js';
import { errorText } from '../../../shared/presentation/feedback.js';
const route = useRoute(), router = useRouter();
const registering = computed(() => route.path === '/register');
const checkout = computed(() => checkoutContext(route.query));
const company = computed(() => route.query.account === 'company' || route.query.role === 'coordinator' || !!checkout.value.plan);
const L = (es,en) => language.value === 'es' ? es : en;
const accessTitle = computed(() => registering.value && company.value ? L('Registra tu empresa','Register your company') : t(registering.value ? 'register' : 'login'));
const segment = computed(() => route.query.role === 'cargo-client' ? 'cargo-client' : 'coordinator');
const draft = reactive({ name: '', email: '', organization: '', password: '', confirmPassword: '' });
const consent = ref(false), error = ref(''), busy = ref(false), passwordVisible = ref(false);
const errorSummary = ref(null);
const invalidField = ref('');
const accessLink = computed(() => ({
  path: registering.value ? '/login' : '/register',
  query: accessQuery(route.query,company.value),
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
      const details = {name:draft.name,email:draft.email,organization:draft.organization,password:draft.password,consent:consent.value};
      if (company.value) await registerCompany({...details,planId:checkout.value.plan || 'basic'});
      else await register(details);
    } else await login({ email: draft.email, password: draft.password });
    draft.password = ''; draft.confirmPassword = '';
    const next = checkout.value.plan || (registering.value && company.value) ? billingLocation(route.query) : safeNext(route.query.next) || '/dashboard';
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
    <section class="access-form"><span class="eyebrow">{{ t(registering && !company ? 'cargo-client' : segment) }}</span><h2>{{ accessTitle }}</h2><p>{{ registering && company ? L('Crea tu empresa y tu cuenta de coordinador para contratar el plan.','Create your company and coordinator account to choose your subscription.') : t(registering ? 'createHelp' : 'loginNotice') }}</p>
      <p v-if="checkout.plan" class="checkout-selection">{{ L('Plan seleccionado:','Selected plan:') }} <strong>{{checkout.plan === 'pro' ? L('Profesional','Professional') : L('Básico','Basic')}}</strong> · {{checkout.period === 'year' ? L('Anual','Yearly') : L('Mensual','Monthly')}} · S/ {{(checkout.plan === 'pro' ? 199 : 79) * (checkout.period === 'year' ? 10 : 1)}}</p>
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
        <PButton type="submit" :label="registering && company ? L('Crear empresa y continuar','Create company and continue') : t(registering ? 'register' : 'login')" icon="pi pi-arrow-right" iconPos="right" class="full-width" :loading="busy" :disabled="busy"/>
      </form>
      <div class="access-links"><RouterLink v-if="!registering" to="/forgot-password">{{ t('forgotPassword') }}</RouterLink><RouterLink :to="accessLink">{{ t(registering ? 'alreadyAccount' : 'newAccount') }}</RouterLink></div>
      <RouterLink v-if="registering && !company" :to="{path:'/register',query:accessQuery({...route.query,role:'coordinator'},true)}">{{L('Quiero registrar mi empresa','I want to register my company')}}</RouterLink>
      <div class="local-disclosure"><i class="pi pi-lock" aria-hidden="true"></i><p>{{ registering && company ? L('Tu empresa tendrá su propio espacio. Como coordinador podrás administrar sus cuentas y envíos.','Your company gets its own workspace. As coordinator you can manage its accounts and shipments.') : t('accessPermissions') }}</p></div>
    </section>
  </div>
</template>
