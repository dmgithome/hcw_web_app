import { ref, watch } from 'vue';
import { debounce } from 'lodash-es';
import { normalizeEpc as normalizeEPC } from '@/utils/epc';
import { MQTT_TOPICS } from '~/src/settings/mqttTopic';
import { useMqttStore, useAuthStore, useDeviceStore, useInventoryStore, useSystemStore } from '~/src/store';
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
// checkInterval 改为内部变量，提供访问器避免导出可变绑定
// eslint-disable-next-line import/no-mutable-exports
let checkInterval: number | null = null;
export const getCheckInterval = () => checkInterval;
export const setCheckInterval = (v: number | null) => {
  checkInterval = v;
};
// 兼容旧代码：按名导出可变绑定
// eslint-disable-next-line import/no-mutable-exports
export { checkInterval };

// 新增全局连接监听（挪至文件末定义，避免 use-before-define）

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
        console.log(`设备${MAC} 3秒内已触发过登录，本次忽略`);
        return;
      }
      lastLoginTimestamps.value[MAC] = now;

      const device = deviceStore.getDeviceBymac(MAC);
      if (!device.ipAddress) {
        if (typeof window.$message !== 'undefined') {
          window.$message.error('未找到改地址对应的设备信息，请先将设备添加到系统中');
        }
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

// 订阅设备心跳消息 / 湿度
// 修改后的initHeartbeatEvent方法
export function initHeartbeatEvent() {
  const mqttStore = useMqttStore();
  const deviceStore = useDeviceStore();

  // 保持原有心跳扫描频率，避免改变业务时序
  setCheckInterval(
    window.setInterval(() => {
      const now = Date.now();
      deviceStore.devices.forEach(device => {
        if (now - device.lastHeartbeat > 30000) {
          // 30秒未收到心跳
          if (device.status === 'online') {
            // 仅在当前在线时更新
            deviceStore.updateDevice({
              mac: device.macAddress,
              status: 'offline'
            });
          }
        } else if (device.status === 'offline') {
          // 仅在当前离线时更新
          deviceStore.updateDevice({
            mac: device.macAddress,
            status: 'online'
          });
        }
      });
    }, 1000)
  );

  return mqttStore.subscribe(MQTT_TOPICS.CABINET_TEMPERATURE, payload => {
    const { MacAddress, IpAddress } = payload;
    if (isDev) console.log('设备心跳 payload', payload);
    // 更新store中的心跳设备信息
    deviceStore.updateHeartbeatDevice({ IpAddress, MacAddress });

    const device = deviceStore.getDeviceBymac(MacAddress);
    if (device) {
      const newStatus = device.status === 'offline' ? 'online' : device.status;
      deviceStore.updateDevice({
        mac: MacAddress,
        lastHeartbeat: Date.now(),
        status: newStatus
      });
    }
  });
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

export function initInventoryHandlers() {
  const inventoryStore = useInventoryStore();
  const systemStore = useSystemStore();
  const authStore = useAuthStore();
  const message = getMessage();

  // 统一解析设备标识为“MAC地址”的工具函数
  const resolveMAC = (payload: any): string | null => {
    try {
      const deviceStore = useDeviceStore();
      const devices = deviceStore.devices;

      // 1) 优先从常见字段读取
      const rawReader = payload?.ReaderId || payload?.MAC || payload?.MacAddress;
      const rawIP = payload?.IP || payload?.IpAddress || payload?.ip || payload?.ipAddress;

      // 2) 若reader看起来就是MAC并且能命中，则直接返回
      if (typeof rawReader === 'string') {
        const hit = devices.find(d => d.macAddress === rawReader);
        if (hit) return hit.macAddress;
      }

      // 3) 若只有IP，尝试用IP映射到设备，再返回其MAC
      if (typeof rawIP === 'string') {
        const byIP = devices.find(d => d.ipAddress === rawIP);
        if (byIP) return byIP.macAddress;

        // 某些设备会把MAC塞在“IP”字段里，做一次兜底匹配
        const maybeMac = devices.find(d => d.macAddress === rawIP);
        if (maybeMac) return maybeMac.macAddress;
      }

      // 4) 兜底：若能拿到原始reader或IP，直接回传以保证兼容测试与早期设备
      if (typeof rawReader === 'string' && rawReader) return rawReader;
      if (typeof rawIP === 'string' && rawIP) return rawIP;

      // 5) 最终失败
      return null;
    } catch (e) {
      console.error('[MQTT] 解析设备标识失败:', e, 'payload=', payload);
      return null;
    }
  };

  // 添加MQTT标签消息计数器，按设备MAC地址分别计数
  const mqttTagMessageCount = ref<Record<string, number>>({});

  // 为每个MAC地址创建独立的消息队列，确保消息按顺序处理
  const messageQueues = ref<Record<string, Array<{ payload: any; topic: string }>>>({});
  const processingFlags = ref<Record<string, boolean>>({});

  // === 性能优化：条件检查缓存 ===
  // 缓存当前模式（保留占位，避免频繁读取）

  // 按MAC地址缓存的 conditional check
  const conditionalCache = new Map<string, boolean>();

  // 批量更新累加器 - 减少频繁的响应式更新
  const batchUpdates = {
    currentRFIDCount: 0
  };

  // 防抖的批量更新函数
  const debouncedBatchUpdate = debounce(() => {
    if (batchUpdates.currentRFIDCount > 0) {
      inventoryStore.currentRFIDCount += batchUpdates.currentRFIDCount;
      batchUpdates.currentRFIDCount = 0;
    }
  }, 100); // 100ms防抖，平衡实时性和性能

  // 更新处理缓存
  const updateProcessingCache = () => {
    // no-op: 仅用于触发条件缓存刷新
  };

  // 初始化缓存
  updateProcessingCache();

  // 监听系统设置变化，更新缓存
  watch(() => systemStore.inventoryType, updateProcessingCache);
  watch(() => systemStore.systemSettings?.inventoryCountingMethod, updateProcessingCache);

  // === 性能优化：批量计数更新（已简化） ===

  // EPC 规范化：改为使用统一工具函数（仅两种合规格式，其它原样返回）

  // 原子化计数器管理器
  class AtomicCounter {
    private counters: Map<string, number> = new Map();

    private locks: Map<string, boolean> = new Map();

    // 原子化递增
    increment(MAC: string): number {
      const lockKey = `counter_${MAC}`;
      if (this.locks.get(lockKey)) {
        // 如果锁被占用，直接返回当前值（避免阻塞）
        return this.counters.get(MAC) || 0;
      }

      this.locks.set(lockKey, true);
      try {
        const current = this.counters.get(MAC) || 0;
        const newValue = current + 1;
        this.counters.set(MAC, newValue);
        return newValue;
      } finally {
        this.locks.delete(lockKey);
      }
    }

    // 原子化重置
    reset(MAC: string): void {
      const lockKey = `counter_${MAC}`;
      this.locks.set(lockKey, true);
      try {
        this.counters.set(MAC, 0);
      } finally {
        this.locks.delete(lockKey);
      }
    }

    // 获取当前值
    get(MAC: string): number {
      return this.counters.get(MAC) || 0;
    }

    // 获取所有计数器
    getAll(): Record<string, number> {
      const result: Record<string, number> = {};
      this.counters.forEach((value, key) => {
        result[key] = value;
      });
      return result;
    }

    // 清理指定MAC的计数器
    clear(MAC: string): void {
      this.counters.delete(MAC);
      this.locks.delete(`counter_${MAC}`);
    }

    // 清理所有计数器
    clearAll(): void {
      this.counters.clear();
      this.locks.clear();
    }
  }

  // 已移除全盘状态机

  // 创建原子化计数器实例
  const atomicCounter = new AtomicCounter();

  // 串行处理消息的函数
  const processMessageQueue = async (MAC: string) => {
    if (processingFlags.value[MAC]) {
      return; // 正在处理中，跳过
    }

    const queue = messageQueues.value[MAC];
    if (!queue || queue.length === 0) {
      return; // 队列为空，跳过
    }

    processingFlags.value[MAC] = true;

    try {
      /* eslint-disable no-await-in-loop */
      while (queue.length > 0) {
        const item = queue.shift();
        if (item) {
          await processRFIDTagMessage(item.payload, item.topic);
        }
      }
      /* eslint-enable no-await-in-loop */
    } catch (error) {
      console.error(`处理MAC ${MAC} 的消息队列时发生错误:`, error);
    } finally {
      processingFlags.value[MAC] = false;
    }
  };

  // 处理单个RFID标签消息的函数（使用函数声明以避免 use-before-define）
  async function processRFIDTagMessage(payload: any, _topic: string) {
    const rawEPC = payload?.EPC;
    const MAC = resolveMAC(payload);

    if (!MAC) {
      message?.error?.('无法识别设备标识（MAC/IP），已忽略该标签消息');
      console.warn('[MQTT][RFID_TAGS] 未能解析MAC，payload=', payload);
      return;
    }

    // 使用缓存的条件检查结果
    const isRightInventory =
      systemStore.inventoryType === 'home' ||
      systemStore.inventoryType === 'other' ||
      systemStore.inventoryType === 'hasReturn';
    const isRFIDMode = systemStore.systemSettings?.inventoryCountingMethod === 'RFIDReader';
    const shouldProcess = conditionalCache.get(MAC) ?? (isRightInventory && isRFIDMode);

    if (!shouldProcess) return;

    // 使用新的EPC规范化规则
    const EPC = normalizeEPC(rawEPC);

    // 使用原子化计数器
    const mqttCount = atomicCounter.increment(MAC);

    // 优化：使用Set进行O(1)去重检查，而不是Array.includes()的O(n)
    if (!inventoryStore.inStockCabinet[MAC]) {
      // 初始化时使用Set，但保持数组格式以兼容现有接口
      inventoryStore.inStockCabinet[MAC] = {
        MAC,
        userID: Number(authStore.userInfo.userId),
        RFID: [EPC],
        _rfidSet: new Set([EPC]) // 添加内部Set用于快速去重
      };
      batchUpdates.currentRFIDCount = 1;
      debouncedBatchUpdate(); // 触发防抖批量更新
    } else {
      const cabinet = inventoryStore.inStockCabinet[MAC];

      // 关键修复：检查Set和数组是否同步
      if (!cabinet.rfidSet) {
        cabinet.rfidSet = new Set(cabinet.RFID);
      } else if (cabinet.rfidSet.size !== cabinet.RFID.length) {
        console.warn(
          `Set和数组不同步，重建Set - MAC: ${MAC}, Set大小: ${cabinet.rfidSet.size}, 数组长度: ${cabinet.RFID.length}`
        );
        cabinet.rfidSet = new Set(cabinet.RFID);
      }

      // 使用Set进行O(1)去重检查
      if (!cabinet.rfidSet.has(EPC)) {
        cabinet.rfidSet.add(EPC);
        cabinet.RFID.push(EPC); // 保持数组同步
        batchUpdates.currentRFIDCount += 1;
        debouncedBatchUpdate(); // 触发防抖批量更新
      }
    }

    // 同步原子化计数器到响应式变量（用于调试显示）
    mqttTagMessageCount.value[MAC] = mqttCount;
  }

  // 处理RFID标签消息（入队）
  const handleRFIDTags = (payload: any, _topic: string) => {
    const MAC = resolveMAC(payload);

    if (!MAC) {
      message?.error?.('无法识别设备标识（MAC/IP），RFID消息入队失败');
      console.warn('[MQTT][RFID_TAGS] 未能解析MAC，payload=', payload);
      return;
    }

    // 初始化队列
    if (!messageQueues.value[MAC]) {
      messageQueues.value[MAC] = [];
    }

    // 将消息加入队列
    messageQueues.value[MAC].push({ payload, topic });

    // 异步处理队列（优先使用微任务，减少宏任务调度开销）
    if (typeof queueMicrotask === 'function') {
      queueMicrotask(() => processMessageQueue(MAC));
    } else {
      Promise.resolve().then(() => processMessageQueue(MAC));
    }
  };

  // 已删除：全盘盘点结果处理与上下文判定（仅保留读码盘/扫码）

  // 已移除全盘完成/停止处理与一致性校验

  // 已移除盘点开始/等待队列/清空数据等全盘辅助函数

  // 重置计数器（保留实现以备后续调试复用）
  // function resetInventoryCounters(MAC: string) {
  //   atomicCounter.reset(MAC);
  //   mqttTagMessageCount.value[MAC] = 0;
  //   // 不清空消息队列，让剩余的消息继续处理
  // }

  // 暴露全局调试对象，便于在控制台排查（不会影响业务逻辑）
  try {
    if (typeof window !== 'undefined') {
      (window as any).mqttStore = {
        messageQueue: messageQueues.value,
        atomicCounter
      };
    }
  } catch (_) {
    // 忽略
  }

  return { handleRFIDTags, mqttTagMessageCount, messageQueues, processingFlags, atomicCounter };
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
  initDeviceDriverStatusEvent(); // 设备驱动状态
  // 保留连接治理与登录/设备类消息；RFID 标签解析下沉到业务页面
  // 注意：不在此处订阅 MQTT_TOPICS.RFID_TAGS，避免与页面内订阅互相覆盖
};

// 订阅设备驱动连接状态 device/connection/status/#
export function initDeviceDriverStatusEvent() {
  const mqttStore = useMqttStore();
  const deviceStore = useDeviceStore();
  // 统一解析 MAC（允许从 topic 或 payload 解析）
  const parseMacFromTopic = (topic: string) => {
    // 兼容两种路径：device/connection/<mac> 或 device/connection/status/<mac>
    const parts = topic.split('/').filter(Boolean);
    if (parts.length >= 3 && parts[0] === 'device' && parts[1] === 'connection') {
      // 优先最后一段
      return parts[parts.length - 1] || '';
    }
    return '';
  };
  return mqttStore.subscribe(MQTT_TOPICS.DEVICE_STATUS, (payload: any, topic: string) => {
    if (isDev) console.log('[MQTT][DEVICE_STATUS] recv', topic, payload);
    const mac = payload?.ReaderId || parseMacFromTopic(topic);
    if (!mac) return;
    const ts = typeof payload?.Timestamp === 'number' ? payload.Timestamp : Date.now();
    deviceStore.updateDeviceDriverStatus(mac, {
      timestamp: ts,
      mqtt: payload?.mqtt,
      mcnfc: payload?.mcnfc,
      xinlian: payload?.xinlian
    });
  });
}
