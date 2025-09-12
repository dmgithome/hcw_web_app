import { adapter } from '~/src/utils';
import { request } from '../request';
import { adapterOfFetchInventoryList } from './inventory.adapter';

type responseType = { items: Array<any>; page: number; pagesize: number; total: number };

/* 查询库存信息列表（分页） */
/* 按照耗材子编码、批号和唯一码展示 */
export const fetchInventoryList = async (data: InventoryManagement.InventorySearchParams) => {
  const response = await request.post<responseType>('/api/stock/getInventoryInfoList', data);

  return adapter(adapterOfFetchInventoryList, response);
};
