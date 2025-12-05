import { request } from '../request';

export interface OperatingRoomItem {
  id: number;
  name: string;
}

// 获取术间信息列表（耗材屋）
export const fetchOperatingRoomList = () => {
  return request.get<Service.RequestResult<OperatingRoomItem[]>>('/api/surgery/getOperatingRoomList');
};
