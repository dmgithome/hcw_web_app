import { ref } from 'vue';
import { HEARTBEAT_TIMEOUT_MS, useDriverHeartbeatStore } from '@/store/modules/driver-heartbeat';
import { debounce } from 'lodash-es';
import { MQTT_TOPICS } from '~/src/settings/mqttTopic';
import { useMqttStore, useAuthStore, useDeviceStore, useSystemStore } from '~/src/store';
import { speakText } from './utils/speechUtils';
import { transformNfcValueRule } from './utils/nfc';
// 初始化消息提示 - 在非组件环境中只使用 window.$message，避免 inject() 警告
const getMessage = () => {
  const anyWin = typeof window !== 'undefined' ? (window as any) : undefined;
  if (anyWin?.$message) return anyWin.$message;
  return {
    error: (msg: string) => console.error('Message:', msg),
    success: (msg: string) => console.log('Message:', msg),
    warning: (msg: string) => console.warn('Message:', msg)
  } as const;
};

const isDev = import.meta.env.DEV;
let stopHeartbeat: (() => void) | undefined;
export function stopHeartbeatEvent() {
  stopHeartbeat?.();
  stopHeartbeat = undefined;
}

// Move store initializations inside functions NFC
// 将转换逻辑独立封装，便于单元测试与灰度启停
function transformNfcIfNeeded(raw: string | undefined | null, enabled: boolean): string | null {
  try {
    if (!raw || typeof raw !== 'string') return null;
    const src = raw.trim();
    if (!enabled) return src; // 未开启开关，直接返回原值
    return transformNfcValueRule(src);
  } catch (e) {
    console.warn('[NFC] transformNfcIfNeeded 解析失败, raw=', raw, e);
    return null;
  }
}

export const initNFCListener = () => {
  const mqttStore = useMqttStore();
  const deviceStore = useDeviceStore();
  const lastLoginTimestamps = ref<Record<string, number>>({}); // 新增防抖记录

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  /* eslint-disable complexity */
  return mqttStore.subscribe(MQTT_TOPICS.NFC_CARD, async (payload, _topic) => {
    if (isDev) console.log('收到nfc消息：', payload);
    const systemStore = useSystemStore();
    const authStore = useAuthStore();

    if (systemStore.getNfcAuthStatus === 'registering') {
      // 读取 Value 并按开关决定是否转换
      const { Value } = payload || {};
      // 默认开启：仅当显式为 false 时关闭
      const enableTransform = systemStore.systemSettings?.nfcFormatTransform !== false;
      const strictMode = systemStore.systemSettings?.nfcFormatTransformStrict !== false; // 默认开启严格
      const transformed = transformNfcIfNeeded(Value, enableTransform);
      if (enableTransform) {
        if (transformed) {
          systemStore.setNfcCardNumber(transformed);
        } else if (strictMode) {
          const m = getMessage();
          m.error('NFC格式转换失败：请检查设备上报的Value是否满足转换规则');
        } else if (typeof Value === 'string' && Value) {
          systemStore.setNfcCardNumber(Value);
        }
      } else if (typeof Value === 'string' && Value) {
        systemStore.setNfcCardNumber(Value);
      }
    } else if (systemStore.getNfcAuthStatus === 'logging') {
      const { ReaderId: MAC, Value } = payload || {};
      // 默认开启：仅当显式为 false 时关闭
      const enableTransform = systemStore.systemSettings?.nfcFormatTransform !== false;
      const strictMode = systemStore.systemSettings?.nfcFormatTransformStrict !== false;
      const transformed = transformNfcIfNeeded(Value, enableTransform);
      const cardNumber = transformed ?? (typeof Value === 'string' ? Value : '');
      const now = Date.now();

      // 防抖检查
      if (lastLoginTimestamps.value[MAC] && now - lastLoginTimestamps.value[MAC] < 500) {
        console.log(`设备${MAC} 500ms内已触发过登录，本次忽略`);
        return;
      }
      lastLoginTimestamps.value[MAC] = now;

      const device = deviceStore.getDeviceBymac(MAC);
      if (deviceStore.devices.length > 0 && !device.ipAddress) {
        const m = getMessage();
        m.error('未找到该地址对应的设备信息，请先将设备添加到系统中');
      }
      if (enableTransform && !transformed && strictMode) {
        const m = getMessage();
        m.error('NFC格式转换失败：请检查设备上报的Value是否满足转换规则');
        return; // 严格模式：拒绝继续
      }
      if (cardNumber) {
        authStore.loginByNFC(device.ipAddress!, cardNumber, MAC);
        // if (_rs) {
        //     if (typeof window.$message !== 'undefined') {

        //     }
        // }
      } else if (typeof window.$message !== 'undefined') {
        window.$message.error('未获取到卡号信息');
      }
    }
  });
  /* eslint-enable complexity */
};
// 取消订阅nfc 事件
export const uninitNFCListener = () => {
  const mqttStore = useMqttStore();
  mqttStore.unsubscribe(MQTT_TOPICS.NFC_CARD);
};
// 监听货柜报警信息
export const initCabinetAlarm = () => {
  const mqttStore = useMqttStore();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  return mqttStore.subscribe(MQTT_TOPICS.CABINET_ALARM, (payload, _topic) => {
    if (isDev) console.log('收到货柜报警消息：', payload);
    if (typeof window.$message !== 'undefined') {
      // window.$message.error("货柜报警");
    }
  });
};
// 取消订阅货柜报警信息
export const uninitCabinetAlarm = () => {
  const mqttStore = useMqttStore();
  mqttStore.unsubscribe(MQTT_TOPICS.CABINET_ALARM);
};

// 监听柜门状态
// 已删除：initCabinetDoorStatus/uninitCabinetDoorStatus（本设备无开关门能力）

// 一个订阅同时维护登录页的驱动状态和登录后的柜子状态。
export function initHeartbeatEvent() {
  stopHeartbeatEvent();
  const mqtt = useMqttStore();
  const devices = useDeviceStore();
  const health = useDriverHeartbeatStore();
  const updating = new Set<string>();
  const retries = new Map<string, { status: string; after: number }>();
  let nextLookup = 0;

  function syncCabinets() {
    health.subscriptionsReady = mqtt.client?.liveSubscriptionsReady() === true;
    health.tick();
    // 本机与代理断线时，不能据此把所有柜子写成离线。
    if (!health.connected || !health.subscriptionsReady) return;
    if (!devices.devices.length && health.now >= nextLookup) {
      nextLookup = Infinity;
      void devices.fetchDevices(true).finally(() => { nextLookup = performance.now() + 60_000; });
    }
    for (const device of devices.devices) {
      const mac = device.macAddress;
      if (!mac || updating.has(mac)) continue;
      const status = health.view(mac);
      const received = status.last?.session === health.session ? status.last.wall : undefined;
      const trackingAge = Math.max(health.wall - device.lastHeartbeat, health.now - (device.trackingSince ?? health.started));
      if (received === undefined && (!status.expired || trackingAge < HEARTBEAT_TIMEOUT_MS)) continue;
      const next = status.mqtt ? 'online' : 'offline';
      const retry = retries.get(mac);
      if (!retry && device.status === next && (received === undefined || device.lastHeartbeat === received)) continue;
      if (retry?.status === next && retry.after > health.now) continue;
      updating.add(mac);
      // 断网时服务端可能已经提交。恢复后即使本地状态相同，也要用最新状态重新确认。
      void devices.updateDevice({ mac, status: next, lastHeartbeat: received }, Boolean(retry))
        .then(saved => {
          if (saved) retries.delete(mac);
          else retries.set(mac, { status: next, after: performance.now() + 30_000 });
        })
        .finally(() => updating.delete(mac));
    }
  }
  mqtt.subscribe(MQTT_TOPICS.DEVICE_STATUS, (payload, topic) => {
    if (mqtt.client?.liveSubscriptionsReady() !== true) return;
    health.subscriptionsReady = true;
    if (health.receive(payload, topic)) syncCabinets();
  });
  const check = window.setInterval(syncCabinets, 1000);
  document.addEventListener('visibilitychange', syncCabinets);
  stopHeartbeat = () => {
    window.clearInterval(check);
    document.removeEventListener('visibilitychange', syncCabinets);
    mqtt.unsubscribe(MQTT_TOPICS.DEVICE_STATUS);
  };
}

// 订阅指静脉识别消息
export function initVeinLoginEvent() {
  const mqttStore = useMqttStore();
  const authStore = useAuthStore();
  const deviceStore = useDeviceStore();
  const lastLoginTimestamps = ref<Record<string, number>>({}); // 新增防抖记录

  return mqttStore.subscribe(MQTT_TOPICS.FINGER_VEIN_RECOGNITION, async payload => {
    const { MAC, FID } = payload;
    const now = Date.now();

    // 防抖检查
    if (lastLoginTimestamps.value[MAC] && now - lastLoginTimestamps.value[MAC] < 500) {
      console.log(`设备${MAC} 500ms内已触发过登录，本次忽略`);
      return;
    }
    lastLoginTimestamps.value[MAC] = now;

    const device = deviceStore.getDeviceBymac(MAC);
    if (device) {
      await authStore.loginByVein(FID, MAC);
    } else {
      console.log('未找到对应的设备信息,请先添加设备');
      speakText('未找到对应的设备信息,请先添加设备', 1.2);
    }
  });
}

// 在已有导入后添加以下代码
export function initFaceLoginEvent() {
  const mqttStore = useMqttStore();
  const authStore = useAuthStore();
  const message = getMessage();
  let isLogging = false; // 新增请求状态标志
  let lastCallTime = 0; // 新增时间戳记录

  return mqttStore.subscribe(
    MQTT_TOPICS.FACE_DETECTED,
    debounce(
      (payload: any) => {
        try {
          // 防重复调用检查
          if (isLogging || Date.now() - lastCallTime < 1000) {
            console.log('请求处理中或1秒内已触发，跳过本次请求');
            return;
          }
          if (payload.image?.length > 0) {
            isLogging = true; // 设置请求状态
            lastCallTime = Date.now(); // 记录请求时间
            authStore
              .loginByface(`data:image/png;base64,${payload.image[0]}`)
              .then(res => res)
              .catch(error => {
                message.error(`登录失败: ${error.message}`);
              })
              .finally(() => {
                // 1秒后重置状态，确保最小间隔
                setTimeout(() => {
                  isLogging = false;
                }, 1000);
              });
          }
        } catch (error) {
          console.error('处理MQTT消息失败:', error);
          message.error('人脸登录处理异常');
          isLogging = false;
        }
      },
      1000,
      { leading: true, trailing: false }
    )
  ); // 配置防抖参数
}

// 新增全局连接监听（位于文件末尾，避免 use-before-define）
export const initMqttConnection = () => {
  initNFCListener();
  initCabinetAlarm();
  initHeartbeatEvent(); // 心跳事件
  initVeinLoginEvent(); // 指静脉登录事件
  initFaceLoginEvent(); // 人脸识别登录事件
  // 保留连接治理与登录/设备类消息；RFID 标签解析下沉到业务页面
  // 注意：不在此处订阅 MQTT_TOPICS.RFID_TAGS，避免与页面内订阅互相覆盖
};
