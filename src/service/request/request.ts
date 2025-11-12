import { ref } from 'vue';
import type { Ref } from 'vue';
import type { AxiosInstance, AxiosRequestConfig } from 'axios';
// Capacitor native HTTP to bypass CORS on Android
// Lazy import to avoid breaking web builds if plugin not present
let Capacitor: any = undefined;
let CapacitorHttp: any = undefined;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const cap = require('@capacitor/core');
  Capacitor = cap?.Capacitor;
  CapacitorHttp = cap?.CapacitorHttp;
} catch (_) {}
import { getToken } from '@/store/modules/auth/helpers';
import { transformRequestData } from '@/utils';
import { useBoolean, useLoading } from '@/hooks';
import { useNetworkStore } from '@/store/modules/network';
import { getPinia } from '@/store';
import { NETWORK_ERROR_CODE, NETWORK_ERROR_MSG, REQUEST_TIMEOUT_CODE, REQUEST_TIMEOUT_MSG } from '@/config';
import CustomAxiosInstance from './instance';
import AmisAxiosInstance from './amis_instance';

type RequestMethod = 'get' | 'post' | 'put' | 'delete';

interface RequestParam {
  url: string;
  method?: RequestMethod;
  data?: any;
  axiosConfig?: AxiosRequestConfig;
}

const REQUEST_TIMEOUT = 10_000;

function getNetworkStoreSafely() {
  try {
    return useNetworkStore(getPinia());
  } catch (_) {
    return null;
  }
}

/**
 * 创建请求
 * @param axiosConfig - axios配置
 * @param backendConfig - 后端接口字段配置
 */
export function createRequest(axiosConfig: AxiosRequestConfig, backendConfig?: Service.BackendResultConfig) {
  const customInstance = new CustomAxiosInstance(axiosConfig, backendConfig);

  /**
   * 异步promise请求
   * @param param - 请求参数
   * - url: 请求地址
   * - method: 请求方法(默认get)
   * - data: 请求的body的data
   * - axiosConfig: axios配置
   */
  async function asyncRequest<T>(param: RequestParam): Promise<Service.RequestResult<T>> {
    const { url } = param;
    const method = param.method || 'get';
    const { instance } = customInstance;
    const finalConfig: AxiosRequestConfig = {
      ...(param.axiosConfig || {}),
      timeout: param.axiosConfig?.timeout ?? REQUEST_TIMEOUT
    };
    const res = (await getRequestResponse({
      instance,
      method,
      url,
      data: param.data,
      config: finalConfig
    })) as Service.RequestResult<T>;

    return res;
  }

  /**
   * get请求
   * @param url - 请求地址
   * @param config - axios配置
   */
  function get<T>(url: string, config?: AxiosRequestConfig) {
    return asyncRequest<T>({ url, method: 'get', axiosConfig: config });
  }

  /**
   * post请求
   * @param url - 请求地址
   * @param data - 请求的body的data
   * @param config - axios配置
   */
  function post<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return asyncRequest<T>({ url, method: 'post', data, axiosConfig: config });
  }
  /**
   * put请求
   * @param url - 请求地址
   * @param data - 请求的body的data
   * @param config - axios配置
   */
  function put<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return asyncRequest<T>({ url, method: 'put', data, axiosConfig: config });
  }

  /**
   * delete请求
   * @param url - 请求地址
   * @param config - axios配置
   */
  function handleDelete<T>(url: string, config?: AxiosRequestConfig) {
    return asyncRequest<T>({ url, method: 'delete', axiosConfig: config });
  }

  return {
    get,
    post,
    put,
    delete: handleDelete
  };
}

export function createAmisRequest(axiosConfig: AxiosRequestConfig, backendConfig?: Service.BackendResultConfig) {
  const customInstance = new AmisAxiosInstance(axiosConfig, backendConfig);

  /**
   * 异步promise请求
   * @param param - 请求参数
   * - url: 请求地址
   * - method: 请求方法(默认get)
   * - data: 请求的body的data
   * - axiosConfig: axios配置
   */
  async function asyncRequest<T>(param: RequestParam): Promise<Service.RequestResult<T>> {
    const { url } = param;
    const method = param.method || 'get';
    const { instance } = customInstance;
    const finalConfig: AxiosRequestConfig = {
      ...(param.axiosConfig || {}),
      timeout: param.axiosConfig?.timeout ?? REQUEST_TIMEOUT
    };
    const res = (await getRequestResponse({
      instance,
      method,
      url,
      data: param.data,
      config: finalConfig
    })) as Service.RequestResult<T>;

    return res;
  }

  /**
   * get请求
   * @param url - 请求地址
   * @param config - axios配置
   */
  function get<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return asyncRequest<T>({ url, method: 'get', data, axiosConfig: config });
  }

  /**
   * post请求
   * @param url - 请求地址
   * @param data - 请求的body的data
   * @param config - axios配置
   */
  function post<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return asyncRequest<T>({ url, method: 'post', data, axiosConfig: config });
  }
  /**
   * put请求
   * @param url - 请求地址
   * @param data - 请求的body的data
   * @param config - axios配置
   */
  function put<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return asyncRequest<T>({ url, method: 'put', data, axiosConfig: config });
  }

  /**
   * delete请求
   * @param url - 请求地址
   * @param config - axios配置
   */
  function handleDelete<T>(url: string, config?: AxiosRequestConfig) {
    return asyncRequest<T>({ url, method: 'delete', axiosConfig: config });
  }

  return {
    get,
    post,
    put,
    delete: handleDelete
  };
}

interface RequestResultHook<T = any> {
  data: Ref<T | null>;
  error: Ref<Service.RequestError | null>;
  loading: Ref<boolean>;
  network: Ref<boolean>;
}

/**
 * 创建hooks请求
 * @param axiosConfig - axios配置
 * @param backendConfig - 后端接口字段配置
 */
export function createHookRequest(axiosConfig: AxiosRequestConfig, backendConfig?: Service.BackendResultConfig) {
  const customInstance = new CustomAxiosInstance(axiosConfig, backendConfig);

  /**
   * hooks请求
   * @param param - 请求参数
   * - url: 请求地址
   * - method: 请求方法(默认get)
   * - data: 请求的body的data
   * - axiosConfig: axios配置
   */
  function useRequest<T>(param: RequestParam): RequestResultHook<T> {
    const { loading, startLoading, endLoading } = useLoading();
    const { bool: network, setBool: setNetwork } = useBoolean(window.navigator.onLine);

    startLoading();
    const data = ref<T | null>(null) as Ref<T | null>;
    const error = ref<Service.RequestError | null>(null);

    function handleRequestResult(response: any) {
      const res = response as Service.RequestResult<T>;
      data.value = res.data;
      error.value = res.error;
      endLoading();
      setNetwork(window.navigator.onLine);
    }

    const { url } = param;
    const method = param.method || 'get';
    const { instance } = customInstance;

    getRequestResponse({
      instance,
      method,
      url,
      data: param.data,
      config: {
        ...(param.axiosConfig || {}),
        timeout: param.axiosConfig?.timeout ?? REQUEST_TIMEOUT
      }
    }).then(handleRequestResult);

    return {
      data,
      error,
      loading,
      network
    };
  }

  /**
   * get请求
   * @param url - 请求地址
   * @param config - axios配置
   */
  function get<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return useRequest<T>({ url, method: 'get', data, axiosConfig: config });
  }

  /**
   * post请求
   * @param url - 请求地址
   * @param data - 请求的body的data
   * @param config - axios配置
   */
  function post<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return useRequest<T>({ url, method: 'post', data, axiosConfig: config });
  }
  /**
   * put请求
   * @param url - 请求地址
   * @param data - 请求的body的data
   * @param config - axios配置
   */
  function put<T>(url: string, data?: any, config?: AxiosRequestConfig) {
    return useRequest<T>({ url, method: 'put', data, axiosConfig: config });
  }

  /**
   * delete请求
   * @param url - 请求地址
   * @param config - axios配置
   */
  function handleDelete<T>(url: string, config: AxiosRequestConfig) {
    return useRequest<T>({ url, method: 'delete', axiosConfig: config });
  }

  return {
    get,
    post,
    put,
    delete: handleDelete
  };
}

async function getRequestResponse(params: {
  instance: AxiosInstance;
  method: RequestMethod;
  url: string;
  data?: any;
  config?: AxiosRequestConfig;
}) {
  const { instance, method, url, data, config } = params;
  const networkStore = getNetworkStoreSafely();
  const finalTimeout = config?.timeout ?? REQUEST_TIMEOUT;
  // Prefer native HTTP on Android/iOS to avoid CORS problems
  const isNative = Boolean(Capacitor?.isNativePlatform && Capacitor.isNativePlatform());
  if (isNative && CapacitorHttp) {
    // Compose full URL
    const base = config?.baseURL || instance?.defaults?.baseURL || '';
    const isAbs = /^https?:\/\//i.test(url);
    const fullUrl = isAbs ? url : [base?.replace(/\/$/, ''), url?.replace(/^\//, '')].filter(Boolean).join('/');
    const headers = Object.assign(
      { 'Content-Type': 'application/json' },
      (instance?.defaults as any)?.headers?.common || {},
      config?.headers || {}
    ) as Record<string, string>;
    // Attach token if exists
    const token = getToken();
    if (token && !headers['Authorization']) headers['Authorization'] = `Bearer ${token}`;

    // 统一在 Native 通路也做一次数据反应式解包与序列化
    const preparedData =
      method === 'get' || method === 'delete'
        ? undefined
        : await transformRequestData(data, (headers as any)['Content-Type'] as any);

    const requestWithTimeout = () =>
      new Promise<any>((resolve, reject) => {
        let settled = false;
        const timer = setTimeout(() => {
          if (settled) return;
          settled = true;
          const timeoutError: any = new Error(REQUEST_TIMEOUT_MSG);
          timeoutError.code = REQUEST_TIMEOUT_CODE;
          reject(timeoutError);
        }, finalTimeout);

        CapacitorHttp.request({
          url: fullUrl,
          method: method.toUpperCase(),
          headers,
          data: preparedData,
          params: config?.params as any,
          timeout: finalTimeout
        })
          .then(response => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(response);
          })
          .catch(error => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            reject(error);
          });
      });

    try {
      const resp = await requestWithTimeout();
      networkStore?.markOnline();
      // If backend already returns {status,data,message} pass through
      const payload = resp?.data;
      if (payload && typeof payload === 'object' && 'status' in payload && 'data' in payload) {
        return {
          ...payload,
          error: null
        };
      }
      // Fallback wrap
      return {
        status: 200,
        msg: '处理成功',
        data: resp?.data,
        error: null
      };
    } catch (err: any) {
      const isTimeout =
        err?.code === REQUEST_TIMEOUT_CODE || err?.status === 408 || err?.message?.includes('timeout');
      const errorResult: Service.RequestError = {
        type: 'axios',
        code: isTimeout ? REQUEST_TIMEOUT_CODE : err?.code || err?.status || NETWORK_ERROR_CODE,
        msg: isTimeout ? REQUEST_TIMEOUT_MSG : err?.message || NETWORK_ERROR_MSG
      };
      // 智能离线判定：先快速探测再决定是否标记离线
      try {
        const probe = await networkStore?.retryConnectivity?.(undefined, 2500);
        if (probe?.success) {
          networkStore?.markOnline();
        } else if (probe) {
          switch (probe.status) {
            case 'timeout':
              networkStore?.markOffline('request-timeout');
              break;
            case 'network-offline':
              networkStore?.markOffline('browser');
              break;
            default:
              networkStore?.markOffline('server');
          }
        } else {
          networkStore?.markOffline(isTimeout ? 'request-timeout' : 'browser');
        }
      } catch (_) {
        networkStore?.markOffline(isTimeout ? 'request-timeout' : 'browser');
      }
      return {
        error: errorResult,
        status: errorResult.code,
        msg: errorResult.msg,
        data: null
      };
    }
  }
  // Web path: use axios instance
  let res: any;
  const finalConfig: AxiosRequestConfig = {
    ...(config || {}),
    timeout: finalTimeout
  };
  try {
    if (method === 'get' || method === 'delete') {
      res = await instance[method](url, finalConfig);
    } else {
      res = await instance[method](url, data, finalConfig);
    }
    networkStore?.markOnline();
    return res;
  } catch (error) {
    // 智能离线判定：仅在探测失败时才标记离线
    try {
      const probe = await networkStore?.retryConnectivity?.(undefined, 2500);
      if (probe?.success) {
        networkStore?.markOnline();
      } else if (probe) {
        switch (probe.status) {
          case 'timeout':
            networkStore?.markOffline('request-timeout');
            break;
          case 'network-offline':
            networkStore?.markOffline('browser');
            break;
          default:
            networkStore?.markOffline('server');
        }
      } else {
        networkStore?.markOffline(window.navigator.onLine ? 'request-timeout' : 'browser');
      }
    } catch (_) {
      networkStore?.markOffline(window.navigator.onLine ? 'request-timeout' : 'browser');
    }
    throw error;
  }
}
