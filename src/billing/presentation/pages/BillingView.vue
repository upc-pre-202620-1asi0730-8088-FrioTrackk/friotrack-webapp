<script setup>
import {ref,computed,onMounted} from 'vue';
import {useRoute} from 'vue-router';
import {readBillingPlans,readBillingOrders,createBillingOrder,confirmBillingOrder,downloadBillingReceipt} from '../../../shared/application/workspace.js';
import {checkoutContext} from '../../application/checkout-context.js';
import {language} from '../../../shared/presentation/i18n.js';
import {downloadFile} from '../../../alerts-reporting/application/download-file.js';
import {errorText} from '../../../shared/presentation/feedback.js';
const route=useRoute(),initial=checkoutContext(route.query);
const L=(es,en)=>language.value==='es'?es:en;
const plans=ref([]),orders=ref([]),selected=ref(initial.plan||'basic'),period=ref(initial.period),method=ref('card'),current=ref(null),busy=ref(false),error=ref('');
const active=computed(()=>orders.value.find(o=>o.status==='approved'&&Date.parse(o.validUntil)>Date.now()));
const selectedPlan=computed(()=>plans.value.find(p=>p.id===selected.value));
const amount=computed(()=>Number(selectedPlan.value?.monthlyPrice||0)*(period.value==='year'?10:1));
const money=value=>new Intl.NumberFormat(language.value==='es'?'es-PE':'en-US',{style:'currency',currency:'PEN'}).format(Number(value));
const planName=id=>id==='pro'?L('Profesional','Professional'):L('Básico','Basic');
const periodName=value=>value==='year'?L('Anual','Yearly'):L('Mensual','Monthly');
const names=code=>({card:L('Tarjeta','Card'),yape:'Yape',transfer:L('Transferencia bancaria','Bank transfer'),approved:L('Activa','Active'),rejected:L('No confirmada','Not confirmed'),pending:L('Por confirmar','Awaiting confirmation')})[code]||code;
async function run(action){if(busy.value)return;busy.value=true;error.value='';try{await action();}catch(e){error.value=errorText(e);}finally{busy.value=false;}}
async function load(){const result=await Promise.all([readBillingPlans(),readBillingOrders()]);plans.value=result[0].plans;orders.value=result[1];}
async function create(){await run(async()=>{const pending=orders.value.find(o=>o.status==='pending'&&o.planId===selected.value&&(o.period||'month')===period.value&&o.method===method.value);current.value=pending||await createBillingOrder({planId:selected.value,method:method.value,period:period.value});await load();});}
async function confirm(){await run(async()=>{current.value=await confirmBillingOrder(current.value.id);await load();});}
async function receipt(order){await run(async()=>downloadFile(await downloadBillingReceipt(order.id),'friotrack-suscripcion.pdf'));}
onMounted(()=>run(load));
</script>
<template>
  <section class="billing-page" :aria-busy="busy">
    <div class="billing-heading"><div><p class="eyebrow">FRÍOTRACK</p><h1>{{L('Planes y suscripción','Plans and subscription')}}</h1><p>{{L('Elige el plan que necesita tu empresa y completa la contratación.','Choose the plan your company needs and complete your subscription.')}}</p></div><i class="pi pi-shield" aria-hidden="true"></i></div>
    <p v-if="active" class="active-plan"><i class="pi pi-check-circle" aria-hidden="true"></i> {{L('Tu plan actual:','Your current plan:')}} <strong>{{planName(active.planId)}}</strong> · {{L('Vigente hasta','Valid until')}} {{new Date(active.validUntil).toLocaleDateString()}}</p>
    <PMessage v-if="error" severity="error" role="alert">{{error}}</PMessage>
    <template v-if="!current">
      <fieldset :disabled="busy" class="period-choice"><legend>{{L('Periodo de contratación','Subscription period')}}</legend><label><input type="radio" v-model="period" value="month" name="period">{{L('Mensual','Monthly')}}</label><label><input type="radio" v-model="period" value="year" name="period">{{L('Anual, 2 meses gratis','Yearly, 2 months free')}}</label></fieldset>
      <fieldset :disabled="busy" class="plans"><legend>{{L('1. Elige tu plan','1. Choose your plan')}}</legend>
        <label v-for="plan in plans" :key="plan.id" class="plan" :class="{'plan-selected':selected===plan.id}"><input type="radio" v-model="selected" :value="plan.id" name="plan"><strong>{{planName(plan.id)}}</strong><span class="plan-price">{{money(Number(plan.monthlyPrice)*(period==='year'?10:1))}}</span><span>{{periodName(period)}}</span><span>{{plan.id==='basic'?L('Seguimiento de envíos, alertas e historial','Shipment tracking, alerts and history'):L('Gestión operativa, analítica e informes','Operations management, analytics and reports')}}</span></label>
      </fieldset>
      <fieldset :disabled="busy" class="method-choice"><legend>{{L('2. Selecciona la forma de pago','2. Select your payment method')}}</legend><label v-for="m in ['card','yape','transfer']" :key="m"><input type="radio" v-model="method" :value="m" name="method"><i :class="m==='card'?'pi pi-credit-card':m==='yape'?'pi pi-mobile':'pi pi-building'" aria-hidden="true"></i>{{names(m)}}</label></fieldset>
      <div class="order-summary"><div><span>{{L('Total del plan','Plan total')}}</span><strong>{{money(amount)}}</strong><small>{{periodName(period)}}</small></div><PButton :label="L('Continuar','Continue')" icon="pi pi-arrow-right" iconPos="right" :loading="busy" :disabled="!plans.length" @click="create"/></div>
    </template>
    <section v-else class="checkout" :class="{'checkout-complete':current.status==='approved'}">
      <template v-if="current.status==='approved'"><i class="pi pi-check-circle confirmation-icon" aria-hidden="true"></i><h2>{{L('Tu suscripción está activa','Your subscription is active')}}</h2><p>{{L('Puedes continuar con la gestión de tu empresa.','You can continue managing your company.')}}</p></template>
      <h2 v-else>{{L('Confirma tu contratación','Confirm your subscription')}}</h2>
      <dl><dt>Plan</dt><dd>{{planName(current.planId)}}</dd><dt>{{L('Periodo','Period')}}</dt><dd>{{periodName(current.period)}}</dd><dt>{{L('Importe','Amount')}}</dt><dd>{{money(current.amount)}}</dd><dt>{{L('Forma de pago','Payment method')}}</dt><dd>{{names(current.method)}}</dd><dt>{{L('Referencia','Reference')}}</dt><dd>{{current.id}}</dd><template v-if="current.validUntil"><dt>{{L('Vigente hasta','Valid until')}}</dt><dd>{{new Date(current.validUntil).toLocaleDateString()}}</dd></template></dl>
      <PButton v-if="current.status==='pending'" :label="L('Confirmar y activar plan','Confirm and activate plan')" icon="pi pi-check" :loading="busy" @click="confirm"/>
      <PButton v-if="current.status==='approved'" :label="L('Descargar constancia PDF','Download subscription PDF')" icon="pi pi-download" :disabled="busy" @click="receipt(current)"/>
      <RouterLink v-if="current.status==='approved'" to="/dashboard" class="dashboard-link">{{L('Ir al panel','Go to dashboard')}}</RouterLink>
      <PButton :label="current.status==='pending'?L('Volver a los planes','Back to plans'):L('Ver otros planes','View other plans')" text :disabled="busy" @click="current=null"/>
    </section>
    <h2 class="history-title">{{L('Historial de suscripciones','Subscription history')}}</h2>
    <div v-if="orders.length" class="billing-table"><table><thead><tr><th>{{L('Fecha','Date')}}</th><th>Plan</th><th>{{L('Importe','Amount')}}</th><th>{{L('Forma de pago','Payment method')}}</th><th>{{L('Estado','Status')}}</th><th>{{L('Constancia','Document')}}</th></tr></thead><tbody><tr v-for="order in orders" :key="order.id"><td>{{new Date(order.createdAt).toLocaleDateString()}}</td><td>{{planName(order.planId)}}<small>{{periodName(order.period)}}</small></td><td>{{money(order.amount)}}</td><td>{{names(order.method)}}</td><td>{{names(order.status)}}</td><td><PButton v-if="order.status==='approved'" icon="pi pi-download" :aria-label="L('Descargar constancia','Download subscription document')" text :disabled="busy" @click="receipt(order)"/><PButton v-else-if="order.status==='pending'" :label="L('Continuar','Continue')" text :disabled="busy" @click="current=order"/></td></tr></tbody></table></div>
    <p v-else>{{L('Aún no tienes suscripciones registradas.','You have no subscriptions yet.')}}</p>
    <RouterLink to="/terms">{{L('Términos, condiciones y privacidad','Terms, conditions and privacy')}}</RouterLink>
  </section>
</template>
<style scoped>
.billing-page{max-width:1100px;margin:auto;padding:1.5rem}.billing-heading{display:flex;justify-content:space-between;align-items:center;gap:1rem}.billing-heading>i{font-size:2.5rem;color:#1467cf}.billing-heading h1{margin:.5rem 0}.billing-heading p{color:#526982}.active-plan{padding:1rem;background:#e6f6ec;border-radius:.75rem;color:#15643e}.plans{display:flex;flex-wrap:wrap;gap:1rem}.plan{display:grid;gap:.55rem;flex:1;min-width:220px;padding:1.2rem;border:2px solid #d8e2ef;border-radius:.8rem;cursor:pointer;background:white}.plan-selected{border-color:#1467cf;background:#f2f7ff}.plan>strong{font-size:1.2rem}.plan-price{font-size:1.8rem;font-weight:700;color:#123951}fieldset{padding:1rem;margin:1.3rem 0;border:1px solid #d8e2ef;border-radius:.8rem}legend{font-weight:600;padding:0 .3rem}input[type=radio]{accent-color:#1467cf;width:1.1rem;height:1.1rem}.period-choice label,.method-choice label{display:inline-flex;align-items:center;gap:.5rem;margin:.5rem 1.4rem .5rem 0}.order-summary{display:flex;align-items:center;justify-content:space-between;gap:1rem;background:#eff5ff;border-radius:.8rem;padding:1.3rem}.order-summary>div{display:grid;gap:.3rem}.order-summary strong{font-size:1.8rem}.checkout{margin:1.5rem 0;padding:1.5rem;border:1px solid #c8d4e3;border-radius:.8rem;background:white}.checkout-complete{border-color:#78b68a}.checkout :deep(button),.dashboard-link{margin:.5rem .8rem .5rem 0}.confirmation-icon{font-size:2.5rem;color:#16834c}.checkout dl{display:grid;grid-template-columns:minmax(130px,1fr) 2fr;gap:.8rem;margin:1.5rem 0}.checkout dt{color:#526982}.checkout dd{margin:0;overflow-wrap:anywhere}.history-title{margin-top:2.4rem}.billing-table{overflow-x:auto}table{width:100%;border-collapse:collapse}th,td{padding:.8rem;text-align:left;border-bottom:1px solid #dbe3ee}td small{display:block;color:#526982;margin-top:.3rem}.dashboard-link{display:inline-block;color:#1467cf}@media(max-width:600px){.billing-page{padding:.7rem}.billing-heading>i{display:none}.order-summary{align-items:stretch;flex-direction:column}.checkout dl{grid-template-columns:1fr;gap:.4rem}.checkout dd{margin-bottom:.6rem}.plans{padding:.7rem}.plan{min-width:0;flex-basis:100%}}
</style>
