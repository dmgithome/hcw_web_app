import { getServiceEnvConfig } from '~/.env-config';
import { createAmisRequest, createRequest } from './request';

const { proxyPattern, url } = getServiceEnvConfig(import.meta.env);
const isAndroidBuild = import.meta.env.MODE === 'android' || import.meta.env.VITE_SERVICE_ENV === 'android';

/**
 * 判断是否应该使用代理
 */
function shouldUseProxy(): boolean {
  // Android 构建禁止使用代理前缀，必须直连后端（Capacitor 原生请求要求绝对 URL）
  if (isAndroidBuild) return false;
  return import.meta.env.VITE_HTTP_PROXY === 'Y';
}

function computeBaseURL(custom?: string): string {
  if (custom && custom.trim()) return custom.trim();
  if (isAndroidBuild) return url;
  return shouldUseProxy() ? proxyPattern : url;
}

// 创建请求实例
export const request = createRequest({
  baseURL: computeBaseURL()
});

export const requestAmis = createAmisRequest({
  baseURL: computeBaseURL()
});

export const mockRequest = createRequest({ baseURL: '/mock' });

// 存储请求实例，用于动态更新baseURL
let requestInstance: any = null;
let requestAmisInstance: any = null;

/**
 * 更新请求实例的baseURL（保留用于特殊情况）
 */
export function updateRequestBaseURL(newBaseURL?: string) {
  const baseURL = computeBaseURL(newBaseURL);

  // 重新创建请求实例
  requestInstance = createRequest({
    baseURL
  });

  requestAmisInstance = createAmisRequest({
    baseURL
  });

  // 更新导出的请求对象
  Object.assign(request, requestInstance);
  Object.assign(requestAmis, requestAmisInstance);

  // 基址已更新，Android 下为绝对地址
}
