import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { getServiceEnvConfig } from '~/.env-config';

type OfflineReason = 'browser' | 'request-timeout' | 'manual' | 'server' | 'unknown';

export type ConnectivityStatus = 'online' | 'network-offline' | 'server-unreachable' | 'timeout' | 'unknown';

interface ConnectivityResult {
  success: boolean;
  status: ConnectivityStatus;
}

const REQUEST_TIMEOUT = 10_000;

/**
 * 组装连通性探测URL
 * - 开发环境且启用代理(VITE_HTTP_PROXY=Y)，统一走 Vite 代理前缀，避免 Windows→WSL 直连导致跨域/不可达
 * - Android 构建禁止使用代理
 */
function buildTestUrls(baseUrl: string, useProxy: boolean) {
  if (useProxy) {
    const prefix = '/proxy-pattern';
    // 仅使用 version 接口进行探测，避免无意义的 404/跨域噪音
    return [`${prefix}/api/v1/system/util/version`];
  }
  const normalized = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  return [`${normalized}/api/v1/system/util/version`];
}

type PingResult = { ok: true } | { ok: false; reason: 'timeout' | 'error' };

async function pingUrls(urls: string[], timeout = REQUEST_TIMEOUT): Promise<PingResult> {
  if (!urls.length) return { ok: false, reason: 'error' };

  return new Promise<PingResult>(resolve => {
    let settled = false;
    let remaining = urls.length;
    let timeoutTriggered = false;
    const controllers: AbortController[] = [];

    const finish = (result: PingResult) => {
      if (settled) return;
      settled = true;
      controllers.forEach(controller => {
        try {
          controller.abort();
        } catch (_) {
          /* 忽略已完成请求的终止异常 */
        }
      });
      resolve(result);
    };

    urls.forEach(url => {
      const controller = new AbortController();
      controllers.push(controller);

      const timer = window.setTimeout(() => controller.abort(), timeout);

      fetch(url, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' }
      })
        .then(response => {
          window.clearTimeout(timer);
          if (settled) return;
          if (response.ok || response.status === 401 || response.status === 403) {
            finish({ ok: true });
          } else if (--remaining === 0) {
            finish({ ok: false, reason: timeoutTriggered ? 'timeout' : 'error' });
          }
        })
        .catch(error => {
          window.clearTimeout(timer);
          if (settled) return;
          if (error?.name === 'AbortError') {
            timeoutTriggered = true;
          }
          if (--remaining === 0) {
            finish({ ok: false, reason: timeoutTriggered ? 'timeout' : 'error' });
          }
        });
    });
  });
}

let listenersInitialized = false;

export const useNetworkStore = defineStore('network', () => {
  const offline = ref(!window.navigator.onLine);
  const reason = ref<OfflineReason>('unknown');
  const lastChangeAt = ref<number | null>(offline.value ? Date.now() : null);
  const retrying = ref(false);

  const isOffline = computed(() => offline.value);
  const isOnline = computed(() => !offline.value);

  function markOffline(nextReason: OfflineReason) {
    offline.value = true;
    reason.value = nextReason;
    lastChangeAt.value = Date.now();
  }

  function markOnline() {
    if (!offline.value) return;
    offline.value = false;
    reason.value = 'unknown';
    lastChangeAt.value = Date.now();
  }

  function syncFromNavigator() {
    if (window.navigator.onLine) {
      markOnline();
    } else {
      markOffline('browser');
    }
  }

  /**
   * Quickly probe backend reachability with a configurable timeout.
   * If `timeoutMs` is not provided, falls back to default 10s.
   */
  async function retryConnectivity(customBase?: string, timeoutMs?: number): Promise<ConnectivityResult> {
    if (retrying.value) {
      return { success: !offline.value, status: offline.value ? mapReasonToStatus(reason.value) : 'online' };
    }
    retrying.value = true;
    try {
      if (!window.navigator.onLine) {
        markOffline('browser');
        return { success: false, status: 'network-offline' };
      }

      const defaultBase = getServiceEnvConfig(import.meta.env).url;
      const base = customBase && customBase.trim().length > 0 ? customBase.trim() : defaultBase;

      // 开发环境（非 Android）并且开启代理时，探测也走代理
      const isAndroidBuild = import.meta.env.MODE === 'android' || import.meta.env.VITE_SERVICE_ENV === 'android';
      const shouldUseProxy = import.meta.env.VITE_HTTP_PROXY === 'Y' && !isAndroidBuild;

      const cachedSettings = localStorage.getItem('systemSettings');
      if (cachedSettings) {
        try {
          const parsed = JSON.parse(cachedSettings);
          if (
            parsed?.serverAddress &&
            typeof parsed.serverAddress === 'string' &&
            parsed.serverAddress.trim().length > 0
          ) {
            const urls = buildTestUrls(parsed.serverAddress.trim(), shouldUseProxy);
            const pingResult = await pingUrls(urls, timeoutMs ?? REQUEST_TIMEOUT);
            if (pingResult.ok) {
              markOnline();
              return { success: true, status: 'online' };
            }
          }
        } catch (_) {
          // ignore malformed cache
        }
      }

      const urls = buildTestUrls(base, shouldUseProxy);
      const reachable = await pingUrls(urls, timeoutMs ?? REQUEST_TIMEOUT);
      if (reachable.ok) {
        markOnline();
        return { success: true, status: 'online' };
      }
      const status = reachable.reason === 'timeout' ? 'timeout' : 'server-unreachable';
      markOffline(reachable.reason === 'timeout' ? 'request-timeout' : 'server');
      return { success: false, status };
    } finally {
      retrying.value = false;
    }
  }

  function mapReasonToStatus(nextReason: OfflineReason): ConnectivityStatus {
    switch (nextReason) {
      case 'browser':
        return 'network-offline';
      case 'request-timeout':
        return 'timeout';
      case 'server':
      case 'manual':
        return 'server-unreachable';
      default:
        return 'unknown';
    }
  }

  function initialize() {
    if (listenersInitialized) return;
    listenersInitialized = true;
    syncFromNavigator();
    window.addEventListener('online', () => markOnline());
    window.addEventListener('offline', () => markOffline('browser'));
  }

  return {
    // state
    offline,
    reason,
    lastChangeAt,
    retrying,
    // getters
    isOffline,
    isOnline,
    // actions
    markOffline,
    markOnline,
    syncFromNavigator,
    retryConnectivity,
    initialize
  };
});
