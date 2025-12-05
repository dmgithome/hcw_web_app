import { request } from '../request';

export type InventoryTaskStatus = 'draft' | 'running' | 'review' | 'closed' | 'canceled';

export interface InventoryTaskListParams {
  page: number;
  pagesize: number;
  statusList?: InventoryTaskStatus[];
  keyword?: string;
  dateRange?: [string, string];
}

export interface InventoryTaskListItem {
  id: number;
  taskId: string;
  taskName: string;
  status: InventoryTaskStatus;
  operatingRoomIDs?: number[] | null;
  operatingRoomNames?: string | null;
  plannedCount?: number;
  scannedCount?: number;
  normalCount?: number;
  missingCount?: number;
  surplusCount?: number;
  createdById?: number | null;
  createdByName?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface InventoryTaskListResponse {
  items: InventoryTaskListItem[];
  page: number;
  pagesize: number;
  total: number;
}

export interface InventoryTaskDetailParams {
  taskId: string;
  checkStatus?: string;
  operatingRoomID?: number;
  page?: number;
  pagesize?: number;
}

export interface InventoryTaskSummary {
  plannedCount: number;
  scannedCount: number;
  normalCount: number;
  missingCount: number;
  surplusCount: number;
}

export interface InventoryTaskDetailResponse {
  task: InventoryTaskListItem;
  summary: InventoryTaskSummary;
  detail: {
    page: number;
    pagesize: number;
    total: number;
    items: any[];
  };
}

// 创建盘点任务
export const createInventoryTask = (data: {
  taskName?: string;
  operatingRoomIDs: number[];
  remark?: string;
  inventoryStatusList?: string[];
}) => {
  return request.post<Service.RequestResult<{ taskId: string }>>('/api/inventoryTask/create', data);
};

// 列表查询
export const fetchInventoryTaskList = (data: InventoryTaskListParams) => {
  return request.post<Service.RequestResult<InventoryTaskListResponse>>('/api/inventoryTask/list', data);
};

// 详情查询
export const fetchInventoryTaskDetail = (params: InventoryTaskDetailParams) => {
  return request.get<Service.RequestResult<InventoryTaskDetailResponse>>('/api/inventoryTask/detail', {
    params
  });
};

// 状态流转
export const startInventoryTask = (data: { taskId: string }) =>
  request.post<Service.RequestResult<null>>('/api/inventoryTask/start', data);

export const toReviewInventoryTask = (data: { taskId: string }) =>
  request.post<Service.RequestResult<null>>('/api/inventoryTask/toReview', data);

export const closeInventoryTask = (data: { taskId: string }) =>
  request.post<Service.RequestResult<null>>('/api/inventoryTask/close', data);

export const cancelInventoryTask = (data: { taskId: string }) =>
  request.post<Service.RequestResult<null>>('/api/inventoryTask/cancel', data);

// 差异标记
export interface MarkDiffItem {
  detailId: number;
  diffMark: 'none' | 'profit' | 'loss';
  diffRemark?: string;
}

export const markInventoryTaskDiff = (data: { taskId: string; items: MarkDiffItem[] }) =>
  request.post<Service.RequestResult<null>>('/api/inventoryTask/markDiff', data);
