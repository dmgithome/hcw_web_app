import axios from 'axios';
import type { AxiosResponse, AxiosError, AxiosInstance, AxiosRequestConfig } from 'axios';
import { REFRESH_TOKEN_CODE } from '@/config';
import {
  handleAxiosError,
  handleBackendError,
  handleResponseError,
  handleServiceResult,
  transformRequestData
} from '@/utils';
import { clearAuthStorage, getToken } from '@/store/modules/auth/helpers';
import { handleRefreshToken } from './helpers';

// @ts-ignore
// const amisLib = amisRequire('amis');

type RefreshRequestQueue = (config: AxiosRequestConfig) => void;

const REQUEST_TIMEOUT = 10_000;

/**
 * 封装axios请求类
 * @author Soybean<honghuangdc@gmail.com>
 */
export default class CustomAxiosInstance {
  instance: AxiosInstance;

  backendConfig: Service.BackendResultConfig;

  isRefreshing: boolean;

  retryQueues: RefreshRequestQueue[];

  /**
   *
   * @param axiosConfig - axios配置
   * @param backendConfig - 后端返回的数据配置
   */
  constructor(
    axiosConfig: AxiosRequestConfig,
    backendConfig: Service.BackendResultConfig = {
      codeKey: 'status',
      dataKey: 'data',
      msgKey: 'message',
      successCode: 200
    }
  ) {
    this.backendConfig = backendConfig;
    this.instance = axios.create(axiosConfig);
    this.setInterceptor();
    this.isRefreshing = false;
    this.retryQueues = [];
    // 超时时间 10 秒
    this.instance.defaults.timeout = REQUEST_TIMEOUT;
  }

  /** 设置请求拦截器 */
  setInterceptor() {
    this.instance.interceptors.request.use(
      async config => {
        const handleConfig = { ...config };
        handleConfig.timeout = handleConfig.timeout ?? REQUEST_TIMEOUT;
        // 开发环境默认不追加 hv3 前缀，避免与后端实际路由不一致导致 404
        // 如需兼容旧服务端，设置 VITE_APPEND_HV3_PREFIX=Y
        try {
          const shouldAppendHv3 = import.meta.env.VITE_APPEND_HV3_PREFIX === 'Y';
          if (shouldAppendHv3) {
            const u = handleConfig.url as string;
            if (
              typeof u === 'string' &&
              u.startsWith('/api/') &&
              !u.startsWith('/api/v1/') &&
              !u.startsWith('/api/hv3/') &&
              // 保留 Yao 内置接口，不做重写
              !u.startsWith('/api/__yao/')
            ) {
              handleConfig.url = u.replace('/api/', '/api/hv3/');
            }
          }
        } catch (e) {}
        if (handleConfig.headers) {
          // 数据转换
          const contentType = handleConfig.headers['Content-Type'] as UnionKey.ContentType;
          handleConfig.data = await transformRequestData(handleConfig.data, contentType);
          // 设置token
          handleConfig.headers.Authorization = `Bearer ${getToken() || ''}`;
        }
        return handleConfig;
      },
      (axiosError: AxiosError) => {
        const error = handleAxiosError(axiosError);
        return handleServiceResult(error, null);
      }
    );
    this.instance.interceptors.response.use(
      (async response => {
        const { status, config } = response;

        // 【修复】Blob类型响应不经过JSON处理，直接返回原始数据
        if (config.responseType === 'blob') {
          return response.data;
        }

        if (status === 200 || status < 300 || status === 304) {
          let payload = response.data;
          if (
            !(
              typeof response.data === 'object' &&
              response.data !== null &&
              'data' in response.data &&
              'message' in response.data &&
              'status' in response.data
            )
          ) {
            // 将常见的 { code: 0, message, data } 统一映射为 { status: 200, msg, data }
            const raw = response.data as any;
            const rawCode = raw?.code ?? raw?.status ?? 0;
            const isOk = rawCode === 0 || rawCode === 200;
            payload = {
              status: isOk ? 200 : rawCode,
              msg: raw?.message ?? raw?.msg ?? '处理成功',
              data: raw
            };
            response.data = payload;
          }

          const backend = response.data;
          const { codeKey, successCode } = this.backendConfig;

          // 入库业务拒绝也需携带原请求编号，只有逐单核对后才能移除待确认项。
          const inbound = config.url?.endsWith('/stock/hasOrderInbound/v2') &&
            [207, 400, 409].includes(backend[codeKey]) && backend.request_id;
          if (backend[codeKey] === successCode || inbound) {
            if (backend?.msg && backend?.doNotDisplayToast === 0) {
              console.log('使用到amis库');

              // amisLib.toast.success(backend.msg);
            }
            // return handleServiceResult(null, backend);
            return backend;
            // return handleServiceResult(null, backend[dataKey]);
          }
          // token失效
          if (backend?.code === 403 || backend?.code === 401) {
            // 仅在已有登录态时触发整页刷新，避免未登录时在登录页形成刷新死循环
            const hadToken = Boolean(getToken());
            clearAuthStorage();
            if (hadToken) {
              window.location.reload();
            }
          }
          // token失效, 刷新token
          if (REFRESH_TOKEN_CODE.includes(backend[codeKey])) {
            // 原始请求
            const originRequest = new Promise(resolve => {
              this.retryQueues.push((refreshConfig: AxiosRequestConfig) => {
                config.headers.Authorization = refreshConfig.headers?.Authorization;
                resolve(this.instance.request(config));
              });
            });

            if (!this.isRefreshing) {
              this.isRefreshing = true;
              const refreshConfig = await handleRefreshToken(response.config);
              if (refreshConfig) {
                this.retryQueues.map(cb => cb(refreshConfig));
              }
              this.retryQueues = [];
              this.isRefreshing = false;
            }
            return originRequest;
          }

          const error = handleBackendError(backend, this.backendConfig);
          return handleServiceResult(error, null);
        }
        const error = handleResponseError(response);
        return handleServiceResult(error, null);
      }) as (response: AxiosResponse<any, any>) => Promise<AxiosResponse<any, any>>,
      (axiosError: AxiosError) => {
        const error = handleAxiosError(axiosError);
        return handleServiceResult(error, null);
      }
    );
  }
}
