import type { AxiosError, AxiosResponse } from 'axios';
import {
  DEFAULT_REQUEST_ERROR_CODE,
  DEFAULT_REQUEST_ERROR_MSG,
  ERROR_STATUS,
  NETWORK_ERROR_CODE,
  NETWORK_ERROR_MSG,
  REQUEST_TIMEOUT_CODE,
  REQUEST_TIMEOUT_MSG
} from '@/config';
import { clearAuthStorage, getToken } from '@/store/modules/auth/helpers';
import { useNetworkStore } from '@/store/modules/network';
import { getPinia } from '@/store';
import { exeStrategyActions } from '../common';
import { showErrorMsg } from './msg';

type ErrorStatus = keyof typeof ERROR_STATUS;

function getNetworkStoreSafely() {
  try {
    return useNetworkStore(getPinia());
  } catch (_) {
    return null;
  }
}

/**
 * 处理axios请求失败的错误
 * @param axiosError - 错误
 */
export function handleAxiosError(axiosError: AxiosError) {
  const error: Service.RequestError = {
    type: 'axios',
    code: DEFAULT_REQUEST_ERROR_CODE,
    msg: DEFAULT_REQUEST_ERROR_MSG
  };
  type YaoErrorType = {
    code: string;
    message: string;
  };
  const yaoError: YaoErrorType = axiosError.response?.data as YaoErrorType;
  if (axiosError.response?.status && (axiosError.response?.status === 403 || axiosError.response?.status === 401)) {
    // 避免未登录场景下形成刷新死循环
    const hadToken = Boolean(getToken());
    clearAuthStorage();
    if (hadToken) {
      window.location.reload();
    }
  }
  const isNetworkErrorText = axiosError.message === 'Network Error';
  const actions: Common.StrategyAction[] = [
    [
      // 设备离线：仅根据浏览器在线状态判断
      !window.navigator.onLine,
      () => {
        Object.assign(error, {
          code: NETWORK_ERROR_CODE,
          msg: NETWORK_ERROR_MSG
        });
      }
    ],
    [
      // 服务器不可达（CORS、目标主机拒绝连接等会被Axios归为 Network Error）
      window.navigator.onLine && isNetworkErrorText,
      () => {
        Object.assign(error, {
          // 使用自定义code，避免被当作“设备离线”
          code: 'SERVER_UNREACHABLE',
          msg: '服务器不可达~'
        });
      }
    ],
    [
      // 超时错误
      axiosError.code === REQUEST_TIMEOUT_CODE && axiosError.message.includes('timeout'),
      () => {
        Object.assign(error, {
          code: REQUEST_TIMEOUT_CODE,
          msg: REQUEST_TIMEOUT_MSG
        });
      }
    ],
    [
      // 优先使用服务器的错误消息
      Boolean(yaoError?.code) && Boolean(yaoError?.message),
      () => {
        Object.assign(error, { code: yaoError?.code, msg: yaoError?.message });
      }
    ],
    [
      // 请求不成功的错误
      Boolean(axiosError.response),
      () => {
        const errorCode: ErrorStatus = (axiosError.response?.status as ErrorStatus) || 'DEFAULT';
        const msg = ERROR_STATUS[errorCode];
        Object.assign(error, { code: errorCode, msg });
      }
    ]
  ];

  exeStrategyActions(actions);

  const networkStore = getNetworkStoreSafely();
  if (error.code === NETWORK_ERROR_CODE) {
    networkStore?.markOffline('browser');
  } else if (error.code === REQUEST_TIMEOUT_CODE) {
    networkStore?.markOffline('request-timeout');
  } else if (window.navigator.onLine && isNetworkErrorText) {
    networkStore?.markOffline('server');
  }

  showErrorMsg(error);

  return error;
}

/**
 * 处理请求成功后的错误
 * @param response - 请求的响应
 */
export function handleResponseError(response: AxiosResponse) {
  const error: Service.RequestError = {
    type: 'axios',
    code: DEFAULT_REQUEST_ERROR_CODE,
    msg: DEFAULT_REQUEST_ERROR_MSG
  };

  if (!window.navigator.onLine) {
    // 网路错误
    Object.assign(error, { code: NETWORK_ERROR_CODE, msg: NETWORK_ERROR_MSG });
  } else {
    // 请求成功的状态码非200的错误
    const errorCode: ErrorStatus = response.status as ErrorStatus;
    const msg = ERROR_STATUS[errorCode] || DEFAULT_REQUEST_ERROR_MSG;
    Object.assign(error, { type: 'http', code: errorCode, msg });
  }

  const networkStore = getNetworkStoreSafely();
  if (error.code === NETWORK_ERROR_CODE) {
    networkStore?.markOffline('browser');
  } else if (error.type === 'http') {
    networkStore?.markOnline();
  }

  showErrorMsg(error);

  return error;
}

/**
 * 处理后端返回的错误(业务错误)
 * @param backendResult - 后端接口的响应数据
 */
export function handleBackendError(backendResult: Record<string, any>, config: Service.BackendResultConfig) {
  const { codeKey, msgKey, dataKey } = config as Service.BackendResultConfig & { dataKey: string };
  const error: Service.RequestError = {
    type: 'backend',
    code: backendResult[codeKey],
    msg: backendResult[msgKey],
    // 透传后端附加数据，便于前端做精细化处理（如409场景携带rfids）
    data: backendResult?.[dataKey]
  };

  showErrorMsg(error);

  const networkStore = getNetworkStoreSafely();
  networkStore?.markOnline();

  return error;
}
