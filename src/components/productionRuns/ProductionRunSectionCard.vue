<template>
  <ion-card class="production-run-section-card">
    <ion-card-content class="production-run-section-card__content">
      <header class="production-run-section-card__header">
        <h2>{{ title }}</h2>
        <ion-badge v-if="count !== undefined" color="primary">{{ count }}</ion-badge>
      </header>

      <div class="production-run-section-card__body">
        <slot />
      </div>
    </ion-card-content>

    <ion-button
      v-if="actionLabel"
      class="production-run-section-card__action"
      fill="clear"
      @click="$emit('action')"
    >
      {{ actionLabel }}
    </ion-button>
  </ion-card>
</template>

<script setup lang="ts">
import { IonBadge, IonButton, IonCard, IonCardContent } from '@ionic/vue';

defineProps<{
  title: string;
  count?: number;
  actionLabel?: string;
}>();

defineEmits<{
  action: [];
}>();
</script>
