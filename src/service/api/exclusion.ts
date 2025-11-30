import { adapter } from '@/utils';
import { request } from '../request';

/** 移除待上架单据/明细 */
export const excludeWarehousingOrderApi = async (params: WarehousingExclusion.ExcludeRequest) => {
  const data = await request.post<string>('/api/stock/excludeWarehousingOrder', params);
  return data;
};

/** 恢复已移除的记录 */
export const restoreWarehousingOrderApi = async (params: WarehousingExclusion.RestoreRequest) => {
  const data = await request.post<string>('/api/stock/restoreWarehousingOrder', params);
  return data;
};

/** 查询移除记录列表（分页） */
export const getExclusionRecordsApi = async (params: WarehousingExclusion.QueryRequest) => {
  const response = await request.post<WarehousingExclusion.QueryResponse>('/api/stock/getExclusionRecords', params);
  return adapter(adapterOfExclusionRecords, response);
};

/** 移除记录列表适配器 */
function adapterOfExclusionRecords(data: any) {
  if (!data) {
    return {
      items: [],
      page: 1,
      pagesize: 10,
      total: 0
    };
  }

  const { items = [], page = 1, pagesize = 10, total = 0 } = data;

  return {
    items: items.map((item: any, index: number) => ({
      ...item,
      index: (page - 1) * pagesize + index + 1,
      key: item.id
    })),
    page,
    pagesize,
    total
  };
}
