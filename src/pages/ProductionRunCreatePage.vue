<template>
  <ion-page class="production-run-page">
    <ion-header class="ion-no-border">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button aria-label="Back to production runs" @click="router.push('/production-runs')">
            <ion-icon slot="icon-only" :icon="arrowBackOutline" />
          </ion-button>
        </ion-buttons>
        <ion-title>Create production run</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <form id="production-run-create-form" class="production-run-content" @submit.prevent="submit">
        <section class="production-run-create__section">
          <h2>Run details</h2>

          <ion-list class="production-run-form-list" lines="full">
            <ion-item class="production-run-form-item" lines="full">
              <div slot="start" class="production-run-form-item__label">
                <span>Product ID <ion-text color="danger">*</ion-text></span>
              </div>
              <ion-input
                v-model="form.productId"
                aria-label="Product ID"
                autocomplete="off"
                class="production-run-form-item__field"
              />
            </ion-item>

            <ion-item class="production-run-form-item" lines="full">
              <div slot="start" class="production-run-form-item__label">
                <span>Facility ID <ion-text color="danger">*</ion-text></span>
              </div>
              <ion-input
                v-model="form.facilityId"
                aria-label="Facility ID"
                autocomplete="off"
                class="production-run-form-item__field"
              />
            </ion-item>

            <ion-item class="production-run-form-item" lines="full">
              <div slot="start" class="production-run-form-item__label">
                <span>Routing ID</span>
              </div>
              <ion-input
                v-model="form.routingId"
                aria-label="Routing ID"
                autocomplete="off"
                class="production-run-form-item__field"
              />
            </ion-item>

            <ion-item class="production-run-form-item" lines="full">
              <div slot="start" class="production-run-form-item__label">
                <span>Quantity <ion-text color="danger">*</ion-text></span>
              </div>
              <ion-input
                v-model="form.pRQuantity"
                aria-label="Quantity"
                inputmode="decimal"
                class="production-run-form-item__field"
              />
            </ion-item>

            <ion-item
              button
              :detail="false"
              class="production-run-form-item"
              lines="full"
              aria-required="true"
              @click="openStartDateModal"
            >
              <div slot="start" class="production-run-form-item__label">
                <span>Start date &amp; time <ion-text color="danger">*</ion-text></span>
              </div>
              <div class="production-run-form-item__value">
                <span>{{ formattedStartDateTime }}</span>
              </div>
            </ion-item>

            <ion-item class="production-run-form-item" lines="full">
              <div slot="start" class="production-run-form-item__label">
                <span>Run name</span>
              </div>
              <ion-input
                v-model="form.workEffortName"
                aria-label="Run name"
                class="production-run-form-item__field"
              />
            </ion-item>

            <ion-item class="production-run-form-item" lines="full">
              <div slot="start" class="production-run-form-item__label">
                <span>Description</span>
              </div>
              <ion-textarea
                v-model="form.description"
                aria-label="Description"
                auto-grow
                class="production-run-form-item__textarea"
              />
            </ion-item>
          </ion-list>
        </section>

        <div v-if="validationMessage || error" class="production-run-create__messages">
          <ion-note v-if="validationMessage" color="danger">{{ validationMessage }}</ion-note>
          <ion-note v-if="error" color="danger">{{ error }}</ion-note>
        </div>
      </form>

      <ion-modal :is-open="startDateModalOpen" @didDismiss="startDateModalOpen = false">
        <ion-header class="ion-no-border">
          <ion-toolbar>
            <ion-title>Choose start date &amp; time</ion-title>
            <ion-buttons slot="end">
              <ion-button @click="startDateModalOpen = false">Cancel</ion-button>
              <ion-button @click="saveStartDate">Done</ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>
        <ion-content>
          <ion-datetime
            :value="tempStartDate"
            presentation="date-time"
            @ionChange="tempStartDate = $event.detail.value?.toString() ?? tempStartDate"
          />
        </ion-content>
      </ion-modal>
    </ion-content>

    <ion-footer class="ion-no-border">
      <div class="production-run-action-footer">
        <ion-button
          expand="block"
          form="production-run-create-form"
          type="submit"
          :disabled="creating || Boolean(validationMessage)"
        >
          <ion-spinner v-if="creating" name="crescent" />
          <span v-else>Create run</span>
        </ion-button>
        <ion-button expand="block" color="danger" fill="outline" type="button" @click="router.push('/production-runs')">
          Cancel
        </ion-button>
      </div>
    </ion-footer>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonDatetime,
  IonFooter,
  IonHeader,
  IonInput,
  IonModal,
  IonNote,
  IonPage,
  IonSpinner,
  IonText,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { arrowBackOutline } from 'ionicons/icons';
import { createProductionRun } from '../services/productionRunService';

const router = useRouter();
const creating = ref(false);
const error = ref('');
const startDateModalOpen = ref(false);
const tempStartDate = ref(new Date().toISOString());
const form = reactive({
  productId: '',
  pRQuantity: '1',
  facilityId: '',
  routingId: '',
  startDate: new Date().toISOString(),
  workEffortName: '',
  description: '',
});

const validationMessage = computed(() => {
  if (!form.productId.trim() || !form.pRQuantity.trim() || !form.facilityId.trim() || !form.startDate) {
    return 'Product ID, quantity, facility ID, and start date are required.';
  }

  const quantity = Number(form.pRQuantity);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return 'Quantity must be greater than zero.';
  }

  return '';
});

const formattedStartDateTime = computed(() => {
  if (!form.startDate) {
    return '--';
  }

  return new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(form.startDate));
});

function openStartDateModal(): void {
  tempStartDate.value = form.startDate;
  startDateModalOpen.value = true;
}

function saveStartDate(): void {
  form.startDate = tempStartDate.value;
  startDateModalOpen.value = false;
}

async function submit(): Promise<void> {
  if (validationMessage.value || creating.value) {
    return;
  }

  creating.value = true;
  error.value = '';

  try {
    const createdRun = await createProductionRun({
      productId: form.productId,
      routingId: form.routingId,
      pRQuantity: form.pRQuantity,
      facilityId: form.facilityId,
      startDate: form.startDate,
      workEffortName: form.workEffortName,
      description: form.description,
    });

    router.push(`/production-runs/${createdRun.productionRunId}`);
  } catch (caughtError) {
    error.value = caughtError instanceof Error
      ? caughtError.message
      : 'The production run could not be created.';
  } finally {
    creating.value = false;
  }
}
</script>

<style scoped>
.production-run-create__section {
  padding: 16px var(--padding-inline) 0;
}

.production-run-create__section h2 {
  margin: 0 0 18px;
}

.production-run-form-list {
  padding: 0;
  background: transparent;
}

.production-run-form-item {
  --padding-start: 16px;
  --inner-padding-end: 16px;
  --min-height: 56px;
  --border-color: rgba(0, 0, 0, 0.2);
}

.production-run-form-item__label {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 128px;
}

.production-run-form-item__value,
.production-run-form-item__field,
.production-run-form-item__textarea {
  flex: 1 1 auto;
  min-width: 120px;
  text-align: right;
}

.production-run-form-item__value {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.production-run-create__messages {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 16px var(--padding-inline) 0;
}

.production-run-action-footer {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
}

.production-run-action-footer ion-button {
  margin: 0;
}
</style>
