import { request } from "../request";

// // 获取科室信息√
// export const getDepartmentInfo = () => {
//   return request.get<DeptCabinetGroup.DeptInfo>('/api/cabinet/getDepartmentInfo');
// };

//获取货柜组和科室信息
export const getCabinetGroupAndDepartment = () => {
  return request.get<DeptCabinetGroup.DeptCabinetGroupData>('/api/cabinet/getCabinetGroupAndDepartment');
};

//修改货柜组和科室信息
export const updateCabinetGroup = (data: DeptCabinetGroup.UpdateCabinetGroupParams) => {
  return request.post<DeptCabinetGroup.UpdateCabinetGroupResponse>('/api/cabinet/updateCabinetGroup', data);
};

// 批量添加货柜
export const batchAddCabinetInfoAPI = (data: {
  cabinetList:CabinetManagement.CabinetList
}) => {
  return request.post<{data:{count:number,data:number[]},message:string}>("/api/cabinet/batchAddCabinetInfo", data);
}




//(spd)获取仓库列表√
export const getAllRepositoryTree = () => {
  return request.get<DeptCabinetGroup.WarehouseList>('/api/spd/getAllRepositoryTree');
};


//根据货柜ID修改货柜信息
export const updateCabinetInfoByID = (data:DeptCabinetGroup.EditCabinetInfoParams) => {
    return request.post<DeptCabinetGroup.EditCabinetInfoParams>('/api/cabinet/updateCabinetInfoByID', data);
  };

  //根据货柜ID删除货柜信息
  export const deleteCabinetByID = (params: DeptCabinetGroup.DeleteCabinetInfoParams) => {
    return request.get<DeptCabinetGroup.Response>('/api/cabinet/deleteCabinetByID', { params });
};

//设置为主柜
export const setAsMainCabinet = (params: DeptCabinetGroup.SetMainCabinetParams) => {
    return request.get<DeptCabinetGroup.Response>('/api/cabinet/setAsMainCabinet', { params });
};