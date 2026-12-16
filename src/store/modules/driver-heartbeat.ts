import { defineStore } from 'pinia';

// 现场驱动每 60 秒上报一次，允许一次丢包及 5 秒抖动。
export const HEARTBEAT_TIMEOUT_MS = 125_000;
// 同机驱动与 Web 都使用系统时钟。只在两者的变化量一致时承认回拨，允许少量传输延迟。
const CLOCK_SKEW_MS = 5_000;

interface Reader {
  connected: boolean;
  activated?: boolean;
  mqttConnected?: boolean;
}

interface Heartbeat {
  mac: string;
  received: number;
  wall: number;
  source?: number;
  beforeRollback?: number;
  session: number;
  enabled?: boolean;
  mqtt: boolean;
  mcnfc?: Reader;
  xinlian?: Reader;
}

function key(id: string) {
  const compact = id.replace(/[:-]/g, '');
  return /^[0-9a-f]{12}$/i.test(compact) ? compact.toLowerCase() : id;
}

function reader(value: any): Reader | undefined {
  if (typeof value?.connected !== 'boolean') return undefined;
  return {
    connected: value.connected,
    activated: value.activated,
    mqttConnected: value.mqttConnected
  };
}

function ready(device?: Reader) {
  return device?.connected === true && device.activated !== false && device.mqttConnected !== false;
}

export const useDriverHeartbeatStore = defineStore('driver-heartbeat', {
  state: () => ({
    reports: new Map<string, Heartbeat>(),
    connected: false,
    subscriptionsReady: false,
    session: 0,
    started: 0,
    startedWall: 0,
    now: 0,
    wall: 0
  }),
  actions: {
    tick(now = performance.now(), wall = Date.now()) {
      this.now = now;
      this.wall = wall;
    },
    connection(up: boolean) {
      this.tick();
      this.connected = up;
      this.subscriptionsReady = up;
      if (up) {
        this.session += 1;
        this.started = this.now;
        this.startedWall = this.wall;
      }
    },
    receive(payload: any, topic: string) {
      if (!this.connected || !this.subscriptionsReady || typeof payload?.mqtt?.connected !== 'boolean') return;
      const device = /^device\/connection\/status\/([^/]+)$/.exec(topic)?.[1];
      const id = payload.ReaderId ?? device;
      if (typeof id !== 'string' || !id.trim() || !device || key(id.trim()) !== key(device)) return;
      const mac = id.trim();
      this.tick();
      const old = this.reports.get(key(mac));
      const stamp = payload.Timestamp;
      const source = stamp == null ? undefined : Number(stamp);
      if (source !== undefined && ((typeof stamp !== 'number' && typeof stamp !== 'string') ||
        !Number.isSafeInteger(source) || source <= 0)) return;
      let beforeRollback = old?.beforeRollback;
      if (old?.source !== undefined) {
        // 有时间戳的设备不能用无时间戳消息绕过排序。
        if (source === undefined || source === old.source) return;
        const elapsed = this.now - old.received;
        const wallDelta = this.wall - old.wall;
        const rolledBack = elapsed - wallDelta > CLOCK_SKEW_MS;
        const followsClock = Math.abs(source - old.source - wallDelta) <= CLOCK_SKEW_MS;
        if (rolledBack && !followsClock && Math.abs(old.source - old.wall) <= CLOCK_SKEW_MS) return;
        if (source < old.source) {
          // 异机驱动单独校时时，超时后也只能用与当前时钟相符的新包恢复。
          const realigned = elapsed >= HEARTBEAT_TIMEOUT_MS && Math.abs(source - this.wall) <= CLOCK_SKEW_MS;
          if (!(rolledBack && followsClock) && !realigned) return;
          beforeRollback = Math.max(beforeRollback ?? 0, old.source);
        }
        // 回拨前的滞留包数值反而更大，直到追上旧时刻前都不能让它重置超时计时。
        if (beforeRollback !== undefined) {
          if ((!followsClock && Math.abs(source - this.wall) > CLOCK_SKEW_MS) || source === beforeRollback) return;
          if (source > beforeRollback) beforeRollback = undefined;
        }
      }
      const report: Heartbeat = {
        mac, received: this.now, wall: this.wall, session: this.session, source, beforeRollback,
        enabled: payload.mqtt.enabled,
        mqtt: payload.mqtt.connected && payload.mqtt.enabled !== false,
        mcnfc: reader(payload.mcnfc),
        xinlian: reader(payload.xinlian)
      };
      this.reports.set(key(mac), report);
      return report;
    }
  },
  getters: {
    view: state => (mac?: string) => {
      // 未登录时还没有柜子列表。多台设备共用一台代理时不能拿其他机器的心跳冒充本机。
      const last = mac ? state.reports.get(key(mac)) :
        state.reports.size === 1 ? state.reports.values().next().value as Heartbeat | undefined : undefined;
      const freshSession = last?.session === state.session;
      const age = freshSession && last
        ? Math.max(state.now - last.received, state.wall - last.wall, 0)
        : Math.max(state.now - state.started, state.wall - state.startedWall, 0);
      const expired = age >= HEARTBEAT_TIMEOUT_MS;
      const mqtt = state.connected && state.subscriptionsReady && freshSession && !expired && last?.mqtt === true;
      const mcnfc = mqtt && ready(last?.mcnfc);
      const xinlian = mqtt && ready(last?.xinlian);
      const ambiguous = !mac && state.reports.size > 1;
      const timedOut = state.connected && state.subscriptionsReady && !ambiguous && expired;
      let message = '';
      if (!state.connected) message = 'App MQTT 已断开';
      else if (!state.subscriptionsReady) message = '等待刷卡和心跳订阅';
      else if (ambiguous) message = '待确认本机读卡器';
      else if (expired) message = '设备心跳超时';
      else if (!freshSession) message = '等待设备心跳';
      else if (!mqtt) message = '设备 MQTT 已断开';
      else if (!mcnfc && last?.mcnfc?.activated !== false) message = '读卡器未连接';
      else if (!xinlian && last?.xinlian?.activated !== false) message = '芯联未连接';
      return { last, age, expired, timedOut, message, mqtt, mcnfc, xinlian };
    }
  }
});
