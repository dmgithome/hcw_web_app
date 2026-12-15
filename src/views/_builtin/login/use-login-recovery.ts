import { watch } from 'vue';
import type { Ref } from 'vue';
import type { useNetworkStore } from '@/store/modules/network';

const FIRST_RETRY = 2000;
const MAX_RETRY = 30000;

// 仅在登录页可见且离线时查版本。Vue 在状态变化、组件卸载时清除定时器。
export function useLoginRecovery(
  network: ReturnType<typeof useNetworkStore>,
  visibility: Ref<DocumentVisibilityState>
) {
  let retryDelay = FIRST_RETRY;
  const check = () => network.retryConnectivity(undefined, 2500);

  watch(
    [() => network.isOffline, () => network.retrying, visibility],
    ([offline, checking, visible], [, , previousVisibility], onCleanup) => {
      if (!offline) retryDelay = FIRST_RETRY;
      if (!offline || checking || visible !== 'visible' || !window.navigator.onLine) return;
      const timer = window.setTimeout(
        () => {
          retryDelay = Math.min(retryDelay * 2, MAX_RETRY);
          check();
        },
        previousVisibility === 'hidden' ? 0 : retryDelay
      );
      onCleanup(() => window.clearTimeout(timer));
    }
  );

  return function handleRetry() {
    retryDelay = FIRST_RETRY;
    return check();
  };
}
