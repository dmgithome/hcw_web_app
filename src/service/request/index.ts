import type { AxiosRequestConfig } from 'axios';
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
  if (custom && custom.trim()) {
    return custom.trim();
  }

  if (!isAndroidBuild && shouldUseProxy()) {
    return proxyPattern;
  }

  return url;
}

// 创建可热更新的请求实例（避免对只读导出对象赋值）
let currentBaseURL = computeBaseURL();
let currentRequest = createRequest({ baseURL: currentBaseURL });
let currentAmisRequest = createAmisRequest({ baseURL: currentBaseURL });

// 对外暴露稳定引用的请求封装，内部委托给可变实例
export const request = {
  get<T>(url: string, config?: AxiosRequestConfig) {
    return currentRequest.get<T>(url, config);
  },
  post<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return currentRequest.post<T>(url, data, config);
  },
  put<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return currentRequest.put<T>(url, data, config);
  },
  delete<T>(url: string, config?: AxiosRequestConfig) {
    return currentRequest.delete<T>(url, config);
  }
};

export const requestAmis = {
  get<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return currentAmisRequest.get<T>(url, data, config);
  },
  post<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return currentAmisRequest.post<T>(url, data, config);
  },
  put<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return currentAmisRequest.put<T>(url, data, config);
  },
  delete<T>(url: string, config?: AxiosRequestConfig) {
    return currentAmisRequest.delete<T>(url, config);
  }
};

export const mockRequest = createRequest({ baseURL: '/mock' });

/**
 * 获取当前生效的后端基址（供内网 OTA 等模块复用）
 */
export function getCurrentBaseURL(): string {
  return currentBaseURL;
}

/**
 * 更新请求实例的baseURL（保留用于特殊情况）
 */
export function updateRequestBaseURL(newBaseURL?: string) {
  const baseURL = computeBaseURL(newBaseURL);
  // 仅替换内部实例，避免对只读导出对象赋值
  currentBaseURL = baseURL;
  currentRequest = createRequest({ baseURL });
  currentAmisRequest = createAmisRequest({ baseURL });
  // 基址已更新（Android 下为绝对地址，Web 开发环境可能为代理前缀）
}
