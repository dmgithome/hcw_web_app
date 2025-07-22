import { adapter } from "~/src/utils";
import { request } from "../request";
import { adapterOfFetchExpiryWarningList } from "./warning.adapter";
import { adapterOfFetchTimeoutUnreturnedConsumables } from "./warning.adapter";
import { adapterOfFetchInventoryWarningList } from "./warning.adapter";
import { adapterOfFetchOvertakeList, adapterOfFetchOvertakeListHandle } from "./warning.adapter";




/** 
 * 操作类型
 */ 
export enum Type {
  Return = "return",
  Take = "take",
  Auto = "auto",
  Manual = "manual",
}

/** 
 * 耗材效期预警列表查询请求参数
 */ 
export interface ExpiryWarningListRequest extends WarningManagement.ExpiryWarningListSearchParams {
  [property: string]: any;
}

/**
 * 耗材效期预警列表（分页）
 * @param data 查询参数
 * @returns 处理后的响应数据
 */
export const fetchExpiryWarningList = async (data: ExpiryWarningListRequest) => {
// 由于 ExpiryWarningListRequest 与 AxiosRequestConfig<any> 不具有相同属性，将 data 作为 params 传递
const response = await request.get<WarningManagement.ExpiryWarningListResponse>('/api/expire/getExpiryWarningList', { params: data });
  return adapter(adapterOfFetchExpiryWarningList, response);
};






/** 
 * 取用未归还预警查询请求参数
 */ 
export interface TimeoutUnreturnedConsumablesRequest extends WarningManagement.TimeoutUnreturnedConsumablesSearchParams {
    [property: string]: any;
  }
  
  /**
   * 取用未归还预警列表（分页）
   * @param data 查询参数
   * @returns 处理后的响应数据
   */
  export const fetchTimeoutUnreturnedConsumables = async (data: TimeoutUnreturnedConsumablesRequest) => {
      const response = await request.post<WarningManagement.TimeoutUnreturnedConsumablesResponse>('/api/unreturn/getTimeoutUnreturnedConsumables', data);
    return adapter(adapterOfFetchTimeoutUnreturnedConsumables, response);
  };
  
  
 
/** 
 * 库存预警查询请求参数
 */ 
export interface InventoryWarningListRequest extends WarningManagement.InventoryWarningListSearchParams {
    [property: string]: any;
  }
  
  /**
   * 查询库存预警列表（分页）
   * @param data 查询参数
   * @returns 处理后的响应数据
   */
  export const fetchInventoryWarningList = async (data: InventoryWarningListRequest) => {
      const response = await request.get<WarningManagement.InventoryWarningListResponse>('/api/stock/getInventoryWarningList', { params: data });
    return adapter(adapterOfFetchInventoryWarningList, response);
  };
  
  
/** 
 * 越权取用预警查询请求参数
 */ 
export interface OvertakeListRequest extends WarningManagement.OvertakeListSearchParams {
  [property: string]: any;
}

/**
 * 越权取用预警列表（分页）
 * @param data 查询参数
 * @returns 处理后的响应数据
 */
export const fetchOvertakeList = async (data: OvertakeListRequest) => {
    const response = await request.get<WarningManagement.OvertakeListSearchParams>('/api/overtake/getOvertakeList', { params: data });
  return adapter(adapterOfFetchOvertakeList, response);
};

/** 
 * 越权取用处理提交请求参数
 */ 
export interface OvertakeListHandleRequest extends WarningManagement.OvertakeListHandleParams {
  [property: string]: any;
}

/**
 * 越权取用处理提交
 * @param data 查询参数
 * @returns 处理后的响应数据
 */
export const fetchOvertakeListHandle = async (data: OvertakeListHandleRequest) => {
    const response = await request.post<WarningManagement.OvertakeListHandleParams>('/api/overtake/update',  data);
  return adapter(adapterOfFetchOvertakeListHandle, response);
};



// /api/alert/getAlertNumber 获取预警数量
export const fetchAlertNumber = async (isShowExpire:boolean,isShowInventory:boolean,isShowOverTake:boolean,isShowOverTime:boolean) => {
  const response = await request.get('/api/alert/getAlertNumber', { params: { isShowExpire,isShowInventory,isShowOverTake,isShowOverTime } });
  return response
}