import type { ApiAuth, ApiRoute } from '~/src/typings/api';
import { mockRequest, request } from '../request';

/**
 * 获取验证码
 * @param phone - 手机号
 * @returns - 返回boolean值表示是否发送成功
 */
export function fetchSmsCode(phone: string) {
  return mockRequest.post<boolean>('/getSmsCode', { phone });
}

/**
 * 登录
 * @param faceServiceUrl - 人脸识别服务地址
 * @param img - 密码
 */
export function fetchLoginByFace(faceServiceUrl: string, faceImg: string) {
  const rep = request.post<ApiAuth.Token>('/api/face-detection/soy-login-by-image', {
    baseUrl: faceServiceUrl,
    img: faceImg
  });

  // console.log("request.post<ApiAuth.Token>('/api/face-detection/soy-login-by-image返回：",rep);
  return rep;
}
/**
 * 登录
 * @param userName - 用户名
 * @param password - 密码
 */
export function fetchLogin(userName: string, password: string) {
  const rep = request.post<ApiAuth.Token>('/api/v1/amis/login', {
    userName,
    password
  });
  return rep;
}
/** 获取用户信息 */
export function fetchUserInfo() {
  // 与后端 DSL 对齐：apis/v1/amis.http.yao 定义 /api/v1/amis/user_info
  return request.get<ApiAuth.UserInfo>('/api/v1/amis/user_info');
}

/**
 * 获取用户路由数据
 * @param userId - 用户id
 * @description 后端根据用户id查询到对应的角色类型，并将路由筛选出对应角色的路由数据返回前端
 */
export function fetchUserRoutes(userId: string) {
  return request.post<ApiRoute.Route>('/api/v1/admin/user/menu_admin', {
    userId
  });
}

/**
 * 刷新token
 * @param refreshToken
 */
export function fetchUpdateToken(refreshToken: string) {
  return mockRequest.post<ApiAuth.Token>('/updateToken', { refreshToken });
}

// export function faceLogin(image: string) {
// 	return request.post("/api/face-login", { image });
// }
/**
 * 指静脉登录
 * @param params - 指静脉
 */
export function fingerLogin(params: { userFID: number }) {
  return request.post<ApiAuth.Token>('/api/vein/loginByVein', params);
}

// nfc登录
export function nfcLogin(params: { IP: string; cardNumber: string }) {
  return request.post<ApiAuth.Token>('/api/nfc/loginByNFC', params);
}

// nfc 注册
export function nfcRegister(params: { id?: number; cardNumber: string; userId: number }) {
  return request.post('/api/nfc/registerNFC', params);
}

// nfc 注销
// @param targetUserId 用户id
export function nfcLogout(params: { targetUserId: number }) {
  return request.delete(`/api/nfc/unbindNFC?targetUserId=${params.targetUserId}`);
}

// 人脸登录
export function faceLogin(params: { image: string }) {
  return request.post<ApiAuth.Token>('/api/face/faceLogin', params);
}

// 判断是否是当天第一个登录的人
export function isFirstLogin() {
  return request.get<{ isFirstLogin: boolean }>('/api/user/isFirstLogin');
}

// /api/user/setLastLoginDate 设置登录最时间
export function setLastLoginDate() {
  return request.get('/api/user/setLastLoginDate');
}
