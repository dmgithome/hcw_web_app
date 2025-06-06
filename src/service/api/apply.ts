import { adapter } from "~/src/utils";
import { request } from "../request";
import { adapterOfFetchInventoryConsumables } from "./apply.adapter";



/**
 * 获取库存缺货未申领耗材列表（不分页）
 * @param data 查询参数
 * @returns 处理后的响应数据
 */
export const fetchInventoryConsumables = async () => {
    const response = await request.get<{
      data: CabinetManagement.getInventoryConsumablesTableColumn[];
    }>('/api/apply/getInventoryConsumables');
  return adapter(adapterOfFetchInventoryConsumables, response);
};

/**
 * 创建申领单
 * @param data 申领单数据
 * @returns 处理后的响应数据
 */
export const createApplyOrder = async (data: CabinetManagement.CreateApplyOrderRequest) => {
  const response = await request.post<CabinetManagement.Response>('/api/apply/createApplyOrder', data);
  return response;
};



