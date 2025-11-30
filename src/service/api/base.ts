import { nanoid } from 'nanoid/non-secure';
import { attachmentAdpator } from '@/utils';
import { request, requestAmis } from '../request';

/**
 * 初始化页面结构
 * @param path
 */
export const initPageSchema = (path: string) => requestAmis.get<{ data?: any }>(path);

/**
 * amis请求
 * @param url
 * @param method  方法
 * @param data  数据
 * @param config 请求配置
 */
// @ts-ignore
export const amisRequest = (url, method, data, config) =>
  // @ts-ignore
  requestAmis[method](url, data, config);

/**
 * 获取设置
 */
export const fetchSettings = () => {
  // return request.post("/api/v1/amis/setting");
  return Promise.resolve({});
};

export const getAppInfoApi = () => {
  const sid = nanoid() + new Date().valueOf();
  const lang = window.navigator.language.toLowerCase();
  const time = new Date().toLocaleString().replaceAll('/', '-');
  return request.post('/api/__yao/app/setting', { sid, lang, time });
};

/**
 * 保存设置
 * @param data 格式：{key1: value1, key2: value2, ...}
 */
export const saveSettings = (data: any) => {
  // return request.post("/api/v1/amis/setting", data);
};

/**
 * 通用导出 Excel 工具：
 * - 以 POST 方式请求后端导出接口
 * - 使用 attachmentAdpator 触发浏览器下载
 */
// 目前 Hcw 业务不再依赖后端导出接口，统一改为前端 CSV/XLSX 导出。
// 此工具保留给通用 Amis 场景，如需恢复可按需扩展。
export async function exportExcelByPost(url: string, data: any, filenamePrefix = 'export') {
  const resp = await requestAmis.post<any>(url, data, { responseType: 'blob' });
  await attachmentAdpator(resp, { downloadFileName: filenamePrefix });
}
