/** 待上架单据移除相关类型定义 */
declare namespace WarehousingExclusion {
  /** 移除维度类型 */
  type ExclusionType = 'order' | 'code' | 'rfid';

  /** 移除请求参数 */
  interface ExcludeRequest {
    /** 移除维度 */
    exclusionType: ExclusionType;
    /** 订单号（必填） */
    orderNo: string;
    /** 耗材子码列表（按code移除时） */
    codeList?: string[];
    /** 唯一码列表（按rfid移除时） */
    rfidList?: string[];
    /** 移除原因 */
    reason?: string;
    /** 操作人ID */
    userID: number;
  }

  /** 恢复请求参数 */
  interface RestoreRequest {
    /** 移除记录ID列表 */
    idList: number[];
    /** 操作人ID */
    userID: number;
  }

  /** 查询请求参数 */
  interface QueryRequest {
    /** 订单号（模糊搜索） */
    orderNo?: string;
    /** 耗材子码 */
    code?: string;
    /** 唯一码 */
    rfid?: string;
    /** 移除维度 */
    exclusionType?: ExclusionType;
    /** 是否已恢复 */
    isRestored?: boolean;
    /** 时间范围 */
    date?: [string, string];
    /** 当前页码 */
    page: number;
    /** 分页大小 */
    pagesize: number;
  }

  /** 移除记录项 */
  interface ExclusionRecord {
    /** 记录ID */
    id: number;
    /** 订单号 */
    orderNo: string;
    /** 耗材子码 */
    code: string | null;
    /** 唯一码 */
    rfid: string | null;
    /** 移除维度 */
    exclusionType: ExclusionType;
    /** 移除原因 */
    reason: string | null;
    /** 操作人ID */
    operatorId: number;
    /** 操作人姓名 */
    operatorName?: string;
    /** 是否已恢复 */
    isRestored: boolean;
    /** 恢复时间 */
    restoredAt: string | null;
    /** 恢复操作人ID */
    restoredBy: number | null;
    /** 恢复操作人姓名 */
    restoredByName?: string;
    /** 创建时间 */
    createdAt: string;
    /** 更新时间 */
    updatedAt: string;
  }

  /** 查询响应 */
  interface QueryResponse {
    /** 记录列表 */
    items: ExclusionRecord[];
    /** 当前页码 */
    page: number;
    /** 分页大小 */
    pagesize: number;
    /** 总条数 */
    total: number;
  }
}
