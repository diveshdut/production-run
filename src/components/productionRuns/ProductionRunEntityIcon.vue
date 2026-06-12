<template>
  <div class="production-run-entity-icon" :class="{ 'production-run-entity-icon--compact': compact }" aria-hidden="true">
    <ion-icon :icon="constructOutline" :size="compact ? 'small' : 'large'" />
  </div>
</template>

<script setup lang="ts">
import { IonIcon } from '@ionic/vue';
import { constructOutline } from 'ionicons/icons';

defineProps<{
  compact?: boolean;
}>();
</script>
