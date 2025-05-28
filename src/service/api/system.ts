import { adapter } from "~/src/utils";
import { request } from "../request";
import { adapterOfFetchExceptionRecordList } from "./system.adapter";

type responseType = { items: Array<any>, page: number, pagesize: number, total: number }

//获取系统设置列表
export const fetchSystemSettingList = () => {
  return request.get<SystemManagement.getSystemSettingList>('/api/system/getSystemSettingList');
};

//更新系统设置列表
export const updateSystemSettingList = (data:SystemManagement.getSystemSettingList) => {
  return request.post<SystemManagement.getSystemSettingList>('/api/system/updateSystemSettingList',data);
};    


//获取 接口管理列表
export const fetchInterfaceManagementList = () => {
  return request.get<SystemManagement.getInterfaceInfoList>('/api/interface/getInterfaceInfoList');
};
//接口管理-新增接口
export const addInterfaceManagementList = (data:SystemManagement.addInterfaceInfo) => {
  return request.post<SystemManagement.addInterfaceInfo>('/api/interface/addInterfaceInfo',data);
}
//编辑接口
export const editInterfaceManagementList = (data:SystemManagement.editInterfaceInfo) => {
  return request.post<SystemManagement.editInterfaceInfo>('/api/interface/updateInterfaceInfo',data);
}
//删除接口
export const deleteInterfaceManagementList = (data:SystemManagement.deleteInterfaceInfo) => {
  return request.post<SystemManagement.deleteInterfaceInfo>('/api/interface/deleteinterfaceInfoByIDs',data);
}
//启用/停用接口
export const startOrStopInterfaceManagementList = (data:SystemManagement.enableInterfaceInfo) => {
  return request.post<SystemManagement.enableInterfaceInfo>('/api/interface/enableOrDisableInterface',data);
}




//获取异常记录列表
export const fetchExceptionRecordList = async (data: SystemManagement.ExceptionRecordSearchParams) => {
  const response = await request.post<responseType>('/api/error/getExceptionRecordList', data);

  return adapter(adapterOfFetchExceptionRecordList, response);
};
