export type ProductionRunStatusId = string;

export interface ProductionRunSummary {
  productionRunId: string;
  workEffortId: string;
  productId: string;
  productName: string;
  facilityId: string;
  facilityName: string;
  statusId: ProductionRunStatusId;
  statusDescription: string;
  quantity: string;
  quantityUomId: string;
  quantityUomDescription: string;
  estimatedStartDate: string;
  actualStartDate: string | null;
  estimatedCompletionDate: string | null;
  workEffortName: string;
}

export interface ProductionRunTaskParty {
  partyId: string;
  partyName: string;
  roleTypeId: string;
  roleDescription: string;
}

export interface ProductionRunFixedAsset {
  fixedAssetId: string;
  fixedAssetName: string;
}

export interface ProductionRunTask {
  workEffortId: string;
  productionRunId: string;
  routingTaskId?: string;
  sequenceNum: string;
  priority: string;
  workEffortName: string;
  description?: string;
  statusId: string;
  statusDescription: string;
  estimatedStartDate: string | null;
  estimatedCompletionDate: string | null;
  actualStartDate: string | null;
  actualCompletionDate: string | null;
  facilityId: string;
  facilityName: string;
  parties: ProductionRunTaskParty[];
  fixedAssets: ProductionRunFixedAsset[];
}

export interface ProductionRunComponent {
  componentProductId: string;
  componentProductName: string;
  requiredQuantity: string;
  issuedQuantity: string;
  remainingQuantity: string;
  quantityUomId: string;
  quantityUomDescription: string;
  statusId: string;
  statusDescription: string;
  workEffortId: string;
  taskSequence: string;
  taskName: string;
}

export interface ProductionRunParty {
  partyId: string;
  partyName: string;
  roleTypeId: string;
  roleDescription: string;
  assignmentStatusId: string;
  assignmentStatusDescription: string;
  context: string;
  fromDate: string | null;
  thruDate: string | null;
}

export interface ProductionRunNote {
  noteId: string;
  noteDateTime: string;
  authorName?: string;
  note: string;
}

export interface ProductionRunDetail extends ProductionRunSummary {
  description: string;
  quantityProduced: string;
  quantityRejected: string;
  actualCompletionDate: string | null;
  parties: ProductionRunParty[];
  notes: ProductionRunNote[];
  tasks: ProductionRunTask[];
  components: ProductionRunComponent[];
}

export interface ProductionRunCreateInput {
  productId: string;
  routingId?: string;
  pRQuantity: string;
  facilityId: string;
  startDate: string;
  workEffortName?: string;
  description?: string;
}

export interface ProductionRunCreateResponse {
  productionRunId: string;
  workEffortId: string;
  statusId: string;
  statusDescription: string;
  estimatedCompletionDate: string | null;
}

export interface ProductionRunListResult {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  hasNext: boolean;
  productionRuns: ProductionRunSummary[];
}

export interface ProductionRunListFilters {
  search: string;
  statusId: string;
  facilityId: string;
  sort: string;
}

export type ProductionRunSearchMode = 'none' | 'query' | 'productName' | 'productId';
