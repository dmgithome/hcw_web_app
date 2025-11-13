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
  adapterOfFetchCallInventoryErrorHandleRecordList,
  adapterOfFetchTakeOrReturnConfirmRecordList,
  adapterOfFetchTakeOrReturnConfirmRecordDetail,
  adapterOfFetchPreviousDateTakeAndReturnList
} from './record.adapter';
import { adapterOfFetchStockMovementList } from './record.adapter';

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

/**
 * 出入台账（按 RFID + 时间范围）查询请求参数
 */
export interface StockMovementLedgerRequest {
  rfid: string;
  startTime?: string; // 可选：未传时服务端默认最近7天
  endTime?: string; // 可选：未传时服务端默认最近7天
  status?: string; // 可选：按 status_to 过滤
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

/**
 * 查询盘点异常处理记录列表（分页）
 * @param data 查询参数
 * @returns 处理后的响应数据
 */

export interface CallInventoryErrorHandleRecordRequest
  extends RecordManagement.callInventoryErrorHandleRecordSearchParams {
  [property: string]: any;
}

/**
 * 查询盘点异常处理记录列表（分页）
 * @param data 查询参数
 * @returns 处理后的响应数据
 */
export const fetchCallInventoryErrorHandleRecordList = async (data: CallInventoryErrorHandleRecordRequest) => {
  const response = await request.post<RecordManagement.callInventoryErrorHandleRecordSearchParams>(
    '/api/record/getCallInventoryErrorHandle',
    data
  );
  return adapter(adapterOfFetchCallInventoryErrorHandleRecordList, response);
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
  p0?: {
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
