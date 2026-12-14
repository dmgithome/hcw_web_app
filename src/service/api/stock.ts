import { parseInboundReceipt } from './inbound-receipt';
// adapter 已移除，暂不使用
import type {
  ApiWarehousingOrder,
  ManagementSingle,
  ManagementTakeOrReturn,
  ManagementOutbound
} from '~/src/typings/stock';
import { request } from '../request';
import { adapterOfHasOrderReturn } from './stock.adapter';

// 获取所有待入库上架列表
export const getWarehousingOrderApi = async (type: 'Get' | 'Update') => {
  const data = await request.get<Array<ApiWarehousingOrder.Datum>>(`/api/stock/getWarehousingOrder?type=${type}`);
  return data;
};

// 有单/无单上架入库api接口（通过 type 区分）
export const hasOrderInboundApi = async (params: {
  userID: number;
  type: string;
  timestamp: string;
  items: ManagementSingle.Consumable[];
  target_location_id: string; // 入库目标位置
  bindingId?: number | null; // 选中的SPD仓库（SmartCabinetBinding.id）
}) => {
  const requestId = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
  const result = await request.post('/api/stock/hasOrderInbound/v2', { ...params, request_id: requestId });
  if (result.error) throw new Error(result.error.msg || '入库未确认，请核对库存');
  return parseInboundReceipt(result, requestId, params.items.map(item => item.rfid));
};

// 根据货柜IP调用盘点接口（逐IP触发定时盘点）
export const inventoryApiByIP = async (params: { cabinetIPList: string[] }): Promise<Service.RequestResult<any>> => {
  const ips = params?.cabinetIPList?.filter(Boolean) ?? [];
  if (ips.length === 0) {
    return {
      data: null,
      error: { type: 'backend', code: 400, msg: 'cabinetIPList 不能为空' }
    };
  }

  // 并发逐个请求已存在的后端接口：GET /api/inventory/callInventory?IP=<ip>
  const results = await Promise.all(
    ips.map(IP => request.get<any>('/api/inventory/callInventory', { params: { IP } }))
  );

  const failed = results.filter(r => r && (r as Service.FailedResult).error) as Service.FailedResult[];
  if (failed.length > 0) {
    const msg = failed.map(f => (f?.error?.msg ? String(f.error.msg) : '未知错误')).join('; ');
    return { data: null, error: { type: 'backend', code: 500, msg } };
  }

  // 成功：返回每个IP的原始返回数据数组，保持调用方解构 { data, error } 习惯
  return { data: results.map((r, i) => ({ IP: ips[i], data: (r as Service.SuccessResult).data })), error: null };
};

// 获取取用归还耗材信息接口（扫码/读码）- 统一库存状态
export const getConsumeOrReturnConsumablesByBarcodeApi = async (params: { dataList: Array<string> }) => {
  return request.post<ManagementTakeOrReturn.ScanByBarcodeResponse>(
    '/api/stock/getConsumeOrReturnConsumablesByBarcode',
    params
  );
};

// 创建取用归还日志接口（统一普通模式）
export const createTakeAndReturnLogApi = async (params: {
  cabinetID: number;
  userID: number;
  userName?: any;
  openDoorTime: any;
  closeDoorTime: any;
  takeList: any;
  returnList: any;
  from_location_id?: string;
  to_location_id?: string;
}) => {
  const data = await request.post('/api/stock/createTakeAndReturnLog', params);
  return data;
};

// 根据院内码获取耗材信息（spd 接口）
export const queryStock = async (rfids: string, bindingId: number | null | undefined) => {
  const data = await request.post('/api/spd/queryStock', { rfids, bindingId });
  return data;
};

// 获取耗材屋可用的 SPD 仓库列表
export const getSpdRepositoriesApi = async () => {
  return request.get<Array<{ id: number; rpId: string; rpName: string }>>('/api/spd/repositories');
};

// 无单上架入库api接口
export type NoOrderInboundParams = {
  userID: number;
  type: string;
  items: Array<{
    cabinetID: number;
    codeList: string[];
  }>;
  target_location_id: string; // 新增
};

// 无单退库接口参数类型定义
export type NoOrderReturnParams = {
  userID: number;
  type: string;
  reason: string;
  list: {
    id: number; // 库存ID
    rfid: string; // 耗材唯一码,
    number: string;
    cabinetID: number;
  }[];
};

// 创建退库单 - 无单退库
export const createReturnOrderApi = async (params: NoOrderReturnParams) => {
  const data = await request.post<string>('/api/stock/createReturnOrder', params);
  return data;
};

// 获取退库单信息接口
export const getHasOrderReturnDetailApi = async (type?: string) => {
  const data = await request.get<ManagementOutbound.hasOrderReturnDetailResponse>(
    `/api/stock/getReturnStockOrder?type=${type}`
  );
  return adapterOfHasOrderReturn(data);
};

// 提交有单退库
export const submitHasOrderReturnApi = async (params: ManagementOutbound.HasOrderReturnParams) => {
  const data = await request.post<string>('/api/stock/hasOrderOutbound', params);
  return data;
};
