import type { ManagementTakeOrReturn } from '@/typings/stock';
import { adapter } from '~/src/utils';
import { request } from '../request';
import {
  adapterOfFetchOutboundRecordDetail,
  adapterOfFetchOutboundRecordList,
  adapterOfFetchInboundRecordList,
  adapterOfFetchInboundRecordDetail,
  adapterOfFetchInboundOrReturnOrderRecordList,
  adapterOfFetchInboundOrReturnOrderRecordDetail,
  adapterOfFetchApplicationOrderRecordList,
  adapterOfFetchApplicationOrderRecordDetail,
  adapterOfFetchSearchByrfidList,
  adapterOfFetchovertakeHandleRecordList,
  adapterOfFetchTakeOrReturnConfirmRecordList,
  adapterOfFetchTakeOrReturnConfirmRecordDetail,
  adapterOfFetchPreviousDateTakeAndReturnList,
  adapterOfFetchStockMovementList
} from './record.adapter';

/**
 * 操作类型
 */
export enum Type {
  Return = 'return',
  Take = 'take',
  Auto = 'auto',
  Manual = 'manual'
}

/**
 * 取用记录查询请求参数
 */
export interface OutboundRecordRequest extends RecordManagement.OutboundRecordSearchParams {
  [property: string]: any;
}

/**
 * 查询取用记录列表（分页）
 * @param data 查询参数
 * @returns 处理后的响应数据
 */
export const fetchOutboundRecordList = async (data: OutboundRecordRequest) => {
  const response = await request.post<RecordManagement.InboundOrOutboundTableColumn>(
    '/api/record/getOutboundRecordList',
    data
  );
  return adapter(adapterOfFetchOutboundRecordList, response);
};

/** 导出取用记录（Excel） */
export const exportOutboundRecordListExcel = async (data: OutboundRecordRequest) => {
  const payload = {
    ...data,
    page: 1,
    pagesize: 50000
  };
  const result = await fetchOutboundRecordList(payload);
  const tableData = result.data?.items ?? [];
  if (!tableData.length) {
    // eslint-disable-next-line no-console
    console.warn('[取用记录导出] 当前筛选条件下没有可导出的数据');
    return;
  }

  // 逐单据拉取明细，按“单据 + 明细”扁平导出
  const headers = [
    '序号',
    '取用单号',
    '取用人',
    '开门时间',
    '关门时间',
    '耗材子编码',
    '耗材名称',
    '规格型号',
    '批号',
    '单位',
    '数量',
    '单价',
    '总价',
    '目的术间',
    '唯一码',
    '存放地点'
  ];

  const escapeCell = (val: unknown) => {
    const s = val == null ? '' : String(val);
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const rows: string[][] = [];
  let globalIndex = 1;

  for (const order of tableData as any[]) {
    const detailRes = await fetchOutboundRecordDetail({
      ID: order.id,
      type: Type.Take
    } as any);
    const detailItems = detailRes.data?.items ?? [];
    for (const d of detailItems as any[]) {
      rows.push(
        [
          globalIndex++,
          order.id ?? '',
          order.user?.name ?? '',
          order.openDoorTime ?? '',
          order.closeDoorTime ?? '',
          d.code ?? '',
          d.name ?? '',
          d.spec ?? '',
          d.batch ?? '',
          d.unit ?? '',
          d.number ?? '',
          d.price ?? '',
          d.totalPrice ?? '',
          d.targetOperatingRoomName ?? '',
          d.rfid ?? '',
          order.cabinet?.name ?? ''
        ].map(escapeCell) as string[]
      );
    }
  }

  if (!rows.length) {
    // eslint-disable-next-line no-console
    console.warn('[取用记录导出] 当前筛选条件下明细为空');
    return;
  }

  const csvLines = [headers, ...rows].map(cols => cols.map(escapeCell).join(','));
  // Excel 兼容：在 UTF-8 文本前添加 BOM
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const now = new Date();
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const yyyy = now.getFullYear();
  const mm = pad(now.getMonth() + 1);
  const dd = pad(now.getDate());
  const HH = pad(now.getHours());
  const MM = pad(now.getMinutes());
  const SS = pad(now.getSeconds());
  const filename = `取用记录_${yyyy}${mm}${dd}_${HH}${MM}${SS}.csv`;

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

/**
 * 取用记录详情查询请求参数
 */
export interface OutboundRecordDetailRequest extends RecordManagement.InboundOrOutboundRecordDetailSearchParams {
  [property: string]: any;
}

/**
 * 查询取用记录详情
 * @param params 查询参数
 * @returns 处理后的响应数据
 */
export const fetchOutboundRecordDetail = async (params: OutboundRecordDetailRequest) => {
  const response = await request.get<RecordManagement.InboundOrOutboundRecordDetailTableColumn>(
    '/api/record/getOutBoundRecordDetail',
    { params }
  );
  return adapter(adapterOfFetchOutboundRecordDetail, response);
};

/**
 * 归还记录查询请求参数
 */
export interface InboundRecordRequest extends RecordManagement.InboundRecordSearchParams {
  [property: string]: any;
}

/**
 * 查询归还记录列表（分页）
 * @param data 查询参数
 * @returns 处理后的响应数据
 */
export const fetchInboundRecordList = async (data: InboundRecordRequest) => {
  const response = await request.post<RecordManagement.InboundOrOutboundTableColumn>(
    '/api/record/getInboundRecordList',
    data
  );
  return adapter(adapterOfFetchInboundRecordList, response);
};

/** 导出归还记录（Excel） */
export const exportInboundRecordListExcel = async (data: InboundRecordRequest) => {
  const payload = {
    ...data,
    page: 1,
    pagesize: 50000
  };
  const result = await fetchInboundRecordList(payload);
  const tableData = result.data?.items ?? [];
  if (!tableData.length) {
    // eslint-disable-next-line no-console
    console.warn('[归还记录导出] 当前筛选条件下没有可导出的数据');
    return;
  }

  // 逐单据拉取明细，按“单据 + 明细”扁平导出
  const headers = [
    '序号',
    '归还单号',
    '归还人',
    '开门时间',
    '关门时间',
    '耗材子编码',
    '耗材名称',
    '规格型号',
    '批号',
    '单位',
    '数量',
    '单价',
    '总价',
    '来源术间',
    '唯一码',
    '存放地点'
  ];

  const escapeCell = (val: unknown) => {
    const s = val == null ? '' : String(val);
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const rows: string[][] = [];
  let globalIndex = 1;

  for (const order of tableData as any[]) {
    const detailRes = await fetchInboundRecordDetail({
      ID: order.id,
      type: Type.Return
    } as any);
    const detailItems = detailRes.data?.items ?? [];
    for (const d of detailItems as any[]) {
      rows.push(
        [
          globalIndex++,
          order.id ?? '',
          order.user?.name ?? '',
          order.openDoorTime ?? '',
          order.closeDoorTime ?? '',
          d.code ?? '',
          d.name ?? '',
          d.spec ?? '',
          d.batch ?? '',
          d.unit ?? '',
          d.number ?? '',
          d.price ?? '',
          d.totalPrice ?? '',
          d.sourceOperatingRoomName ?? '',
          d.rfid ?? '',
          order.cabinet?.name ?? ''
        ].map(escapeCell) as string[]
      );
    }
  }

  if (!rows.length) {
    // eslint-disable-next-line no-console
    console.warn('[归还记录导出] 当前筛选条件下明细为空');
    return;
  }

  const csvLines = [headers, ...rows].map(cols => cols.map(escapeCell).join(','));
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const now = new Date();
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const yyyy = now.getFullYear();
  const mm = pad(now.getMonth() + 1);
  const dd = pad(now.getDate());
  const HH = pad(now.getHours());
  const MM = pad(now.getMinutes());
  const SS = pad(now.getSeconds());
  const filename = `归还记录_${yyyy}${mm}${dd}_${HH}${MM}${SS}.csv`;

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

/**
 * 归还记录详情查询请求参数
 */
export interface InboundRecordDetailRequest extends RecordManagement.InboundOrOutboundRecordDetailSearchParams {
  [property: string]: any;
}

/**
 * 查询归还记录详情
 * @param params 查询参数
 * @returns 处理后的响应数据
 */
export const fetchInboundRecordDetail = async (params: InboundRecordDetailRequest) => {
  const response = await request.get<RecordManagement.InboundOrOutboundRecordDetailTableColumn>(
    '/api/record/getInBoundRecordDetail',
    { params }
  );
  return adapter(adapterOfFetchInboundRecordDetail, response);
};

export enum OperationType {
  Inbound = 'inbound',
  Return = 'return'
}

/**
 * 入库/退库记录查询请求参数
 */
export interface InboundOrReturnOrderRecordRequest extends RecordManagement.InboundOrReturnRecordSearchParams {}

/**
 * 查询入库/退库记录列表（分页）
 * @param data 查询参数
 * @returns 处理后的响应数据
 */
export const fetchInboundOrReturnOrderRecordList = async (data: InboundOrReturnOrderRecordRequest) => {
  const response = await request.post<RecordManagement.InboundOrReturnRecordTableColumn>(
    '/api/stock/getInboundOrReturnOrder',
    data
  );
  return adapter(adapterOfFetchInboundOrReturnOrderRecordList, response);
};

/** 导出入库/退库记录（Excel） */
export const exportInboundOrReturnOrderRecordListExcel = async (data: InboundOrReturnOrderRecordRequest) => {
  const payload = {
    ...data,
    page: 1,
    pagesize: 50000
  };
  const result = await fetchInboundOrReturnOrderRecordList(payload);
  const tableData = result.data?.items ?? [];
  if (!tableData.length) {
    // eslint-disable-next-line no-console
    console.warn('[入库退库记录导出] 当前筛选条件下没有可导出的数据');
    return;
  }

  const headers = [
    '序号',
    '单据类型',
    '单据编号',
    '操作时间',
    '操作人',
    '耗材子编码',
    '耗材名称',
    '规格型号',
    '批号',
    '数量',
    '单价',
    '总价',
    '存放地点'
  ];

  const escapeCell = (val: unknown) => {
    const s = val == null ? '' : String(val);
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const rows = tableData.map((item: any) => [
    item.index ?? '',
    item.orderType ?? '',
    item.orderNo ?? '',
    item.operationTime ?? item.createdAt ?? '',
    item.operatorName ?? '',
    item.code ?? '',
    item.name ?? '',
    item.spec ?? '',
    item.batch ?? '',
    item.number ?? '',
    item.price ?? '',
    item.totalPrice ?? '',
    item.locationName ?? ''
  ]);

  const csvLines = [headers, ...rows].map(cols => cols.map(escapeCell).join(','));
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const now = new Date();
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const yyyy = now.getFullYear();
  const mm = pad(now.getMonth() + 1);
  const dd = pad(now.getDate());
  const HH = pad(now.getHours());
  const MM = pad(now.getMinutes());
  const SS = pad(now.getSeconds());
  const filename = `入库退库记录_${yyyy}${mm}${dd}_${HH}${MM}${SS}.csv`;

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

/**
 * 入库/退库记录详情查询请求参数
 */
export interface InboundOrReturnOrderDetailRequest extends RecordManagement.InboundOrReturnOrderDetailSearchParams {
  [property: string]: any;
}

/**
 * 查询入库/退库记录详情
 * @param params 查询参数
 * @returns 处理后的响应数据
 */
export const fetchInboundOrReturnOrderDetail = async (params: InboundOrReturnOrderDetailRequest) => {
  const response = await request.get<RecordManagement.InboundOrReturnOrderDetailTableColumn>(
    '/api/stock/getInboundOrReturnOrderDetailByID',
    { params }
  );
  return adapter(adapterOfFetchInboundOrReturnOrderRecordDetail, response);
};

/**
 * 申领单记录查询请求参数
 */
export interface ApplicationOrderRecordRequest extends RecordManagement.ApplicationOrderSearchParams {
  [property: string]: any;
}

/**
 * 申领结果
 */
export enum Result {
  False = 'false',
  True = 'true'
}

/**
 * 查询申领单记录列表（分页）
 * @param data 查询参数
 * @returns 处理后的响应数据
 */
export const fetchApplicationOrderRecordList = async (data: ApplicationOrderRecordRequest) => {
  const response = await request.post<RecordManagement.ApplicationOrderRecordTableColumn>(
    '/api/apply/getApplicationOrder',
    data
  );
  return adapter(adapterOfFetchApplicationOrderRecordList, response);
};

/**
 * 申领记录详情查询请求参数
 */
export interface ApplicationOrderDetailRequest extends RecordManagement.ApplicationOrderRecordSearchParams {
  id?: number;
}

/**
 * 查询申领记录详情
 * @param params 查询参数
 * @returns 处理后的响应数据
 */
export const fetchApplicationOrderDetail = async (params: ApplicationOrderDetailRequest) => {
  const response = await request.get<RecordManagement.ApplicationOrderDetailTableColumn>(
    `/api/apply/getApplicationOrderDetailByID?id=${params.id}`
  );
  return adapter(adapterOfFetchApplicationOrderRecordDetail, response);
};

/**
 * 唯一码追溯查询请求参数
 */
export interface SearchByrfidRequest extends RecordManagement.SearchByrfidSearchParams {
  [property: string]: any;
}

/**
 * 唯一码追溯列表（分页）
 * @param params 查询参数
 * @returns 处理后的响应数据
 */
export const fetchSearchByrfidList = async (params: SearchByrfidRequest) => {
  const response = await request.get<RecordManagement.SearchByrfidTableColumn>('/api/trace/searchByrfid', { params });
  return adapter(adapterOfFetchSearchByrfidList, response);
};

/**
 * 查询越权取用预警处理记录列表（分页）
 * @param data 查询参数
 * @returns 处理后的响应数据
 */

export interface OvertakeHandleRecordRequest extends RecordManagement.overtakeHandleRecordSearchParams {
  [property: string]: any;
}

/**
 * 查询越权取用预警处理记录列表（分页）
 * @param data 查询参数
 * @returns 处理后的响应数据
 */
export const fetchovertakeHandleRecordList = async (data: OvertakeHandleRecordRequest) => {
  const response = await request.post<RecordManagement.overtakeHandleRecordSearchParams>(
    '/api/record/getOvertakeHandle',
    data
  );
  return adapter(adapterOfFetchovertakeHandleRecordList, response);
};

/** 导出越权取用预警处理记录（Excel） */
export const exportOvertakeHandleRecordListExcel = async (data: OvertakeHandleRecordRequest) => {
  const payload = {
    ...data,
    page: 1,
    pagesize: 50000
  };
  const result = await fetchovertakeHandleRecordList(payload);
  const tableData = result.data?.items ?? [];
  if (!tableData.length) {
    // eslint-disable-next-line no-console
    console.warn('[超量处理记录导出] 当前筛选条件下没有可导出的数据');
    return;
  }

  const headers = [
    '序号',
    '耗材子编码',
    '耗材名称',
    '规格型号',
    '批号',
    '数量',
    '预警时间',
    '处理时间',
    '处理人',
    '处理结果',
    '存放地点'
  ];

  const escapeCell = (val: unknown) => {
    const s = val == null ? '' : String(val);
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const rows = tableData.map((item: any) => [
    item.index ?? '',
    item.code ?? '',
    item.name ?? '',
    item.spec ?? '',
    item.batch ?? '',
    item.number ?? '',
    item.alertTime ?? '',
    item.handleTime ?? '',
    item.handlerName ?? '',
    item.handleResult ?? '',
    item.locationName ?? ''
  ]);

  const csvLines = [headers, ...rows].map(cols => cols.map(escapeCell).join(','));
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const now = new Date();
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const yyyy = now.getFullYear();
  const mm = pad(now.getMonth() + 1);
  const dd = pad(now.getDate());
  const HH = pad(now.getHours());
  const MM = pad(now.getMinutes());
  const SS = pad(now.getSeconds());
  const filename = `超量处理记录_${yyyy}${mm}${dd}_${HH}${MM}${SS}.csv`;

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

/**
 * 出入台账（按 RFID + 时间范围）查询请求参数
 */
export interface StockMovementLedgerRequest {
  rfid?: string;
  startTime?: string; // 可选：未传时服务端默认最近7天
  endTime?: string; // 可选：未传时服务端默认最近7天
  statusList?: string[]; // 可选：按 status_to in (...) 过滤
  operationTypes?: string[]; // 可选
  page?: number;
  pagesize?: number;
}

/**
 * 查询出入台账列表（分页）
 * 按 created_at 倒序，展示 stock_movement 原始列
 */
export const fetchStockMovementList = async (data: StockMovementLedgerRequest) => {
  const response = await request.post<any>('/api/record/getStockMovementList', data);
  return adapter(adapterOfFetchStockMovementList, response);
};

/** 导出出入台账（Excel） */
export const exportStockMovementListExcel = async (data: StockMovementLedgerRequest) => {
  const payload = {
    ...data,
    page: 1,
    pagesize: 50000
  };
  const result = await fetchStockMovementList(payload);
  const tableData = result.data?.items ?? result.data ?? [];
  if (!tableData.length) {
    // eslint-disable-next-line no-console
    console.warn('[库存流水记录导出] 当前筛选条件下没有可导出的数据');
    return;
  }

  const headers = [
    '序号',
    'RFID',
    '耗材子编码',
    '耗材名称',
    '规格型号',
    '批号',
    '数量',
    '单价',
    '总价',
    '状态流转',
    '操作时间',
    '操作人',
    '存放地点'
  ];

  const escapeCell = (val: unknown) => {
    const s = val == null ? '' : String(val);
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const rows = tableData.map((item: any, index: number) => [
    item.index ?? index + 1,
    item.rfid ?? '',
    item.code ?? '',
    item.name ?? '',
    item.spec ?? '',
    item.batch ?? '',
    item.number ?? '',
    item.price ?? '',
    item.totalPrice ?? '',
    item.statusFlow ?? '',
    item.operationTime ?? item.createdAt ?? '',
    item.operatorName ?? '',
    item.locationName ?? ''
  ]);

  const csvLines = [headers, ...rows].map(cols => cols.map(escapeCell).join(','));
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const now = new Date();
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const yyyy = now.getFullYear();
  const mm = pad(now.getMonth() + 1);
  const dd = pad(now.getDate());
  const HH = pad(now.getHours());
  const MM = pad(now.getMinutes());
  const SS = pad(now.getSeconds());
  const filename = `库存流水记录_${yyyy}${mm}${dd}_${HH}${MM}${SS}.csv`;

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

/**
 * 查询取用归还确认记录列表（分页）
 * @param data 查询参数
 * @returns 处理后的响应数据
 */
export const fetchTakeOrReturnConfirmRecordList = async (
  data: RecordManagement.takeOrReturnConfirmRecordSearchParams
) => {
  const response = await request.post<RecordManagement.takeOrReturnConfirmRecordDetailSearchParams>(
    '/api/record/getTakeOrReturnConfirm',
    data
  );
  return adapter(adapterOfFetchTakeOrReturnConfirmRecordList, response);
};

/** 导出取用归还确认记录（Excel） */
export const exportTakeOrReturnConfirmRecordListExcel = async (
  data: RecordManagement.takeOrReturnConfirmRecordSearchParams
) => {
  const payload = {
    ...data,
    page: 1,
    pagesize: 50000
  };
  const result = await fetchTakeOrReturnConfirmRecordList(payload);
  const tableData = result.data?.items ?? [];
  if (!tableData.length) {
    // eslint-disable-next-line no-console
    console.warn('[取还确认记录导出] 当前筛选条件下没有可导出的数据');
    return;
  }

  const headers = [
    '序号',
    'RFID',
    '耗材子编码',
    '耗材名称',
    '规格型号',
    '批号',
    '数量',
    '操作类型',
    '确认状态',
    '操作时间',
    '操作人',
    '确认时间',
    '确认人',
    '存放地点'
  ];

  const escapeCell = (val: unknown) => {
    const s = val == null ? '' : String(val);
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const rows = tableData.map((item: any) => [
    item.index ?? '',
    item.rfid ?? '',
    item.code ?? '',
    item.name ?? '',
    item.spec ?? '',
    item.batch ?? '',
    item.number ?? '',
    item.operationType ?? '',
    item.confirmStatus ?? '',
    item.operationTime ?? '',
    item.operatorName ?? '',
    item.confirmTime ?? '',
    item.confirmerName ?? '',
    item.locationName ?? ''
  ]);

  const csvLines = [headers, ...rows].map(cols => cols.map(escapeCell).join(','));
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const now = new Date();
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const yyyy = now.getFullYear();
  const mm = pad(now.getMonth() + 1);
  const dd = pad(now.getDate());
  const HH = pad(now.getHours());
  const MM = pad(now.getMinutes());
  const SS = pad(now.getSeconds());
  const filename = `取还确认记录_${yyyy}${mm}${dd}_${HH}${MM}${SS}.csv`;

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

/**
 * 取用归还确认记录详情查询请求参数
 */
export interface TakeOrReturnConfirmRecordDetailRequest
  extends RecordManagement.takeOrReturnConfirmRecordDetailSearchParams {
  [property: string]: any;
}

/**
 * 查询取用归还确认记录详情
 * @param params 查询参数
 * @returns 处理后的响应数据
 */
export const fetchTakeOrReturnConfirmDetail = async (params: TakeOrReturnConfirmRecordDetailRequest) => {
  const response = await request.get<RecordManagement.takeOrReturnConfirmRecordDetailTableColumn>(
    '/api/record/getTakeOrReturnConfirmRecordDetailByID',
    { params }
  );
  return adapter(adapterOfFetchTakeOrReturnConfirmRecordDetail, response);
};

/**
 * 根据时间获取当日所有取用归还操作记录查询请求参数
 */
export interface PreviousDateTakeAndReturnListRequest
  extends ManagementTakeOrReturn.previousDateTakeAndReturnListSearchParams {
  [property: string]: any;
}

/**
 * 根据时间获取当日所有取用归还操作记录（分页）
 * @param data 查询参数
 * @returns 处理后的响应数据
 */
export const fetchPreviousDateTakeAndReturnList = async (
  data: PreviousDateTakeAndReturnListRequest,
  _options?: {
    signal: {
      readonly aborted: boolean;
      onabort: ((this: AbortSignal, ev: Event) => any) | null;
      readonly reason: any;
      throwIfAborted: { (): void; (): void };
      addEventListener: {
        <K extends keyof AbortSignalEventMap>(
          type: K,
          listener: (this: AbortSignal, ev: AbortSignalEventMap[K]) => any,
          options?: boolean | AddEventListenerOptions
        ): void;
        (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
      };
      removeEventListener: {
        <K extends keyof AbortSignalEventMap>(
          type: K,
          listener: (this: AbortSignal, ev: AbortSignalEventMap[K]) => any,
          options?: boolean | EventListenerOptions
        ): void;
        (type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
      };
      dispatchEvent: (event: Event) => boolean;
    };
  }
) => {
  const response = await request.post<ManagementTakeOrReturn.previousDateTakeAndReturnListResponse>(
    '/api/stock/getTakeAndReturnConfirmList',
    data
  );
  return adapter(adapterOfFetchPreviousDateTakeAndReturnList, response);
};

/**
 * 创建取用归还确认操作记录请求参数
 */
export interface ConfirmOrDenyTakeAndReturnRequest extends ManagementTakeOrReturn.confirmOrDenyTakeAndReturnParams {
  [property: string]: any;
}

/**
 * 创建取用归还确认操作记录
 * @param data 请求参数
 * @returns 处理后的响应数据
 */
export const confirmOrDenyTakeAndReturn = async (data: ConfirmOrDenyTakeAndReturnRequest) => {
  const response = await request.post('/api/stock/confirmOrDenyTakeAndReturn', data);
  return response;
};
