import type { AxiosRequestConfig } from 'axios';
import { createAmisRequest, createRequest } from './request';
import { getCurrentBaseURL, setRequestBaseURL } from './base-url';

export { getCurrentBaseURL };

let currentRequest = createRequest({ baseURL: getCurrentBaseURL() });
let currentAmisRequest = createAmisRequest({ baseURL: getCurrentBaseURL() });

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
 * 更新请求实例的baseURL（保留用于特殊情况）
 */
export function updateRequestBaseURL(newBaseURL?: string) {
  const baseURL = setRequestBaseURL(newBaseURL);
  // 仅替换内部实例，避免对只读导出对象赋值
  currentRequest = createRequest({ baseURL });
  currentAmisRequest = createAmisRequest({ baseURL });
  // 基址已更新（Android 下为绝对地址，Web 开发环境可能为代理前缀）
}
