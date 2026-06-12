<template>
  <ion-card class="production-run-state-view">
    <ion-card-content class="production-run-state-view__content">
      <ion-spinner v-if="state === 'loading'" name="crescent" />
      <ion-icon v-else :icon="icon" />
      <h2>{{ title }}</h2>
      <p>{{ message }}</p>
      <ion-button v-if="actionLabel" fill="outline" @click="$emit('action')">
        {{ actionLabel }}
      </ion-button>
    </ion-card-content>
  </ion-card>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IonButton, IonCard, IonCardContent, IonIcon, IonSpinner } from '@ionic/vue';
import { alertCircleOutline, fileTrayOutline } from 'ionicons/icons';

const props = defineProps<{
  state: 'loading' | 'empty' | 'error';
  title: string;
  message: string;
  actionLabel?: string;
}>();

defineEmits<{
  action: [];
}>();

const icon = computed(() => (props.state === 'error' ? alertCircleOutline : fileTrayOutline));
</script>
