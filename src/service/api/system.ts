import { adapter } from '~/src/utils';
import { request } from '../request';
import {
  adapterOfFetchExceptionRecordList,
  adapterOfFetchUserInfoList,
  adapterOfFetchAutoApplyRule
} from './system.adapter';
import {
  adapterOfFetchBusinessSetting,
  mapBusinessSettingForUpdate,
  type BusinessSettingsUI
} from './system.adapter';

type responseType = { items: Array<any>; page: number; pagesize: number; total: number };

// 库柜设置
// 获取业务设置列表
export const fetchBusinessSettingList = () => {
  return request.get<CabinetManagement.BusinessManagement>('/api/system/getBusinessSettingList');
};

// 更新业务设置列表
export const updateBusinessSettingList = (data: CabinetManagement.BusinessManagement) => {
  return request.post<CabinetManagement.BusinessManagement>('/api/system/updateBusinessSettingList', data);
};

/**
 * UI 友好的业务设置获取：包含 menuMode 字段
 */
export const fetchBusinessSettingListUI = async () => {
  const res = await request.get<CabinetManagement.BusinessManagement>('/api/system/getBusinessSettingList');
  if ((res as any).error) return res as Service.RequestResult<BusinessSettingsUI | null>;
  const mapped = adapterOfFetchBusinessSetting((res as any).data ?? null);
  return { ...(res as any), data: mapped } as Service.RequestResult<BusinessSettingsUI | null>;
};

/**
 * UI 友好的业务设置更新：接受含 menuMode 的 UI 模型
 */
export const updateBusinessSettingListUI = async (data: BusinessSettingsUI) => {
  const payload = mapBusinessSettingForUpdate(data);
  return request.post<CabinetManagement.BusinessManagement>('/api/system/updateBusinessSettingList', payload);
};

// 获取系统设置列表
export const fetchSystemSettingList = () => {
  return request.get<SystemManagement.getSystemSettingList>('/api/system/getSystemSettingList');
};

// 更新系统设置列表
export const updateSystemSettingList = (data: SystemManagement.getSystemSettingList) => {
  return request.post<SystemManagement.getSystemSettingList>('/api/system/updateSystemSettingList', data);
};

// 视图获取开启时间（统一起始时间）
export const getViewFetchBeginTime = () => {
  return request.get<{ value: string }>('/api/system/getViewFetchBeginTime');
};
export const setViewFetchBeginTime = (data: { value?: string; enabled: boolean }) => {
  return request.post<{ value: string }>('/api/system/setViewFetchBeginTime', data);
};

// 视图游标查询
export const getViewCursors = () => {
  return request.get<{ beginTime: string; pending: string; return: string; consume: string }>(
    '/api/system/getViewCursors'
  );
};

// 手动触发一次视图拉取
export const triggerViewFetch = (data: { types?: Array<'pending' | 'return' | 'consume'>; from?: string }) => {
  return request.post<{
    queryBegin: Record<string, string>;
    items: {
      pending?: { count: number; list: any[]; error?: string };
      return?: { count: number; list: any[]; error?: string };
      consume?: { count: number; list: any[]; handled?: number; error?: string };
    };
  }>('/api/system/triggerViewFetch', data);
};

// 获取 接口管理列表
export const fetchInterfaceManagementList = () => {
  return request.get<SystemManagement.getInterfaceInfoList>('/api/interface/getInterfaceInfoList');
};
// 接口管理-新增接口
export const addInterfaceManagementList = (data: SystemManagement.addInterfaceInfo) => {
  return request.post<SystemManagement.addInterfaceInfo>('/api/interface/addInterfaceInfo', data);
};
// 编辑接口
export const editInterfaceManagementList = (data: { list: SystemManagement.editInterfaceInfo[] }) => {
  return request.post<SystemManagement.editInterfaceInfo>('/api/interface/updateInterfaceInfo', data);
};
// 删除接口
export const deleteInterfaceManagementList = (data: SystemManagement.deleteInterfaceInfo) => {
  return request.post<SystemManagement.deleteInterfaceInfo>('/api/interface/deleteinterfaceInfoByIDs', data);
};
// 启用/停用接口
export const startOrStopInterfaceManagementList = (data: SystemManagement.enableInterfaceInfo) => {
  return request.post<SystemManagement.enableInterfaceInfo>('/api/interface/enableOrDisableInterface', data);
};

// 获取自动申领规则
export const fetchAutoApplyRule = async () => {
  const response = await request.get<CabinetManagement.AutoApplySetting | null>('/api/apply/getAutoRule');
  return adapter(adapterOfFetchAutoApplyRule, response);
};

// 设置自动申领规则
export const setAutoApplyRule = async (data: CabinetManagement.AutoApplySetting) => {
  return request.post<CabinetManagement.AutoApplySetting>('/api/apply/setAutoRule', data);
};
// 定义ExpiryResponseType
type ExpiryResponseType = {
  items: Array<CabinetManagement.ConsumableExpiryWarningSettingList>;
  page: number;
  pagesize: number;
  total: number;
};

// 获取效期预警值设置列表
export const getExpiryWarningSettingList = async (data: CabinetManagement.ConsumableExpiryWarningSettingParams) => {
  const response = await request.get<ExpiryResponseType>('/api/expire/getExpiryWarningSettingList', { params: data });

  return response;
};

/**
 * 耗材字典使用状态，stop-停用；enable - 使用中
 */
export enum Type {
  Enable = 'enable',
  Stop = 'stop'
}
// 添加效期预警耗材
export const addExpiryWarningConsumable = async (data: {
  list: CabinetManagement.AddConsumableExpiryWarningSettingParams[];
}) => {
  return request.post<Response>('/api/expire/addExpirationWarningConsumables', data);
};

// 更新耗材效期预警默认缺省预警时间
export const updateDefaultWarningTime = async (data: CabinetManagement.DefaultWarningTimeSettingList) => {
  return request.post<Response>('/api/system/updateDefaultWarningTime', data);
};

// 获取效期预警值设置列表
export const getDefaultWarningTime = async () => {
  const response = await request.get<CabinetManagement.DefaultWarningTimeSettingList>(
    '/api/system/getDefaultWarningTime'
  );
  return response;
};

// 根据ID删除耗材效期预警值
export const deleteExpirationWarningValueByID = async (
  data: CabinetManagement.deleteExpirationWarningValueByIDSettingParams
) => {
  return request.delete<Response>('/api/expire/deleteExpirationWarningValueByID', { params: data });
};

// 根据ID批量删除耗材效期预警值
// 接收简化的number[]数组，在函数内部包装为API要求的格式
export const batchDeleteNearExpiryWarningValue = async (idList: number[]) => {
  // 将简单的number数组包装为API要求的格式
  const requestData = {
    IDList: idList.map(id => ({ id }))
  };

  return request.post<Response>('/api/expire/batchDeleteNearExpiryWarningValue', requestData);
};

// 设置耗材效期预警值
export const setExpirationWarningValue = async (data: CabinetManagement.setExpirationWarningValueSettingParams) => {
  return request.post<Response>('/api/expire/setExpirationWarningValue', data);
};

// 获取用户角色下拉列表
export const fetchUserRoleList = () => {
  return request.get<SystemManagement.UserRoleList[]>('/api/user/getUserRoleSelectData');
};

// 获取用户科室下拉列表
export const fetchUserDepartmentList = () => {
  // 与后端当前可用路由对齐
  return request.get<SystemManagement.UserRoleList[]>('/api/user/getAllDepartmentSelectData');
};

// 新增科室（本地维护）
export const createDepartment = (data: { name: string; parent?: number; address?: string; code?: string }) => {
  // v1 admin dept add
  return request.post<{ status: number; message?: string; data?: any }>(
    '/api/v1/admin/dept/add',
    data
  );
};

// 获取用户信息列表
export const fetchUserInfoList = async (data: SystemManagement.UserInfoListParams) => {
  const response = await request.get<responseType>('/api/user/getUserList', { params: data });
  return adapter(adapterOfFetchUserInfoList, response);
};
// 新建/修改用户账号
export const addOrEditUserInfoList = (data: SystemManagement.addOrUpdateUserInfoParams) => {
  return request.post<SystemManagement.addOrUpdateUserInfoResponse>('/api/user/createUserAccount', data);
};
// 清空用户数据
export const clearUserInfo = () => {
  return request.delete<SystemManagement.ClearUserInfoResponse>('/api/user/clearUserInfo');
};
// 根据id 删除账号信息
export const deleteUserAccount = (params: SystemManagement.DeleteUserParams) => {
  return request.delete<SystemManagement.Response>('/api/user/deleteUserAccount', {
    params
  });
};
// 修改密码
export const changePassword = (data: SystemManagement.ChangePasswordParams) => {
  return request.post<SystemManagement.Response>('/api/user/changePassword', data);
};
// 重置密码
export const resetPassword = (data: SystemManagement.ResetPasswordRequest) => {
  return request.post<SystemManagement.Response>('/api/user/resetPassword', data);
};
// 获取用户数据（下拉选择）
export const fetchUserSelectData = () => {
  return request.get<{
    data: SystemManagement.UserSelectData[] | [];
    message: string;
    status: number;
  }>('/api/user/getUserSelectData');
};

// -------------------指静脉----------------------

// 硬件-获取设备连接状态 get /getDeviceStatus
export const getDeviceStatus = (ip: string) => {
  // {"Connected":false}
  return request.get<{ Connected: boolean }>(`/api/vein/getDeviceStatus?ip=${ip}`);
};

// 硬件- 取消最后一次模版注册，清除缓存
export const cancelLastRegisterApi = (params: { ip: string; value?: number }) => {
  // {"Success":false,"Message":"响应数据不完整","ConfirmCode":null}
  return request.post<{ Success: true; Message: string; ConfirmCode: string }>('/api/vein/cancelLastRegister', params);
};

// 硬件- 监测手指信息
export const detectFinger = (ip: string) => {
  // {"Success":false,"Message":"响应数据不完整","ConfirmCode":null}
  return request.get<{ Success: boolean; Message: string; ConfirmCode: number | null }>(
    `/api/vein/detectFinger?ip=${ip}`
  );
};

// 硬件-生物特征重复检测（使用1:N验证）
// 监测指纹是否已经注册
export const verifyFingerprintApi = (params: { ip: string }) => {
  // {"Success":false,"Message":"响应数据不完整","ConfirmCode":null,"MatchedId":null}
  return request.post<{ Success: boolean; Message: string; ConfirmCode: number | null; MatchedId: number | null }>(
    '/api/vein/verifyFingerprint',
    params
  );
};

// 硬件 - 调用指静脉注册接口 - 启动硬件接口
export const fingerRegisterApi = (params: { ip: string; fingerId: number; groupId: number }) => {
  // {"Success":false,"Message":"响应数据不完整","ConfirmCode":null}
  return request.post<{ Success: boolean; Message: string; ConfirmCode: number | null }>(
    '/api/vein/registerFingerprint',
    params
  );
};

// 硬件 - 指静脉删除
export const fingerDeleteApi = (ip: string, fingerId: number) => {
  // {"Success":false,"Message":"响应数据不完整","ConfirmCode":null}
  return request.get<{ Success: boolean; Message: string; ConfirmCode: number | null }>(
    `/api/vein/deleteFingerprint?ip=${ip}&fingerId=${fingerId}`
  );
};

// 保存指静脉信息到数据库 - 调用接口
export const saveFingerprintToDB = (data: { fingerID: number }) => {
  return request.post<SystemManagement.Response>('/api/vein/saveFingerprintToDB', data);
};

// 解绑指静脉信息
export const unbindFingerprint = (data: { userFID: number }) => {
  return request.post<SystemManagement.Response>('/api/vein/unbindFingerprint', data);
};
// 同步指静脉信息
export const syncFingerprint = () => {
  return request.post<SystemManagement.Response>('/api/vein/syncFingerprintFeature', {});
};

// 根据用户ID 同步该用户指静脉信息
export const syncFingerprintByUserId = (data: { userId: number }) => {
  return request.post<SystemManagement.Response>('/api/vein/syncFingerprintFeatureByUserId', data);
};

// 清空指静脉

// 获取异常记录列表
export const fetchExceptionRecordList = async (data: SystemManagement.ExceptionRecordSearchParams) => {
  const response = await request.post<responseType>('/api/error/getExceptionRecordList', data);

  return adapter(adapterOfFetchExceptionRecordList, response);
};

// 创建异常记录
// cabinetID = "", reason, status, type, position
export const addErrorLogApi = (data: {
  cabinetID: number;
  reason: string;
  status: string;
  type: string;
  position: string;
  datetime: string;
}) => {
  return request.post<SystemManagement.Response>('/api/error/addErrorLog', data);
};

// 人脸相关接口
// 注册人脸信息
export const registerFaceApi = (data: { userId: number; faceID?: number; image: any }) => {
  return request.post<SystemManagement.Response>('/api/face/registerFace', data);
};

// 开启人脸识别视频流
export const startFaceVideoStreamApi = () => {
  return request.post(`/api/face/startFaceVideoStream`);
};

// 关闭人脸识别视频流
export const stopFaceVideoStreamApi = () => {
  return request.post(`/api/face/closeVideoStream`);
};

// 根据人脸ID删除人脸信息
export const deleteFaceApi = (id: number) => {
  return request.post<SystemManagement.Response>(`/api/face/deleteFaceInfo`, { id });
};
// 根据用户ID 解绑人脸信息
export const unbindFaceInfoByUserIdApi = (userId: number) => {
  return request.post<SystemManagement.Response>(`/api/face/unbindFaceInfoByUserId`, { userId });
};

// 获取获取登录登出日志
export const getLoginLogoutLogListApi = (params: SystemManagement.LoginLogoutLogSearchParams) => {
  return request.post<SystemManagement.LoginLogoutLogResponse>('/api/log/getlog', params);
};

// 添加登录登出日志
export const addLoginLogoutLogApi = (params: SystemManagement.AddLoginLogoutLogParams) => {
  return request.post<SystemManagement.Response>('/api/log/addlog', params);
};
