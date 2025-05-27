import { adapter } from "~/src/utils";
import { request } from "../request";
import { adapterOfFetchOutboundRecordDetail, adapterOfFetchOutboundRecordList, adapterOfFetchInboundRecordList, adapterOfFetchInboundRecordDetail } from "./record.adapter";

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
   * 查询取用记录详情
   * @param params 查询参数
   * @returns 处理后的响应数据
   */
  export const fetchInboundRecordDetail = async (params: InboundRecordDetailRequest) => {
    const response = await request.get<RecordManagement.InboundOrOutboundRecordDetailTableColumn>('/api/record/getInBoundRecordDetail', { params });
    return adapter(adapterOfFetchInboundRecordDetail, response);
  };