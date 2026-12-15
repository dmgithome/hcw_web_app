import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { getCurrentBaseURL } from '@/service/request/base-url';
import { probeServer } from './probe';

type OfflineReason = 'browser' | 'request-timeout' | 'manual' | 'server' | 'unknown';

export type ConnectivityStatus = 'online' | 'network-offline' | 'server-unreachable' | 'timeout' | 'unknown';

interface ConnectivityResult {
  success: boolean;
  status: ConnectivityStatus;
}

const REQUEST_TIMEOUT = 10_000;

export const useNetworkStore = defineStore('network', () => {
  let listenersInitialized = false;
  const offline = ref(!window.navigator.onLine);
  const reason = ref<OfflineReason>('unknown');
  const lastChangeAt = ref<number | null>(offline.value ? Date.now() : null);
  const retrying = ref(false);
  let pending: { base: string; controller: AbortController; result: Promise<ConnectivityResult> } | undefined;

  function cancelProbe() {
    if (!pending) return;
    pending.controller.abort();
    pending = undefined;
    retrying.value = false;
  }

  const isOffline = computed(() => offline.value);
  const isOnline = computed(() => !offline.value);

  function markOffline(nextReason: OfflineReason) {
    cancelProbe();
    offline.value = true;
    reason.value = nextReason;
    lastChangeAt.value = Date.now();
  }

  function markOnline() {
    cancelProbe();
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

  // 同一地址的手动、自动检测共用一个请求。真实请求或换址之后，旧结果不能覆盖当前状态。
  async function retryConnectivity(customBase?: string, timeoutMs = REQUEST_TIMEOUT): Promise<ConnectivityResult> {
    if (!window.navigator.onLine) {
      markOffline('browser');
      return { success: false, status: 'network-offline' };
    }
    const activeBase = getCurrentBaseURL();
    const base = customBase?.trim() || activeBase;
    if (pending?.base === base) return pending.result;
    cancelProbe();
    const controller = new AbortController();
    retrying.value = true;
    const result = probeServer(base, timeoutMs, controller)
      .then((status): ConnectivityResult => {
        if (pending?.controller !== controller || getCurrentBaseURL() !== activeBase) {
          return { success: !offline.value, status: offline.value ? mapReasonToStatus(reason.value) : 'online' };
        }
        if (status === 'online') markOnline();
        else markOffline(status === 'timeout' ? 'request-timeout' : 'server');
        return { success: status === 'online', status };
      })
      .finally(() => {
        if (pending?.controller === controller) {
          pending = undefined;
          retrying.value = false;
        }
      });
    pending = { base, controller, result };
    return result;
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
    window.addEventListener('online', () => retryConnectivity(undefined, 2500));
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
