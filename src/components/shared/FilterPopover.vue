<template>
  <ion-popover :trigger="triggerId" trigger-action="click" dismiss-on-select class="production-run-filter-popover">
    <ion-content>
      <ion-list :inset="false" class="production-run-filter-popover__list">
        <ion-item v-if="label" lines="none" class="production-run-filter-popover__label">
          <ion-label>{{ label }}</ion-label>
        </ion-item>
        <ion-item
          v-for="option in options"
          :key="option.value || option.text"
          button
          :detail="false"
          class="production-run-filter-popover__item"
          @click="$emit('select', option.value)"
        >
          <ion-label>{{ option.text }}</ion-label>
          <span v-if="option.value === selectedValue && selectedText" class="production-run-filter-popover__selected">
            {{ selectedText }}
          </span>
        </ion-item>
      </ion-list>
    </ion-content>
  </ion-popover>
</template>

<script setup lang="ts">
import { IonContent, IonItem, IonLabel, IonList, IonPopover } from '@ionic/vue';

defineProps<{
  triggerId: string;
  label?: string;
  options: Array<{
    text: string;
    value: string;
  }>;
  selectedValue?: string;
  selectedText?: string;
}>();

defineEmits<{
  select: [value: string];
}>();
</script>
