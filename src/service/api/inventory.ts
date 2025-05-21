
import { request } from "../request";

/*查询库存信息列表（分页）*/
/*按照耗材子编码、批号和唯一码展示*/
export const fetchInventoryList = (data: InventoryManagement.InventoryList) => {
	return request.post('/api/getInventoryInfoList', data);
  };