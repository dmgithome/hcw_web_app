import { request } from '../request';

// // 获取科室信息√
// export const getDepartmentInfo = () => {
//   return request.get<DeptCabinetGroup.DeptInfo>('/api/cabinet/getDepartmentInfo');
// };

// 获取货柜组和科室信息
export const getCabinetGroupAndDepartment = () => {
  return request.get<DeptCabinetGroup.DeptCabinetGroupData>('/api/cabinet/getCabinetGroupAndDepartment');
};

// 修改货柜组和科室信息
export const updateCabinetGroup = (data: DeptCabinetGroup.UpdateCabinetGroupParams) => {
  return request.post<DeptCabinetGroup.UpdateCabinetGroupResponse>('/api/cabinet/updateCabinetGroup', data);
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

// 解除绑定SPD仓库（走服务端转发，遵循现有SPD分组风格）
export const unbindSpdWarehouse = (sdCode: string) => {
  // 与 getAllRepositoryTree 同一分组：/api/spd/*
  return request.post<{ status: number; message?: string; data?: any }>(
    '/api/spd/unbindRepository',
    { sdCode }
  );
};
