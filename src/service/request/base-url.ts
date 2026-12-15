import { getServiceEnvConfig } from '~/.env-config';

const { proxyPattern, url } = getServiceEnvConfig(import.meta.env);
const isAndroidBuild = import.meta.env.MODE === 'android' || import.meta.env.VITE_SERVICE_ENV === 'android';

// 原生请求要求绝对地址，只有 Web 开发模式可以使用 Vite 代理。
const defaultBase = !isAndroidBuild && import.meta.env.VITE_HTTP_PROXY === 'Y' ? proxyPattern : url;

// 登录探测与业务请求共用同一地址。
let currentBaseURL = defaultBase;

/**
 * 获取当前生效的后端基址（供内网 OTA 等模块复用）
 */
export function getCurrentBaseURL(): string {
  return currentBaseURL;
}

export function setRequestBaseURL(custom?: string) {
  currentBaseURL = custom?.trim() || defaultBase;
  return currentBaseURL;
}
