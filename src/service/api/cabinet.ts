import { request } from '../request';

// 获取所有库柜信息
export function fetchDevicesApi(cabinetGroupID: number, heartbeat = false) {
  return request.get<CabinetManagement.CabinetParams[]>('/api/cabinet/getAllCabinetList', {
    params: heartbeat ? { cabinetGroupID, heartbeat: 1 } : { cabinetGroupID }
  });
}

// 登录页也要能报告驱动状态。异常类型、时间和位置均由后端确定。
export function reportDeviceStatus(data: Pick<CabinetManagement.CabinetParams, 'id' | 'macAddress' | 'status'>) {
  return request.post<boolean>('/api/cabinet/reportDeviceStatus', data);
}

// 获取货柜信息（下拉选择）
// 获取货柜下拉选择数据
export const fetchCabinetSelectData = () => {
  return request.get<{
    data: CabinetManagement.CabinetSelectData[];
    message: string;
    status: number;
  }>('/api/cabinet/getSelectCabinetData');
};

// 批量添加货柜
export const batchAddCabinetInfoAPI = (data: CabinetManagement.CabinetList[]) => {
  return request.post('/api/cabinet/batchAddCabinetInfo', { cabinetList: data });
};

// 与货柜相关的硬件接口：已移除全盘/高频控制能力
