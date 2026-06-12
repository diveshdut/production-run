<template>
  <ion-page class="production-run-page">
    <ion-header class="ion-no-border">
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-button aria-label="Sign out" @click="signOut">
            <ion-icon slot="icon-only" :icon="logOutOutline" />
          </ion-button>
        </ion-buttons>
        <ion-title>Find production runs</ion-title>
        <ion-buttons slot="end">
          <ion-button aria-label="Refresh production runs" @click="reloadFirstPage">
            <ion-icon slot="icon-only" :icon="refreshOutline" />
          </ion-button>
          <ion-button aria-label="Create production run" @click="router.push('/production-runs/create')">
            <ion-icon slot="icon-only" :icon="addOutline" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-refresher slot="fixed" @ionRefresh="refresh">
        <ion-refresher-content />
      </ion-refresher>

      <main class="production-run-content">
        <ion-searchbar
          v-model="filters.search"
          :debounce="250"
          class="production-run-find__search"
          placeholder="Search runs, product ID, product"
          :disabled="loading || loadingMore"
          show-clear-button="focus"
        />

        <div class="production-run-find__chips">
          <ion-chip id="facility-filter-button" class="production-run-find__chip" :outline="false">
            <ion-label>{{ facilityLabel }}</ion-label>
          </ion-chip>
          <ion-chip
            id="status-filter-button"
            class="production-run-find__chip"
            :class="{ 'production-run-find__chip--active': Boolean(filters.statusId) }"
            :outline="false"
          >
            <ion-label>{{ statusLabel }}</ion-label>
          </ion-chip>
          <ion-chip id="sort-filter-button" class="production-run-find__chip" :outline="false">
            <ion-label>{{ sortLabel }}</ion-label>
          </ion-chip>
        </div>

        <StateView
          v-if="loading"
          state="loading"
          title="Loading production runs"
          message="Fetching the latest production run summaries."
        />
        <StateView
          v-else-if="error"
          state="error"
          title="Production runs could not be loaded"
          :message="error"
          action-label="Retry"
          @action="reloadFirstPage"
        />
        <StateView
          v-else-if="runs.length === 0"
          state="empty"
          :title="hasFilters ? 'No production runs match these filters' : 'No production runs found'"
          :message="hasFilters ? 'Adjust or clear the filters to broaden the result set.' : 'Create a production run to begin.'"
          :action-label="hasFilters ? 'Clear filters' : 'Create Production Run'"
          @action="emptyAction"
        />

        <template v-else>
          <ion-list class="production-run-find__list" lines="none">
            <ProductionRunListItem
              v-for="run in runs"
              :key="run.productionRunId"
              :run="run"
              @open="openRun"
            />

            <ion-item v-if="loadMoreError" lines="none" class="production-run-find__load-more-error">
              <ion-label>{{ loadMoreError }}</ion-label>
              <ion-button slot="end" fill="outline" size="small" @click="retryLoadMore">Retry</ion-button>
            </ion-item>
          </ion-list>

          <ion-infinite-scroll :disabled="loadingMore || !hasNext" @ionInfinite="loadMore">
            <ion-infinite-scroll-content loading-text="Loading more production runs..." />
          </ion-infinite-scroll>
        </template>

        <FilterPopover
          trigger-id="facility-filter-button"
          label="Facility"
          :options="facilityOptions"
          :selected-value="filters.facilityId"
          :selected-text="filters.facilityId ? 'Current' : ''"
          @select="applyFacility"
        />
        <FilterPopover
          trigger-id="status-filter-button"
          label="Status"
          :options="statusOptions"
          :selected-value="filters.statusId"
          :selected-text="filters.statusId ? 'Current' : ''"
          @select="applyStatus"
        />
        <FilterPopover
          trigger-id="sort-filter-button"
          label="Sort"
          :options="sortOptions"
          :selected-value="filters.sort"
          :selected-text="filters.sort ? 'Current' : ''"
          @select="applySort"
        />
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonButton,
  IonButtons,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonTitle,
  IonToolbar,
} from '@ionic/vue';
import { addOutline, logOutOutline, refreshOutline } from 'ionicons/icons';
import ProductionRunListItem from '../components/productionRuns/ProductionRunListItem.vue';
import StateView from '../components/productionRuns/StateView.vue';
import FilterPopover from '../components/shared/FilterPopover.vue';
import { clearAuthState } from '../services/authService';
import { findProductionRuns } from '../services/productionRunService';
import { PRODUCTION_RUN_STATUS_OPTIONS } from '../constants/productionRunStatuses';
import type {
  ProductionRunListFilters,
  ProductionRunSearchMode,
  ProductionRunSummary,
} from '../types/productionRun';

const PAGE_SIZE = 20;

const router = useRouter();
const runs = ref<ProductionRunSummary[]>([]);
const pageIndex = ref(0);
const hasNext = ref(false);
const loading = ref(true);
const loadingMore = ref(false);
const error = ref('');
const loadMoreError = ref('');
const searchMode = ref<ProductionRunSearchMode>('none');
const filters = reactive<ProductionRunListFilters>({
  search: '',
  statusId: '',
  facilityId: '',
  sort: 'estimatedStartDate',
});

const sortOptions = [
  { text: 'Start date', value: 'estimatedStartDate' },
  { text: 'Actual start', value: 'actualStartDate' },
  { text: 'Status', value: 'status' },
  { text: 'Product ID', value: 'productId' },
  { text: 'Run ID', value: 'workEffortId' },
];

const hasFilters = computed(() => Boolean(filters.search || filters.statusId || filters.facilityId));
const statusOptions = computed(() => PRODUCTION_RUN_STATUS_OPTIONS.slice());
const facilityOptions = computed(() => buildOptions(runs.value, 'facilityId', 'facilityName', 'Facility', filters.facilityId));
const statusLabel = computed(() => findOptionLabel(statusOptions.value, filters.statusId, 'Status'));
const facilityLabel = computed(() => findOptionLabel(facilityOptions.value, filters.facilityId, 'Facility'));
const sortLabel = computed(() => findOptionLabel(sortOptions, filters.sort, 'Sort'));

let latestRequestId = 0;

async function loadRuns(append = false): Promise<void> {
  const requestId = ++latestRequestId;

  if (append) {
    loadingMore.value = true;
    loadMoreError.value = '';
  } else {
    loading.value = true;
    error.value = '';
    loadMoreError.value = '';
    runs.value = [];
    hasNext.value = false;
    pageIndex.value = 0;
  }

  try {
    const response = await findProductionRuns(filters, {
      pageIndex: append ? pageIndex.value + 1 : 0,
      pageSize: PAGE_SIZE,
      searchMode: append ? searchMode.value : undefined,
    });

    if (requestId !== latestRequestId) {
      return;
    }

    searchMode.value = response.searchModeUsed;
    pageIndex.value = response.pageIndex;
    hasNext.value = response.hasNext;
    runs.value = append ? dedupeRuns(runs.value.concat(response.productionRuns)) : response.productionRuns;
  } catch (caughtError) {
    if (requestId !== latestRequestId) {
      return;
    }

    const message = caughtError instanceof Error
      ? caughtError.message
      : 'The production run list could not be loaded.';

    if (append) {
      loadMoreError.value = message;
    } else {
      error.value = message;
    }
  } finally {
    if (requestId === latestRequestId) {
      loading.value = false;
      loadingMore.value = false;
    }
  }
}

async function reloadFirstPage(): Promise<void> {
  searchMode.value = 'none';
  await loadRuns(false);
}

async function refresh(event: CustomEvent): Promise<void> {
  searchMode.value = 'none';
  await loadRuns(false);
  event.detail.complete();
}

async function loadMore(event: CustomEvent<void>): Promise<void> {
  await loadRuns(true);
  await (event.target as HTMLIonInfiniteScrollElement).complete();
}

async function retryLoadMore(): Promise<void> {
  await loadRuns(true);
}

function clearFilters(): void {
  filters.search = '';
  filters.statusId = '';
  filters.facilityId = '';
}

function emptyAction(): void {
  if (hasFilters.value) {
    clearFilters();
    return;
  }

  router.push('/production-runs/create');
}

function openRun(productionRunId: string): void {
  router.push(`/production-runs/${productionRunId}`);
}

function applyStatus(value: string): void {
  filters.statusId = value;
}

function applyFacility(value: string): void {
  filters.facilityId = value;
}

function applySort(value: string): void {
  filters.sort = value;
}

function signOut(): void {
  clearAuthState();
  router.replace('/login');
}

function buildOptions(
  values: ProductionRunSummary[],
  valueKey: 'statusId' | 'facilityId',
  textKey: 'statusDescription' | 'facilityName',
  allLabel: string,
  selectedValue: string,
): Array<{ text: string; value: string }> {
  const options = [{ text: allLabel, value: '' }];
  const seenOptions = new Map<string, string>();

  values.forEach((run) => {
    const optionValue = run[valueKey];
    const optionText = run[textKey];
    if (optionValue) {
      seenOptions.set(optionValue, optionText);
    }
  });

  if (selectedValue && !seenOptions.has(selectedValue)) {
    seenOptions.set(selectedValue, selectedValue);
  }

  return options.concat(
    Array.from(seenOptions.entries())
      .sort((left, right) => left[1].localeCompare(right[1]))
      .map(([value, text]) => ({ text, value })),
  );
}

function findOptionLabel(
  options: Array<{ text: string; value: string }>,
  value: string,
  fallback: string,
): string {
  return options.find((option) => option.value === value)?.text ?? fallback;
}

function dedupeRuns(values: ProductionRunSummary[]): ProductionRunSummary[] {
  const byId = new Map<string, ProductionRunSummary>();
  values.forEach((run) => {
    byId.set(run.productionRunId, run);
  });

  return Array.from(byId.values());
}

watch(
  () => [filters.search, filters.statusId, filters.facilityId, filters.sort],
  (_, __, onCleanup) => {
    searchMode.value = 'none';

    const timer = window.setTimeout(() => {
      void loadRuns(false);
    }, 250);

    onCleanup(() => {
      window.clearTimeout(timer);
    });
  },
);

onMounted(() => {
  void loadRuns(false);
});
</script>

<style scoped>
.production-run-find__search {
  padding: 0 var(--padding-inline);
}

.production-run-find__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 8px var(--padding-inline) 12px;
}

.production-run-find__chip {
  margin: 0;
}

.production-run-find__list {
  padding: 0;
  background: transparent;
}

.production-run-find__load-more-error {
  --padding-start: 16px;
  --inner-padding-end: 16px;
}
</style>
