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

export interface InventoryTaskDetailItem {
  id: number;
  rfid: string;
  code?: string;
  name?: string;
  spec?: string;
  brand?: string;
  manufacturer?: string;
  batch?: string;
  expiryDate?: string;
  operatingRoomName?: string;
  snapshotStatus?: string;
  latestStatus?: string;
  scanStatus?: string;
  checkStatus?: string;
  diffMark?: string;
  diffRemark?: string;
  lastTakeOperatorName?: string;
  lastTakeTime?: string;
}

export interface InventoryTaskDetailResponse {
  task: InventoryTaskListItem;
  summary: InventoryTaskSummary;
  detail: {
    page: number;
    pagesize: number;
    total: number;
    items: InventoryTaskDetailItem[];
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

/** 导出盘点明细（CSV），最多5万条 */
export const exportInventoryTaskDetailExcel = async (params: InventoryTaskDetailParams) => {
  const pageSize = 1000;
  const baseParams: InventoryTaskDetailParams = { ...params, page: 1, pagesize: pageSize };

  const firstResult = await fetchInventoryTaskDetail(baseParams);
  const firstItems = (firstResult.data as any)?.detail?.items ?? [];
  const total = (firstResult.data as any)?.detail?.total ?? 0;
  const taskId = params.taskId;

  if (!firstItems.length || !total) {
    // eslint-disable-next-line no-console
    console.warn('[盘点明细导出] 当前筛选条件下没有可导出的数据');
    return;
  }

  const maxRows = 50000;
  const effectiveTotal = Math.min(total, maxRows);
  const totalPages = Math.ceil(effectiveTotal / pageSize);

  const allItems: any[] = [...firstItems];

  for (let page = 2; page <= totalPages; page += 1) {
    // eslint-disable-next-line no-await-in-loop
    const pageResult = await fetchInventoryTaskDetail({ ...baseParams, page });
    const pageItems = (pageResult.data as any)?.detail?.items ?? [];
    if (!pageItems.length) break;
    allItems.push(...pageItems);
    if (allItems.length >= effectiveTotal) break;
  }

  const tableData = allItems.slice(0, effectiveTotal);

  const headers = [
    '序号',
    '唯一码',
    '子码',
    '名称',
    '规格',
    '品牌',
    '厂家',
    '批号',
    '失效日期',
    '地点',
    '快照状态',
    '取用人',
    '取用时间',
    '最新状态',
    '盘点结果',
    '差异标记',
    '差异说明'
  ];

  const escapeCell = (val: unknown, forceText = false) => {
    const s = val === null || val === undefined ? '' : String(val);
    if (forceText && s) return `"\t${s.replace(/"/g, '""')}"`;
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const statusMap: Record<string, string> = {
    inStock: '在库',
    taken: '取用',
    consumed: '已消耗',
    usedReturn: '消耗退回'
  };
  const checkStatusMap: Record<string, string> = {
    normal: '正常',
    missingData: '缺失',
    overData: '盈余'
  };

  const rows = tableData.map((item, idx) => [
    idx + 1,
    item.rfid ?? '',
    item.code ?? '',
    item.name ?? '',
    item.spec ?? '',
    item.brand ?? '',
    item.manufacturer ?? '',
    item.batch ?? '',
    item.expiryDate ?? '',
    item.operatingRoomName ?? '',
    statusMap[item.snapshotStatus] ?? item.snapshotStatus ?? '',
    item.lastTakeOperatorName ?? '',
    item.lastTakeTime ?? '',
    statusMap[item.latestStatus] ?? item.latestStatus ?? '',
    checkStatusMap[item.checkStatus] ?? item.checkStatus ?? '',
    item.diffMark ?? '',
    item.diffRemark ?? ''
  ]);

  const rfidColIndex = 1;
  const csvLines = [headers, ...rows].map(cols =>
    cols.map((cell: unknown, idx: number) => escapeCell(cell, idx === rfidColIndex)).join(',')
  );
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const now = new Date();
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const filename = `盘点明细_${taskId}_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(
    now.getHours()
  )}${pad(now.getMinutes())}${pad(now.getSeconds())}.csv`;

  const url = window.URL || (window as any).webkitURL;
  const downloadUrl = url.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = downloadUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    url.revokeObjectURL(downloadUrl);
    document.body.removeChild(a);
  }, 100);
};
