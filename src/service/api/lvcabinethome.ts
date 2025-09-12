import { request } from '../request';

// 获取低值柜首页信息
export const fetchlvCabinetHomeInfoAPI = () => {
  return request.get<CabinetHomeInfo.CabinetInfo>('/api/lv/getHomepage');
};
