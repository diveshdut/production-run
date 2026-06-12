<template>
  <ion-card class="production-run-task-card">
    <ion-card-content class="production-run-task-card__content">
      <header class="production-run-task-card__header">
        <div class="production-run-task-card__title">
          <p class="production-run-task-card__eyebrow">Task {{ task.sequenceNum }}</p>
          <h2>{{ task.workEffortName }}</h2>
          <p v-if="task.description">{{ task.description }}</p>
        </div>
        <ProductionRunStatusBadge :status-id="task.statusId" :status-description="task.statusDescription" />
      </header>

      <div class="production-run-task-card__body">
        <div class="production-run-task-card__row">
          <span>Task ID</span>
          <span>{{ task.workEffortId }}</span>
        </div>
        <div class="production-run-task-card__row">
          <span>Start</span>
          <span>{{ formatDateTime(task.actualStartDate || task.estimatedStartDate) }}</span>
        </div>
        <div class="production-run-task-card__row">
          <span>Completion</span>
          <span>{{ formatDateTime(task.actualCompletionDate || task.estimatedCompletionDate) }}</span>
        </div>
        <div class="production-run-task-card__row">
          <span>Work center</span>
          <span>{{ task.facilityName || task.facilityId || 'Unassigned' }}</span>
        </div>
        <div v-if="task.fixedAssets.length" class="production-run-task-card__row">
          <span>Fixed asset</span>
          <span>{{ formatFixedAssets(task.fixedAssets) }}</span>
        </div>
        <div class="production-run-task-card__row">
          <span>People</span>
          <span>{{ formatTaskParties(task.parties) }}</span>
        </div>
      </div>

      <ion-button
        v-if="showStartAction"
        class="production-run-task-card__action"
        expand="block"
        @click="$emit('start')"
      >
        Start
      </ion-button>
    </ion-card-content>
  </ion-card>
</template>

<script setup lang="ts">
import { IonButton, IonCard, IonCardContent } from '@ionic/vue';
import type { ProductionRunFixedAsset, ProductionRunTask, ProductionRunTaskParty } from '../../types/productionRun';
import ProductionRunStatusBadge from './ProductionRunStatusBadge.vue';

defineEmits<{
  start: [];
}>();

const props = withDefaults(defineProps<{
  task: ProductionRunTask;
  showStartAction?: boolean;
}>(), {
  showStartAction: false,
});

function formatDateTime(value: string | null): string {
  if (!value) {
    return '--';
  }

  return new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

function formatTaskParties(parties: ProductionRunTaskParty[]): string {
  if (parties.length === 0) {
    return 'Unassigned';
  }

  return parties.map((party) => party.partyName).join(', ');
}

function formatFixedAssets(fixedAssets: ProductionRunFixedAsset[]): string {
  return fixedAssets.map((asset) => asset.fixedAssetName).join(', ');
}
</script>
