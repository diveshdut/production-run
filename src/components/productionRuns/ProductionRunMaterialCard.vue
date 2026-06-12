<template>
  <ion-item class="production-run-material-row" lines="full">
    <ion-label class="ion-text-wrap">
      <h3>{{ component.componentProductName }}</h3>
      <p>{{ component.componentProductId }} · UOM: {{ component.quantityUomDescription || component.quantityUomId || 'each' }}</p>
      <p>
        Need {{ component.requiredQuantity }}
        · Issued {{ component.issuedQuantity }}
        · Remaining {{ component.remainingQuantity }}
      </p>
    </ion-label>

    <ProductionRunStatusBadge
      slot="end"
      :status-id="component.statusId"
      :status-description="component.statusDescription"
    />
  </ion-item>
</template>

<script setup lang="ts">
import { IonItem, IonLabel } from '@ionic/vue';
import type { ProductionRunComponent } from '../../types/productionRun';
import ProductionRunStatusBadge from './ProductionRunStatusBadge.vue';

defineProps<{
  component: ProductionRunComponent;
}>();
</script>
