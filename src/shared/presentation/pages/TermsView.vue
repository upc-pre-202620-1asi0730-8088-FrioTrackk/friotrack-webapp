<script setup>
import {ref} from 'vue';
import {downloadFile} from '../../../alerts-reporting/application/download-file.js';
import {downloadTermsPdf} from '../../application/workspace.js';
const downloading=ref(false),downloadError=ref('');
async function download(){downloading.value=true;downloadError.value='';try{downloadFile(await downloadTermsPdf(),'friotrack-terms-and-conditions.pdf');}catch{downloadError.value=language.value==='es'?'No se pudo descargar el documento. Intenta nuevamente.':'The document could not be downloaded. Please retry.';}finally{downloading.value=false;}}
import {profile} from '../../application/workspace.js';
import { terms } from '../../domain/terms.js';
import { language, t } from '../i18n.js';
</script>
<template>
  <article class="terms-container"><RouterLink :to="profile ? '/dashboard' : '/login'" class="back-link"><i class="pi pi-arrow-left" aria-hidden="true"></i>{{ t('back') }}</RouterLink><h1>{{ t('terms') }}</h1><PButton icon="pi pi-download" :loading="downloading" :label="language === 'es' ? 'Descargar PDF' : 'Download PDF'" @click="download"/><p v-if="downloadError" role="alert">{{downloadError}}</p><div class="legal-copy" v-html="terms[language]"></div></article>
</template>
