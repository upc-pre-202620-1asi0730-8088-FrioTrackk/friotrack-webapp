<script setup>
import {ref,computed,onMounted} from 'vue';
import {useRoute} from 'vue-router';
import {readBillingPlans,readBillingOrders,createBillingOrder,simulateBillingOrder,downloadBillingReceipt} from '../../../shared/application/workspace.js';
import {language} from '../../../shared/presentation/i18n.js';
import {downloadFile} from '../../../alerts-reporting/application/download-file.js';
import {errorText} from '../../../shared/presentation/feedback.js';
const route=useRoute();
const L=(es,en)=>language.value==='es'?es:en;
const plans=ref([]),orders=ref([]),selected=ref('basic'),method=ref('card'),outcome=ref('approved'),current=ref(null),busy=ref(false),error=ref('');
const active=computed(()=>orders.value.find(o=>o.status==='approved'&&Date.parse(o.validUntil)>Date.now()));
const names=code=>({card:L('Tarjeta de prueba','Test card'),yape:L('Yape de prueba','Test Yape'),transfer:L('Transferencia de prueba','Test transfer'),approved:L('Aprobado','Approved'),rejected:L('Rechazado','Rejected'),pending:L('Pendiente','Pending')})[code]||code;
async function run(action){if(busy.value)return;busy.value=true;error.value='';try{await action();}catch(e){error.value=errorText(e);}finally{busy.value=false;}}
async function load(){const result=await Promise.all([readBillingPlans(),readBillingOrders()]);plans.value=result[0].plans;orders.value=result[1];}
async function create(){await run(async()=>{current.value=await createBillingOrder({planId:selected.value,method:method.value});await load();});}
async function pay(){await run(async()=>{current.value=await simulateBillingOrder(current.value.id,outcome.value);await load();});}
async function receipt(order){await run(async()=>downloadFile(await downloadBillingReceipt(order.id),'friotrack-demo-receipt.pdf'));}
onMounted(()=>run(async()=>{await load();if(plans.value.some(p=>p.id===route.query.plan))selected.value=route.query.plan;}));
</script>
<template>
  <section class="billing-page">
    <h1>{{L('Planes y pagos','Plans and payments')}}</h1>
    <p class="notice" role="note">{{L('Simulación académica. No se realizan cobros ni se solicitan datos bancarios reales.','Academic simulation. No charges are made and no real banking details are requested.')}}</p>
    <p v-if="active">{{L('Plan de demostración activo:','Active demonstration plan:')}} <strong>{{active.planId}}</strong> · {{L('Vigente hasta','Valid until')}} {{new Date(active.validUntil).toLocaleDateString()}}</p>
    <p v-if="error" role="alert">{{error}}</p>
    <fieldset :disabled="busy||!!current" class="plans"><legend>{{L('1. Elige un plan mensual','1. Select a monthly plan')}}</legend>
      <label v-for="plan in plans" :key="plan.id" class="plan"><input type="radio" v-model="selected" :value="plan.id" name="plan"><strong>{{plan.name}}</strong><span>S/ {{Number(plan.monthlyPrice).toFixed(2)}} / {{L('mes','month')}}</span><span>{{plan.id==='basic'?L('Seguimiento, alertas e historial','Tracking, alerts and history'):L('Operación, analítica e informes','Operations, analytics and reports')}}</span></label>
    </fieldset>
    <fieldset :disabled="busy||!!current"><legend>{{L('2. Forma de pago de prueba','2. Test payment method')}}</legend><label v-for="m in ['card','yape','transfer']" :key="m"><input type="radio" v-model="method" :value="m" name="method"> {{names(m)}} </label></fieldset>
    <PButton v-if="!current" :label="L('Crear orden de demostración','Create demonstration order')" icon="pi pi-shopping-cart" :loading="busy" :disabled="!plans.length" @click="create"/>
    <section v-if="current" class="checkout"><h2>{{L('3. Confirmar simulación','3. Confirm simulation')}}</h2><p>{{current.planId}} · PEN {{current.amount}} · {{names(current.method)}}</p>
      <label v-if="current.status==='pending'">{{L('Resultado de prueba','Test outcome')}} <select v-model="outcome" :disabled="busy"><option v-for="state in ['approved','rejected','pending']" :key="state" :value="state">{{names(state)}}</option></select></label>
      <PButton v-if="current.status==='pending'" :label="L('Simular pago','Simulate payment')" :loading="busy" @click="pay"/>
      <p role="status">{{L('Estado de la orden:','Order status:')}} <strong>{{names(current.status)}}</strong></p>
      <PButton :label="L('Descargar comprobante PDF','Download PDF receipt')" icon="pi pi-download" :disabled="busy" @click="receipt(current)"/>
      <PButton :label="L('Nueva orden','New order')" text :disabled="busy" @click="current=null"/>
    </section>
    <h2>{{L('Historial de demostración','Demonstration history')}}</h2>
    <div class="billing-table"><table><thead><tr><th>{{L('Fecha','Date')}}</th><th>Plan</th><th>{{L('Importe de prueba','Test amount')}}</th><th>{{L('Medio','Method')}}</th><th>{{L('Estado','Status')}}</th><th>PDF</th></tr></thead><tbody><tr v-for="order in orders" :key="order.id"><td>{{new Date(order.createdAt).toLocaleString()}}</td><td>{{order.planId}}</td><td>PEN {{order.amount}}</td><td>{{names(order.method)}}</td><td>{{names(order.status)}}</td><td><PButton icon="pi pi-download" :aria-label="L('Descargar comprobante','Download receipt')" text :disabled="busy" @click="receipt(order)"/></td></tr></tbody></table></div>
    <p v-if="!orders.length">{{L('No hay órdenes registradas.','No orders recorded.')}}</p>
    <RouterLink to="/terms">{{L('Términos y condiciones y descarga PDF','Terms and conditions and PDF download')}}</RouterLink>
  </section>
</template>
<style scoped>
.billing-page{max-width:1100px;margin:auto;padding:1.5rem}.notice{padding:1rem;background:#eaf4ff;border:1px solid #bbd7ef;border-radius:.7rem}.plans{display:flex;flex-wrap:wrap;gap:1rem}.plan{display:grid;gap:.6rem;flex:1;min-width:220px;padding:1rem;border:1px solid #c8d4e3;border-radius:.7rem}fieldset{padding:1rem;margin:1rem 0;border:1px solid #c8d4e3;border-radius:.7rem}fieldset>label{margin-right:1rem}.checkout{margin:1.5rem 0;padding:1.2rem;border:1px solid #c8d4e3;border-radius:.7rem}.checkout :deep(button){margin:.5rem}.billing-table{overflow-x:auto}table{width:100%;border-collapse:collapse}th,td{padding:.7rem;text-align:left;border-bottom:1px solid #dbe3ee}select{padding:.6rem}
</style>
