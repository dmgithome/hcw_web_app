import { getServiceEnvConfig } from '~/.env-config';
import { createAmisRequest, createRequest } from './request';

const { proxyPattern, url } = getServiceEnvConfig(import.meta.env);

/**
 * 判断是否应该使用代理
 */
function shouldUseProxy(): boolean {
  const isHttpProxy = import.meta.env.VITE_HTTP_PROXY === 'Y';
  if (isHttpProxy) {
    console.log('使用代理模式:', proxyPattern, '->', url);
    return true;
  }
  console.log('使用直接连接模式:', url);
  return false;
}

// 创建请求实例
export const request = createRequest({
  baseURL: shouldUseProxy() ? proxyPattern : url
});

export const requestAmis = createAmisRequest({
  baseURL: shouldUseProxy() ? proxyPattern : url
});

export const mockRequest = createRequest({ baseURL: '/mock' });

// 存储请求实例，用于动态更新baseURL
let requestInstance: any = null;
let requestAmisInstance: any = null;

/**
 * 更新请求实例的baseURL（保留用于特殊情况）
 */
export function updateRequestBaseURL(newBaseURL?: string) {
  const baseURL = newBaseURL || (shouldUseProxy() ? proxyPattern : url);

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

  console.log('已更新请求baseURL为:', baseURL);
}
