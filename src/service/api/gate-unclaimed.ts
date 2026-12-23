import { request } from '../request';

export type GateHandlingMethod = 'processed' | 'negotiateReturn' | 'thisTimeAllowed' | 'ignored';
export type GateHandleStatus = 'pending' | 'handled';

export interface GateUnclaimedRecord {
  id: number;
  eventId: string;
  deviceId: string;
  batchId: number;
  rfid: string;
  name: string;
  code: string;
  spec: string;
  manufacturer: string;
  unit: string;
  batch: string;
  detectedAt: string;
  detectedTs: number;
  silentRecordOnly: boolean;
  batchInStockCount: number;
  cooldownSuppressedCount: number;
  detailJson: string;
  handlingMethod: GateHandlingMethod | null;
  handlerId: number | null;
  handlerName: string | null;
  handleRemark: string | null;
  handledAt: string | null;
  createdAt: string;
}

export interface GateUnclaimedQueryParams {
  page: number;
  pagesize: number;
  handleStatus?: GateHandleStatus | null;
  handlingMethod?: GateHandlingMethod | null;
  rfid?: string | null;
  consumable?: string | null;
  deviceId?: string | null;
  batchId?: number | null;
  silentRecordOnly?: boolean | null;
  date?: [string, string];
}

export interface GateUnclaimedPage {
  page: number;
  pagesize: number;
  total: number;
  items: GateUnclaimedRecord[];
}

export interface GateUnclaimedHandlePayload {
  ids: number[];
  handlingMethod: GateHandlingMethod;
  handleRemark?: string;
}

export interface GateUnclaimedHandleResult {
  updated: number;
  handlerId: number;
  handlerName: string;
  handledAt: string;
}

export const GATE_HANDLING_OPTIONS: { label: string; value: GateHandlingMethod }[] = [
  { label: '已处理', value: 'processed' },
  { label: '协商退回', value: 'negotiateReturn' },
  { label: '本次允许', value: 'thisTimeAllowed' },
  { label: '忽略（误报）', value: 'ignored' }
];

export const GATE_HANDLING_LABEL_MAP: Record<GateHandlingMethod, string> = {
  processed: '已处理',
  negotiateReturn: '协商退回',
  thisTimeAllowed: '本次允许',
  ignored: '忽略（误报）'
};

interface ApiEnvelope<T> {
  status: number;
  message: string;
  data: T;
}

function unwrapEnvelope<T>(response: any): T {
  if (response?.error) {
    throw new Error(response.error.message || '请求失败');
  }
  const envelope = response?.data as ApiEnvelope<T> | undefined;
  if (!envelope || typeof envelope !== 'object' || typeof envelope.status !== 'number') {
    throw new Error('接口响应格式异常');
  }
  if (envelope.status !== 200) {
    throw new Error(envelope.message || `请求失败 (${envelope.status})`);
  }
  return envelope.data;
}

export async function fetchGateUnclaimedRecords(params: GateUnclaimedQueryParams): Promise<GateUnclaimedPage> {
  const payload: Record<string, any> = {
    page: params.page,
    pagesize: params.pagesize
  };
  if (params.handleStatus) payload.handleStatus = params.handleStatus;
  if (params.handlingMethod) payload.handlingMethod = params.handlingMethod;
  if (params.rfid?.trim()) payload.rfid = params.rfid.trim();
  if (params.consumable?.trim()) payload.consumable = params.consumable.trim();
  if (params.deviceId?.trim()) payload.deviceId = params.deviceId.trim();
  if (params.batchId !== null && params.batchId !== undefined) payload.batchId = params.batchId;
  if (typeof params.silentRecordOnly === 'boolean') payload.silentRecordOnly = params.silentRecordOnly;
  if (params.date) payload.date = params.date;

  const response = await request.post<ApiEnvelope<GateUnclaimedPage>>('/api/record/getGateUnclaimedRecords', payload);
  const data = unwrapEnvelope<GateUnclaimedPage>(response);
  if (!data || !Array.isArray(data.items) || typeof data.total !== 'number') {
    throw new Error('通道门未取用记录数据格式异常');
  }
  return data;
}

export async function handleGateUnclaimedRecords(
  payload: GateUnclaimedHandlePayload
): Promise<GateUnclaimedHandleResult> {
  const response = await request.post<ApiEnvelope<GateUnclaimedHandleResult>>(
    '/api/overtake/handleGateUnclaimed',
    payload
  );
  return unwrapEnvelope<GateUnclaimedHandleResult>(response);
}

export function exportGateUnclaimedCsv(rows: GateUnclaimedRecord[]): void {
  const headers = [
    '序号',
    '检测时间',
    '通道门',
    '批次ID',
    '唯一码',
    '耗材子编码',
    '耗材名称',
    '规格型号',
    '批号',
    '单位',
    '生产厂家',
    '静默记录',
    '本批在库数',
    '冷却抑制数',
    '处理状态',
    '处理方式',
    '处理人',
    '处理时间',
    '处理备注',
    '上报时间'
  ];

  const escapeCell = (val: unknown, forceText = false) => {
    const s = val == null ? '' : String(val);
    if (forceText && s) return `"\t${s.replace(/"/g, '""')}"`;
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };

  const rfidColIndex = 4;
  const body = rows.map((item, idx) => [
    idx + 1,
    item.detectedAt,
    item.deviceId,
    item.batchId,
    item.rfid,
    item.code,
    item.name,
    item.spec,
    item.batch,
    item.unit,
    item.manufacturer,
    item.silentRecordOnly ? '是' : '否',
    item.batchInStockCount,
    item.cooldownSuppressedCount,
    item.handlingMethod ? '已处理' : '待处理',
    item.handlingMethod ? GATE_HANDLING_LABEL_MAP[item.handlingMethod] : '',
    item.handlerName ?? '',
    item.handledAt ?? '',
    item.handleRemark ?? '',
    item.createdAt
  ]);

  const csvLines = [headers, ...body].map(cols =>
    cols.map((cell, idx) => escapeCell(cell, idx === rfidColIndex)).join(',')
  );
  const blob = new Blob([`\uFEFF${csvLines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const now = new Date();
  const pad = (n: number) => (n < 10 ? `0${n}` : String(n));
  const filename = `通道门未取用记录_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.csv`;

  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }, 100);
}
