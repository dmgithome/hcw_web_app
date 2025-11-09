import { onUnmounted, ref } from 'vue';

export function useInventoryStartAck(options?: { timeoutMs?: number; onTimeout?: () => void }) {
  const isAwaitingStartAck = ref(false);
  let timer: number | null = null;
  const timeoutMs = options?.timeoutMs ?? 3000;

  function clearTimer() {
    if (timer) {
      window.clearTimeout(timer);
      timer = null;
    }
  }

  function begin() {
    clearTimer();
    isAwaitingStartAck.value = true;
    timer = window.setTimeout(() => {
      isAwaitingStartAck.value = false;
      options?.onTimeout?.();
      clearTimer();
    }, timeoutMs);
  }

  function ack() {
    if (!isAwaitingStartAck.value) return;
    isAwaitingStartAck.value = false;
    clearTimer();
  }

  onUnmounted(() => clearTimer());

  return { isAwaitingStartAck, begin, ack };
}

