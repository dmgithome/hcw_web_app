import { adapter } from "~/src/utils";
import { request } from "../request";
import { adapterOfFetchOutboundRecordDetail, adapterOfFetchOutboundRecordList } from "./record.adapter";
import { adapterOfFetchInboundRecordList, adapterOfFetchInboundRecordDetail } from "./record.adapter";
import { adapterOfFetchInboundOrReturnOrderRecordList, adapterOfFetchInboundOrReturnOrderRecordDetail } from "./record.adapter";

/** 
 * 操作类型
 */ 
export enum Type {
  Return = "return",
  Take = "take",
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
    const response = await request.post<RecordManagement.InboundOrOutboundTableColumn>('/api/record/getOutboundRecordList', data);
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
  const response = await request.get<RecordManagement.InboundOrOutboundRecordDetailTableColumn>('/api/record/getOutBoundRecordDetail', { params });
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
      const response = await request.post<RecordManagement.InboundOrOutboundTableColumn>('/api/record/getInboundRecordList', data);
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
    const response = await request.get<RecordManagement.InboundOrOutboundRecordDetailTableColumn>('/api/record/getInBoundRecordDetail', { params });
    return adapter(adapterOfFetchInboundRecordDetail, response);
  };


  export enum OperationType {
    Inbound = "inbound",
    Return = "return",
}

  /** 
 * 入库/退库记录查询请求参数
 */ 
export interface InboundOrReturnOrderRecordRequest extends RecordManagement.InboundOrReturnRecordSearchParams {
    [property: string]: any;
  }
  
  /**
   * 查询入库/退库记录列表（分页）
   * @param data 查询参数
   * @returns 处理后的响应数据
   */
  export const fetchInboundOrReturnOrderRecordList = async (data: InboundOrReturnOrderRecordRequest) => {
      const response = await request.post<RecordManagement.InboundOrReturnRecordTableColumn>('/api/stock/getInboundOrReturnOrder', data);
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
    const response = await request.get<RecordManagement.InboundOrReturnOrderDetailTableColumn>('/api/stock/getInboundOrReturnOrderDetailByID', { params });
    return adapter(adapterOfFetchInboundOrReturnOrderRecordDetail, response);
  };