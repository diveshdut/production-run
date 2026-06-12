<template>
  <section class="production-run-header">
    <ProductionRunEntityIcon compact />

    <div class="production-run-header__details">
      <div class="production-run-header__eyebrow">Product Produced</div>
      <h1>{{ run.productName }}</h1>
      <p>{{ run.productId }} | PR {{ run.productionRunId }}</p>
      <p>{{ run.workEffortName }} | {{ run.quantity }} {{ run.quantityUomDescription }} | {{ shortStartDate }}</p>
    </div>

    <ProductionRunStatusBadge
      :status-id="run.statusId"
      :status-description="run.statusDescription"
    />
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import ProductionRunEntityIcon from './ProductionRunEntityIcon.vue';
import ProductionRunStatusBadge from './ProductionRunStatusBadge.vue';
import type { ProductionRunDetail } from '../../types/productionRun';

const props = defineProps<{
  run: ProductionRunDetail;
}>();

const shortStartDate = computed(() => {
  const value = props.run.actualStartDate || props.run.estimatedStartDate;
  if (!value) {
    return '--';
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).format(new Date(value));
});
</script>
