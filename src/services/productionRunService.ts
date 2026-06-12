import { apiRequest } from './apiClient';
import type {
  ProductionRunComponent,
  ProductionRunCreateInput,
  ProductionRunCreateResponse,
  ProductionRunDetail,
  ProductionRunFixedAsset,
  ProductionRunListFilters,
  ProductionRunListResult,
  ProductionRunNote,
  ProductionRunParty,
  ProductionRunSearchMode,
  ProductionRunSummary,
  ProductionRunTask,
  ProductionRunTaskParty,
} from '../types/productionRun';

type RawRecord = Record<string, unknown>;

interface RequestOptions {
  pageIndex?: number;
  pageSize?: number;
  searchMode?: ProductionRunSearchMode;
}

const defaultPageSize = 20;

export async function findProductionRuns(
  filters: ProductionRunListFilters,
  options: RequestOptions = {},
): Promise<ProductionRunListResult & { searchModeUsed: ProductionRunSearchMode }> {
  const pageIndex = options.pageIndex ?? 0;
  const pageSize = options.pageSize ?? defaultPageSize;

  if (!filters.search.trim()) {
    const response = await apiRequest<RawRecord>(buildListPath(filters, pageIndex, pageSize));
    return {
      ...mapListResponse(response, pageIndex, pageSize),
      searchModeUsed: 'none',
    };
  }

  const searchModes = resolveSearchModes(filters.search, options.searchMode);
  let lastResponse: ProductionRunListResult | null = null;

  for (const searchMode of searchModes) {
    const response = await apiRequest<RawRecord>(buildListPath(filters, pageIndex, pageSize, searchMode));
    const mappedResponse = mapListResponse(response, pageIndex, pageSize);
    lastResponse = mappedResponse;

    if (mappedResponse.productionRuns.length > 0 || pageIndex > 0 || options.searchMode) {
      return {
        ...mappedResponse,
        searchModeUsed: searchMode,
      };
    }
  }

  return {
    ...(lastResponse ?? emptyListResult(pageIndex, pageSize)),
    searchModeUsed: searchModes[searchModes.length - 1] ?? 'none',
  };
}

export async function getProductionRunDetails(productionRunId: string): Promise<ProductionRunDetail> {
  const response = await apiRequest<RawRecord>(`/production-runs/${encodeURIComponent(productionRunId)}`);
  return mapDetailResponse(response);
}

export async function createProductionRun(input: ProductionRunCreateInput): Promise<ProductionRunCreateResponse> {
  const response = await apiRequest<RawRecord>('/production-runs', {
    method: 'POST',
    body: {
      productId: input.productId.trim(),
      routingId: normalizeOptionalString(input.routingId),
      pRQuantity: input.pRQuantity.trim(),
      facilityId: input.facilityId.trim(),
      startDate: formatOFBizTimestamp(input.startDate),
      workEffortName: normalizeOptionalString(input.workEffortName),
      description: normalizeOptionalString(input.description),
    },
  });

  const productionRunId = firstNonEmptyString(response.productionRunId, response.workEffortId);

  return {
    productionRunId,
    workEffortId: firstNonEmptyString(response.workEffortId, productionRunId),
    statusId: asString(response.statusId, 'PRUN_CREATED'),
    statusDescription: asString(response.statusDescription, 'Created'),
    estimatedCompletionDate: asNullableString(response.estimatedCompletionDate),
  };
}

function buildListPath(
  filters: ProductionRunListFilters,
  pageIndex: number,
  pageSize: number,
  searchMode: ProductionRunSearchMode = 'none',
): string {
  const params = new URLSearchParams({
    pageIndex: pageIndex.toString(),
    pageSize: pageSize.toString(),
    sort: filters.sort || 'estimatedStartDate',
  });

  appendQueryParam(params, 'statusId', filters.statusId);
  appendQueryParam(params, 'facilityId', filters.facilityId);

  const search = filters.search.trim();
  if (search) {
    if (searchMode === 'query') {
      params.set('query', search);
    } else if (searchMode === 'productName') {
      params.set('productName', search);
    } else if (searchMode === 'productId') {
      params.set('productId', search);
    }
  }

  return `/production-runs?${params.toString()}`;
}

function appendQueryParam(params: URLSearchParams, name: string, value: string | undefined): void {
  if (value?.trim()) {
    params.set(name, value);
  }
}

function formatOFBizTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const year = date.getFullYear();
  const month = padDatePart(date.getMonth() + 1);
  const day = padDatePart(date.getDate());
  const hours = padDatePart(date.getHours());
  const minutes = padDatePart(date.getMinutes());
  const seconds = padDatePart(date.getSeconds());

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}.0`;
}

function padDatePart(value: number): string {
  return value.toString().padStart(2, '0');
}

function resolveSearchModes(search: string, preferredMode?: ProductionRunSearchMode): ProductionRunSearchMode[] {
  if (preferredMode && preferredMode !== 'none') {
    return [preferredMode];
  }

  return search.trim() ? ['query', 'productName', 'productId'] : ['none'];
}

function emptyListResult(pageIndex: number, pageSize: number): ProductionRunListResult {
  return {
    pageIndex,
    pageSize,
    totalCount: 0,
    hasNext: false,
    productionRuns: [],
  };
}

function mapListResponse(payload: RawRecord, fallbackPageIndex: number, fallbackPageSize: number): ProductionRunListResult {
  const productionRuns = mapArray(payload.productionRuns, mapSummary);

  return {
    pageIndex: asNumber(payload.pageIndex, fallbackPageIndex),
    pageSize: asNumber(payload.pageSize, fallbackPageSize),
    totalCount: asNumber(payload.totalCount, productionRuns.length),
    hasNext: Boolean(payload.hasNext),
    productionRuns,
  };
}

function mapDetailResponse(payload: RawRecord): ProductionRunDetail {
  const summary = mapSummary(payload);

  return {
    ...summary,
    description: asString(payload.description),
    quantityProduced: asQuantity(payload.quantityProduced),
    quantityRejected: asQuantity(payload.quantityRejected),
    actualCompletionDate: asNullableString(payload.actualCompletionDate),
    parties: mapArray(payload.parties, mapParty),
    notes: mapArray(payload.notes, mapNote),
    tasks: mapArray(payload.tasks, mapTask),
    components: mapArray(payload.components, mapComponent),
  };
}

function mapSummary(payload: RawRecord): ProductionRunSummary {
  const productionRunId = firstNonEmptyString(payload.productionRunId, payload.workEffortId);
  const productId = asString(payload.productId);
  const facilityId = asString(payload.facilityId);
  const statusId = asString(payload.statusId);

  return {
    productionRunId,
    workEffortId: firstNonEmptyString(payload.workEffortId, productionRunId),
    productId,
    productName: firstNonEmptyString(payload.productName, productId, productionRunId),
    facilityId,
    facilityName: firstNonEmptyString(payload.facilityName, facilityId),
    statusId,
    statusDescription: firstNonEmptyString(payload.statusDescription, statusId, 'Unknown'),
    quantity: asQuantity(payload.quantity),
    quantityUomId: asString(payload.quantityUomId),
    quantityUomDescription: firstNonEmptyString(payload.quantityUomDescription, payload.quantityUomId),
    estimatedStartDate: asString(payload.estimatedStartDate),
    actualStartDate: asNullableString(payload.actualStartDate),
    estimatedCompletionDate: asNullableString(payload.estimatedCompletionDate),
    workEffortName: firstNonEmptyString(payload.workEffortName, `Production Run ${productionRunId}`),
  };
}

function mapTask(payload: RawRecord): ProductionRunTask {
  return {
    workEffortId: asString(payload.workEffortId),
    productionRunId: firstNonEmptyString(payload.productionRunId, payload.workEffortId),
    routingTaskId: normalizeOptionalString(payload.routingTaskId),
    sequenceNum: firstNonEmptyString(payload.sequenceNum, payload.priority, '--'),
    priority: asQuantity(payload.priority),
    workEffortName: firstNonEmptyString(payload.workEffortName, payload.workEffortId),
    description: normalizeOptionalString(payload.description),
    statusId: asString(payload.statusId),
    statusDescription: firstNonEmptyString(payload.statusDescription, payload.statusId, 'Unknown'),
    estimatedStartDate: asNullableString(payload.estimatedStartDate),
    estimatedCompletionDate: asNullableString(payload.estimatedCompletionDate),
    actualStartDate: asNullableString(payload.actualStartDate),
    actualCompletionDate: asNullableString(payload.actualCompletionDate),
    facilityId: asString(payload.facilityId),
    facilityName: firstNonEmptyString(payload.facilityName, payload.facilityId),
    parties: mapArray(payload.parties, mapTaskParty),
    fixedAssets: mapArray(payload.fixedAssets, mapFixedAsset),
  };
}

function mapComponent(payload: RawRecord): ProductionRunComponent {
  return {
    componentProductId: asString(payload.componentProductId),
    componentProductName: firstNonEmptyString(payload.componentProductName, payload.componentProductId),
    requiredQuantity: asQuantity(payload.requiredQuantity),
    issuedQuantity: asQuantity(payload.issuedQuantity),
    remainingQuantity: asQuantity(payload.remainingQuantity),
    quantityUomId: asString(payload.quantityUomId),
    quantityUomDescription: firstNonEmptyString(payload.quantityUomDescription, payload.quantityUomId),
    statusId: asString(payload.statusId),
    statusDescription: firstNonEmptyString(payload.statusDescription, payload.statusId, 'Unknown'),
    workEffortId: asString(payload.workEffortId),
    taskSequence: asString(payload.taskSequence),
    taskName: firstNonEmptyString(payload.taskName, payload.workEffortId),
  };
}

function mapParty(payload: RawRecord): ProductionRunParty {
  const assignmentStatusId = firstNonEmptyString(payload.assignmentStatusId, payload.statusId);

  return {
    partyId: asString(payload.partyId),
    partyName: firstNonEmptyString(payload.partyName, payload.partyId),
    roleTypeId: asString(payload.roleTypeId),
    roleDescription: firstNonEmptyString(payload.roleDescription, payload.roleTypeDescription, payload.roleTypeId),
    assignmentStatusId,
    assignmentStatusDescription: firstNonEmptyString(
      payload.assignmentStatusDescription,
      payload.statusDescription,
      assignmentStatusId,
    ),
    context: firstNonEmptyString(payload.context, payload.workEffortId),
    fromDate: asNullableString(payload.fromDate),
    thruDate: asNullableString(payload.thruDate),
  };
}

function mapTaskParty(payload: RawRecord): ProductionRunTaskParty {
  return {
    partyId: asString(payload.partyId),
    partyName: firstNonEmptyString(payload.partyName, payload.partyId),
    roleTypeId: asString(payload.roleTypeId),
    roleDescription: firstNonEmptyString(payload.roleDescription, payload.roleTypeDescription, payload.roleTypeId),
  };
}

function mapFixedAsset(payload: RawRecord): ProductionRunFixedAsset {
  return {
    fixedAssetId: asString(payload.fixedAssetId),
    fixedAssetName: firstNonEmptyString(payload.fixedAssetName, payload.fixedAssetId),
  };
}

function mapNote(payload: RawRecord): ProductionRunNote {
  return {
    noteId: firstNonEmptyString(payload.noteId, payload.noteInfo, payload.noteDateTime),
    noteDateTime: asString(payload.noteDateTime),
    authorName: normalizeOptionalString(payload.authorName ?? payload.noteParty),
    note: firstNonEmptyString(payload.note, payload.noteInfo, payload.noteName),
  };
}

function mapArray<T>(value: unknown, mapper: (entry: RawRecord) => T): T[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((entry) => mapper((entry ?? {}) as RawRecord));
}

function asQuantity(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '0';
  }

  return String(value);
}

function asString(value: unknown, fallback = ''): string {
  if (value === null || value === undefined) {
    return fallback;
  }

  return String(value);
}

function asNullableString(value: unknown): string | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  return String(value);
}

function asNumber(value: unknown, fallback: number): number {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallback;
}

function firstNonEmptyString(...values: unknown[]): string {
  for (const value of values) {
    const normalizedValue = normalizeOptionalString(value);
    if (normalizedValue) {
      return normalizedValue;
    }
  }

  return '';
}

function normalizeOptionalString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return value === null || value === undefined ? undefined : String(value);
  }

  const trimmedValue = value.trim();
  return trimmedValue ? trimmedValue : undefined;
}
