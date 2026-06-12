<template>
  <ion-page class="production-run-page">
    <ion-header class="ion-no-border">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button aria-label="Back to production runs" @click="router.push('/production-runs')">
            <ion-icon slot="icon-only" :icon="arrowBackOutline" />
          </ion-button>
        </ion-buttons>
        <ion-title>Production run {{ productionRunId }}</ion-title>
        <ion-buttons slot="end">
          <ion-button aria-label="Refresh production run" @click="loadRun">
            <ion-icon slot="icon-only" :icon="refreshOutline" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <main class="production-run-content production-run-content--dense">
        <StateView
          v-if="loading"
          state="loading"
          title="Loading production run"
          message="Fetching the latest production run details."
        />
        <StateView
          v-else-if="error"
          state="error"
          title="Production run could not be loaded"
          :message="error"
          action-label="Retry"
          @action="loadRun"
        />

        <template v-else-if="run">
          <ProductionRunHeader :run="run" />

          <ion-segment v-model="activeSection" class="production-run-detail__segments">
            <ion-segment-button value="tasks">
              <div class="production-run-detail__segment-label">
                <span>Tasks</span>
                <ion-badge color="medium">{{ run.tasks.length }}</ion-badge>
              </div>
            </ion-segment-button>
            <ion-segment-button value="materials">
              <div class="production-run-detail__segment-label">
                <span>Materials</span>
                <ion-badge color="medium">{{ run.components.length }}</ion-badge>
              </div>
            </ion-segment-button>
            <ion-segment-button value="notes">
              <div class="production-run-detail__segment-label">
                <span>Notes</span>
                <ion-badge color="medium">{{ run.notes.length }}</ion-badge>
              </div>
            </ion-segment-button>
          </ion-segment>

          <section v-if="activeSection === 'tasks'" class="production-run-detail__section">
            <header class="production-run-detail__section-header">
              <h2>Tasks</h2>
              <ion-badge color="primary">{{ run.tasks.length }}</ion-badge>
            </header>

            <p v-if="run.tasks.length === 0" class="production-run-empty-copy">No routing tasks are available for this production run.</p>
            <div v-else class="production-run-detail__task-list">
              <ProductionRunTaskCard
                v-for="task in run.tasks"
                :key="task.workEffortId"
                :task="task"
                :show-start-action="canStartTasks"
                @start="handleTaskStart(task)"
              />
            </div>
          </section>

          <section v-else-if="activeSection === 'materials'" class="production-run-detail__section">
            <ProductionRunSectionCard
              title="Materials"
              :count="run.components.length"
            >
              <template v-if="materialGroups.length">
                <div class="production-run-detail__material-groups">
                  <section
                    v-for="group in materialGroups"
                    :key="group.key"
                    class="production-run-detail__material-group"
                  >
                    <header class="production-run-detail__material-group-header">
                      <h3>{{ group.title }}</h3>
                      <ion-badge color="medium">{{ group.components.length }}</ion-badge>
                    </header>

                    <ion-list class="production-run-detail__materials-list" lines="full">
                      <ProductionRunMaterialCard
                        v-for="component in group.components"
                        :key="`${component.workEffortId}-${component.componentProductId}-${component.taskSequence}`"
                        :component="component"
                      />
                    </ion-list>
                  </section>
                </div>
              </template>
              <p v-else class="production-run-empty-copy">No component materials are listed for this production run.</p>
            </ProductionRunSectionCard>
          </section>

          <section v-else class="production-run-detail__section">
            <ProductionRunSectionCard
              title="Notes"
              :count="run.notes.length"
            >
              <template v-if="run.notes.length">
                <ion-list class="production-run-notes-list" lines="full">
                  <ion-item
                    v-for="note in run.notes"
                    :key="note.noteId"
                    class="production-run-notes-list__item"
                    lines="full"
                  >
                    <ion-label class="ion-text-wrap">
                      <h3>{{ note.note }}</h3>
                      <p>{{ formatDateTime(note.noteDateTime) }} · Added by {{ note.authorName || 'Unknown' }}</p>
                    </ion-label>
                  </ion-item>
                </ion-list>
              </template>
              <p v-else class="production-run-empty-copy">No notes have been recorded.</p>
            </ProductionRunSectionCard>
          </section>
        </template>
      </main>
    </ion-content>

    <ion-alert
      :is-open="Boolean(pendingTaskStart)"
      header="Start task"
      :message="`Task start for ${pendingTaskStart?.workEffortName ?? 'this task'} is not connected yet.`"
      :buttons="['OK']"
      @didDismiss="pendingTaskStart = null"
    />
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonBadge,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonAlert,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { arrowBackOutline, refreshOutline } from 'ionicons/icons';
import ProductionRunHeader from '../components/productionRuns/ProductionRunHeader.vue';
import ProductionRunMaterialCard from '../components/productionRuns/ProductionRunMaterialCard.vue';
import ProductionRunSectionCard from '../components/productionRuns/ProductionRunSectionCard.vue';
import ProductionRunTaskCard from '../components/productionRuns/ProductionRunTaskCard.vue';
import StateView from '../components/productionRuns/StateView.vue';
import { getProductionRunDetails } from '../services/productionRunService';
import type { ProductionRunComponent, ProductionRunDetail, ProductionRunTask } from '../types/productionRun';

const props = defineProps<{
  productionRunId: string;
}>();

type DetailSection = 'tasks' | 'materials' | 'notes';

const router = useRouter();
const activeSection = ref<DetailSection>('tasks');
const loading = ref(true);
const error = ref('');
const run = ref<ProductionRunDetail | null>(null);
const pendingTaskStart = ref<ProductionRunTask | null>(null);

const canStartTasks = computed(() => {
  if (!run.value) {
    return false;
  }

  return run.value.statusId.toUpperCase().includes('DOC_PRINTED');
});
const materialGroups = computed(() => {
  if (!run.value) {
    return [];
  }

  const groups = new Map<string, { key: string; title: string; components: ProductionRunComponent[] }>();

  for (const component of run.value.components) {
    const key = `${component.workEffortId}-${component.taskSequence}`;
    const titleParts = [component.taskSequence ? `Task ${component.taskSequence}` : '', component.taskName].filter(Boolean);
    const title = titleParts.join(' ').trim() || 'Task materials';

    const group = groups.get(key);
    if (group) {
      group.components.push(component);
      continue;
    }

    groups.set(key, {
      key,
      title,
      components: [component],
    });
  }

  return Array.from(groups.values());
});

async function loadRun(): Promise<void> {
  loading.value = true;
  error.value = '';

  try {
    run.value = await getProductionRunDetails(props.productionRunId);
  } catch (caughtError) {
    run.value = null;
    error.value = caughtError instanceof Error
      ? caughtError.message
      : 'The production run could not be loaded.';
  } finally {
    loading.value = false;
  }
}

function formatDateTime(value: string | null): string {
  if (!value) {
    return '--';
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function handleTaskStart(task: ProductionRunTask): void {
  pendingTaskStart.value = task;
}

watch(
  () => props.productionRunId,
  () => {
    void loadRun();
  },
  { immediate: true },
);
</script>

<style scoped>
.production-run-detail__segments {
  padding: 0 var(--padding-inline) 18px;
}

.production-run-detail__section {
  margin: 0 var(--padding-inline) 18px;
  scroll-margin-top: 104px;
}

.production-run-detail__section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 0 0 16px;
}

.production-run-detail__section-header h2 {
  margin: 0;
}

.production-run-detail__segment-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.production-run-detail__task-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.production-run-detail__material-groups {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.production-run-detail__material-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.production-run-detail__material-group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.production-run-detail__material-group-header h3 {
  margin: 0;
}

.production-run-detail__materials-list {
  padding: 0;
  background: transparent;
}
</style>
