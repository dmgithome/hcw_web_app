import { Capacitor, registerPlugin } from '@capacitor/core';
import { HEARTBEAT_TIMEOUT_MS } from '@/store/modules/driver-heartbeat';
import type { useDriverHeartbeatStore } from '@/store/modules/driver-heartbeat';

type View = ReturnType<ReturnType<typeof useDriverHeartbeatStore>['view']>;
type Recovery = { nfc: boolean; rfid: boolean };
type Result = { requested: boolean; retry?: boolean };
const bridge = registerPlugin<{ recover(input: Recovery): Promise<Result> }>('DriverRecovery');

export function nativeRecovery(input: Recovery): Promise<Result> {
  if (Capacitor.getPlatform() !== 'android' || !Capacitor.isPluginAvailable('DriverRecovery')) {
    return Promise.resolve({ requested: false });
  }
  return bridge.recover(input);
}

// 只处理“Web 已连接，但驱动不再上报”。不缓存、更不补发刷卡消息。
export function driverRecovery(request: (input: Recovery) => Promise<Result> = nativeRecovery) {
  let inFlight = false;
  let nextAt = 0;
  let attempted = false;
  let failures = 0;
  return async (status: View, idle: boolean, connected: boolean, now: number) => {
    if (status.mqtt) {
      attempted = false;
      failures = 0;
      nextAt = 0;
      return;
    }
    if (!idle || !connected || !status.timedOut) return;
    // 从未收到本机配置时只告警，避免把主动停用的模块重新打开。
    if (attempted || inFlight || now < nextAt || status.last?.enabled !== true) return;
    const nfc = status.last.mcnfc?.activated === true;
    const rfid = status.last.xinlian?.activated === true;
    if (!nfc && !rfid) return;
    inFlight = true;
    try {
      const result = await request({ nfc, rfid });
      // 投递成功仅表示已通知驱动，必须等新心跳才能显示在线。
      if (result.requested || !result.retry) attempted = true;
    } catch {
      // 忙碌或代理未恢复时按退避间隔再检查，不能每秒调用原生端。
    } finally {
      inFlight = false;
      failures += 1;
      nextAt = now + Math.min(HEARTBEAT_TIMEOUT_MS, 5000 * 2 ** Math.min(5, failures - 1));
    }
  };
}

// 在登录页反复挂载期间仍然保持同一轮故障的去重状态。
export const recoverDriver = driverRecovery();
