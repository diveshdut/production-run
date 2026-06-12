<template>
  <ion-item class="production-run-list-item" button :detail="false" lines="none" @click="$emit('open', run.productionRunId)">
    <div class="production-run-list-item__content">
      <ProductionRunEntityIcon />

      <div class="production-run-list-item__details">
        <div class="production-run-list-item__overline">{{ run.productId }}</div>
        <div class="production-run-list-item__title">{{ run.productionRunId }}</div>
        <div class="production-run-list-item__meta">Product: {{ run.productName }}</div>
        <div class="production-run-list-item__meta">Qty: {{ run.quantity }} | Starts {{ startLabel }}</div>
      </div>

      <div class="production-run-list-item__aside">
        <div class="production-run-list-item__facility">{{ run.facilityName }}</div>
        <ProductionRunStatusBadge :status-id="run.statusId" :status-description="run.statusDescription" />
        <ion-icon class="production-run-list-item__chevron" :icon="chevronForwardOutline" />
      </div>
    </div>
  </ion-item>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IonIcon, IonItem } from '@ionic/vue';
import { chevronForwardOutline } from 'ionicons/icons';
import type { ProductionRunSummary } from '../../types/productionRun';
import ProductionRunEntityIcon from './ProductionRunEntityIcon.vue';
import ProductionRunStatusBadge from './ProductionRunStatusBadge.vue';

const props = defineProps<{
  run: ProductionRunSummary;
}>();

defineEmits<{
  open: [productionRunId: string];
}>();

const startLabel = computed(() => {
  const source = props.run.actualStartDate || props.run.estimatedStartDate;
  if (!source) {
    return '--';
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(new Date(source));
});
</script>
