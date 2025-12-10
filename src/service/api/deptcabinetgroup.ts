import { request } from '../request';

// // 获取科室信息√
// export const getDepartmentInfo = () => {
//   return request.get<DeptCabinetGroup.DeptInfo>('/api/cabinet/getDepartmentInfo');
// };

// 获取货柜组和科室信息
export const getCabinetGroupAndDepartment = () => {
  return request.get<DeptCabinetGroup.DeptCabinetGroupData>('/api/cabinet/getCabinetGroupAndDepartment');
};

// 从 localStorage 读取后端服务器地址并提取IP
function getBackendIp(): string {
  try {
    const settings = localStorage.getItem('systemSettings');
    if (settings) {
      const { serverAddress } = JSON.parse(settings);
      if (serverAddress) {
        const match = serverAddress.match(/https?:\/\/([^:/]+)/);
        if (match) return match[1];
      }
    }
  } catch (e) {
    console.warn('读取后端IP失败', e);
  }
  return '127.0.0.1';
}

// 修改货柜组和科室信息
export const updateCabinetGroup = (data: DeptCabinetGroup.UpdateCabinetGroupParams) => {
  const sdIp = getBackendIp();
  return request.post<DeptCabinetGroup.UpdateCabinetGroupResponse>('/api/cabinet/updateCabinetGroup', { ...data, sdIp });
};

// (spd)获取仓库列表√
export const getAllRepositoryTree = () => {
  return request.get<DeptCabinetGroup.WarehouseList>('/api/spd/getAllRepositoryTree');
};

// 根据货柜ID修改货柜信息
export const updateCabinetInfoByID = (data: DeptCabinetGroup.EditCabinetInfoParams) => {
  return request.post<DeptCabinetGroup.EditCabinetInfoParams>('/api/cabinet/updateCabinetInfoByID', data);
};

// 根据货柜ID删除货柜信息
export const deleteCabinetByID = (params: DeptCabinetGroup.DeleteCabinetInfoParams) => {
  return request.get<DeptCabinetGroup.Response>('/api/cabinet/deleteCabinetByID', { params });
};

// 设置为主柜
export const setAsMainCabinet = (params: DeptCabinetGroup.SetMainCabinetParams) => {
  return request.get<DeptCabinetGroup.Response>('/api/cabinet/setAsMainCabinet', { params });
};

// 解除绑定SPD仓库
// 参数rpId：仓库ID（后端接口用rpId作为sdCode）
export const unbindSpdWarehouse = (rpId: string) => {
  return request.post<{ status: number; message?: string; data?: any }>('/api/spd/unbindRepository', { sdCode: rpId });
};

// 获取货柜组列表（支持多条记录）
export const getCabinetGroupList = () => {
  return request.get<DeptCabinetGroup.CabinetGroupListResponse>('/api/cabinet/getCabinetGroupInfo');
};

// 创建货柜组
export const createCabinetGroup = (data: DeptCabinetGroup.CreateCabinetGroupParams) => {
  return request.post<DeptCabinetGroup.CabinetGroupResponse>('/api/cabinet/createCabinetGroup', data);
};

// 删除货柜组
export const deleteCabinetGroup = (id: number) => {
  return request.get<DeptCabinetGroup.Response>('/api/cabinet/deleteCabinetGroup', { params: { id } });
};

// 强制解绑SPD仓库（不依赖本地绑定记录）
// 用于处理本地数据还原后，SPD系统仍保持绑定状态的情况
export const forceUnbindSpdWarehouse = (rpId: string) => {
  return request.post<{ status: number; message?: string; data?: any }>('/api/spd/forceUnbindRepository', { rpId });
};
