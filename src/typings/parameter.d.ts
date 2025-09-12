// 系统设置-参数配置
declare namespace Parameter {
  // 耗材库存预警设置
  export interface ConsumableWarningSettingParams {
    page?: number; // 当前页码
    pagesize?: number; // 分页大小
  }
  // 耗材库存预警设置响应信息
  export interface ConsumableWarningSettingList {
    brand: string; // 品牌
    code: string; // 耗材子编码
    id: number;
    manufacturer: string; // 生产厂家
    maxStockQuantity: number | null; // 最大库存数量
    name: string; // 耗材名称
    participateInApplication: boolean; // 是否参与自动申领，true- 参与自动申领，false-不参与
    quantityReplenishment: number | null; // 定量补货数量
    reorderPointQuantity: number | null; // 再订货点数量
    safeStockQuantity: number | null; // 安全库存数量
    sellPkgSpec: string; // 销售包装规格
    sellPkgUnit: string; // 销售包装单位
    sellPkgUnitNum: number; // 销售包装含量
    spec: string; // 规格型号
    status: Status; // 申领状态，unapplied-缺货未申领；applied-缺货已申领；normal - 库存正常
    unit: string; // 单位
  }

  /**
   * 申领状态，unapplied-缺货未申领；applied-缺货已申领；normal - 库存正常
   */
  export enum Status {
    Applied = 'applied',
    Normal = 'normal',
    Unapplied = 'unapplied'
  }

  // 从本地耗材字典导入耗材信息
  export interface ImportLocalConsumableDictionaryParams {
    /**
     * expire- 效期预警表；stock - 库存预警表
     */
    targetModel?: string;
  }
  export enum TargetModel {
    Expire = 'expire',
    Stock = 'stock'
  }
  export interface Response {
    data: null | string;
    message: string;
    /**
     * 请求状态，200表示请求响应正常；404: 资源不存在；401: 用户未登录或token失效；403: 用户已登录但没有权限
     */
    status: number;
  }
  // 添加库存预警耗材参数
  export interface AddConsumableWarningSettingParams {
    brand: string; // 品牌
    code: string; // 耗材子编码
    manufacturer: string; // 生产厂家
    name: string; // 耗材名称
    sellPkgSpec: string; // 销售包装规格
    sellPkgUnit: string; // 销售包装单位
    sellPkgUnitNum: number; // 销售包装含量
    spec: string; // 规格型号
    unit: string; // 单位
  }
  // 设置或批量设置耗材库存预警值参数
  export interface SetConsumableWarningValueParams {
    code: string; // 耗材子编码
    id: number;
    maxStockQuantity: number | null; // 最大库存数量
    participateInApplication: boolean; // 是否参与自动申领，true- 参与自动申领，false-不参与
    quantityReplenishment: number | null; // 定量补货数量
    reorderPointQuantity: number | null; // 再订货点数量
    safeStockQuantity: number | null; // 安全库存数量
  }
  // 根据ID删除耗材库存预警值参数
  export interface DeleteConsumableWarningValueParams {
    ID: number; // 目标ID
  }
  // 根据ID批量删除库存预警值参数
  export interface BatchDeleteConsumableWarningValueParams {
    IDList: number[]; // 目标ID
  }
}
