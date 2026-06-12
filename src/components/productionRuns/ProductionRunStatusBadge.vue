<template>
  <ion-badge :color="badgeTone">
    {{ statusDescription }}
  </ion-badge>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IonBadge } from '@ionic/vue';

const props = withDefaults(defineProps<{
  statusId?: string;
  statusDescription: string;
  tone?: 'primary' | 'success' | 'warning' | 'medium' | 'danger';
}>(), {
  statusId: '',
  tone: undefined,
});

const badgeTone = computed(() => {
  if (props.tone) {
    return props.tone;
  }

  const statusId = props.statusId.toUpperCase();
  if (statusId.includes('CANCEL')) {
    return 'danger';
  }
  if (statusId.includes('COMPLETED')) {
    return 'success';
  }
  if (statusId.includes('CLOSED')) {
    return 'medium';
  }
  if (statusId.includes('DOC_PRINTED')) {
    return 'success';
  }
  if (statusId.includes('RUNNING')) {
    return 'warning';
  }
  if (statusId.includes('DOC_COMPLETED')) {
    return 'success';
  }
  if (statusId.includes('SCHEDULED')) {
    return 'primary';
  }
  if (statusId.includes('CREATED')) {
    return 'medium';
  }

  return 'primary';
});
</script>
