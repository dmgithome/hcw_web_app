import { Ref, ref, watch } from 'vue';
import { MQTT_TOPICS } from '~/src/settings/mqttTopic';
import { useMqttStore, useAuthStore, useDeviceStore, useInventoryStore, useSystemStore } from '~/src/store';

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

const message = getMessage();
const isDev = import.meta.env.DEV;
import { highFrequencyLock, highFrequencyUnlock, nfcLogin } from './service/api';
import { speakText } from './utils/speechUtils';
import { debounce } from 'lodash-es';
import dayjs from 'dayjs';

export let checkInterval: number | null = null; // 明确类型声明

// 新增全局连接监听
export const initMqttConnection = () => {
  initNFCListener();
  initCabinetDoorStatus();
  initCabinetAlarm();
  initHeartbeatEvent(); // 心跳事件
  initVeinLoginEvent(); // 指静脉登录事件
  initFaceLoginEvent(); // 人脸识别登录事件

  const inventoryStore = useInventoryStore();
  const { handleRFIDTags, handleInventoryResult } = initInventoryHandlers();

  const mqttStore = useMqttStore();

  // 订阅RFID标签
  mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, handleRFIDTags);
  // 订阅盘点结果
  mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_END, handleInventoryResult);
};

// Move store initializations inside functions NFC
export const initNFCListener = () => {
  const mqttStore = useMqttStore();
  const deviceStore = useDeviceStore();
  const lastLoginTimestamps = ref<Record<string, number>>({}); // 新增防抖记录

  return mqttStore.subscribe(MQTT_TOPICS.NFC_CARD, async (payload, topic) => {
    if (isDev) console.log('收到nfc消息：', payload);
    const systemStore = useSystemStore();
    const authStore = useAuthStore();

    if (systemStore.getNfcAuthStatus === 'registering') {
      // 假设卡号在 payload 中，根据实际情况修改为您的卡号字段名称或路径
      const { Value: cardNumber } = payload;
      if (cardNumber) {
        systemStore.setNfcCardNumber(cardNumber);
        // if (typeof window.$message !== 'undefined') {
        //     // window.$message.success(`检测到新卡号: ${cardNumber}`);
        // }
      }
    } else if (systemStore.getNfcAuthStatus === 'logging') {
      const { ReaderId: MAC, Value: cardNumber } = payload;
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
};
// 取消订阅nfc 事件
export const uninitNFCListener = () => {
  const mqttStore = useMqttStore();
  mqttStore.unsubscribe(MQTT_TOPICS.NFC_CARD);
};
// 监听货柜报警信息
export const initCabinetAlarm = () => {
  const mqttStore = useMqttStore();
  return mqttStore.subscribe(MQTT_TOPICS.CABINET_ALARM, (payload, topic) => {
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
export function initCabinetDoorStatus() {
  const mqttStore = useMqttStore();
  const inventoryStore = useInventoryStore();
  const lastCloseTimestamps = ref<Record<string, number>>({}); // 将防抖变量提升到函数作用域

  return mqttStore.subscribe(MQTT_TOPICS.CABINET_DOOR_STATUS, async (payload: any, topic: string) => {
    console.log('收到柜门消息：', payload, topic);
    const systemStore = useSystemStore();
    const deviceStore = useDeviceStore();
    const topicParts = topic.split('/');
    const deviceAddress = topicParts[2];
    const MAC = deviceAddress;
    const { Status } = payload; // 移除了Timestamp解构
    // 使用dayjs获取当前时间 2023-10-19 14:32:00
    const currentTimestamp = dayjs().format('YYYY-MM-DD HH:mm:ss');
    if (Status === 'opened') {
      inventoryStore.addOpenTime(currentTimestamp, MAC);

      // 我需要判断systemStore.systemSettings.takeAndReturnSettings ==="surgerytakeReturn"？
      if (systemStore.systemSettings?.takeReturnPage === 'surgerytakeReturn') {
        return;
      }

      // 扫码模式下打开弹窗
      if (
        systemStore.systemSettings?.inventoryCountingMethod === 'scanner' &&
        (systemStore.inventoryType === 'home' || systemStore.inventoryType === 'other')
      ) {
        inventoryStore.showScanDialog = true;
        inventoryStore.updateScanProgress(1); // 开门步骤
      } else if (systemStore.inventoryType === 'hasReturn') {
        inventoryStore.updateScanProgress(2); // 开门步骤
      } else if (
        systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID' ||
        systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID'
      ) {
        // 需要调用停止盘点的接口
        if (systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID') {
          await highFrequencyUnlock(deviceStore.getDeviceBymac(MAC).ipAddress!);
          await inventoryStore.stopInventory(MAC);
        } else {
          await inventoryStore.stopHighFrequencyInventory(MAC);
        }
      }
    } else if (Status === 'closed') {
      const now = Date.now();

      // 防抖检查（应在业务逻辑前）
      if (lastCloseTimestamps.value[MAC] && now - lastCloseTimestamps.value[MAC] < 500) {
        console.log(`设备 ${MAC} 500ms内已触发关门事件，跳过处理`);
        return;
      }

      // 我需要判断systemStore.systemSettings.takeAndReturnSettings ==="surgerytakeReturn"？
      // if(systemStore.systemSettings?.takeReturnPage === "surgerytakeReturn" && systemStore.inventoryType === 'surgeryMode'){
      //     return;
      // }

      lastCloseTimestamps.value[MAC] = now;
      inventoryStore.addCloseTime(currentTimestamp, MAC);
      if (
        systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID' ||
        (systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID' &&
          !['inbound', 'validate'].includes(systemStore.inventoryType))
      ) {
        if (isDev) console.log('开始盘点');
        // setTimeout(async () => {
        //     let _rs = await inventoryStore.startInventory(MAC)
        // }, 100);
        if (systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID') {
          await inventoryStore.startInventory(MAC);
        } else if (systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID') {
          await highFrequencyLock(deviceStore.getDeviceBymac(MAC).ipAddress!);
          await inventoryStore.startHighFrequencyInventory(MAC, 'Quick');
        }
      } else if (systemStore.systemSettings?.inventoryCountingMethod === 'scanner') {
        inventoryStore.updateScanProgress(4); // 关门步骤
      } else if (
        ['inbound', 'validate'].includes(systemStore.inventoryType) &&
        systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID'
      ) {
        // 高频盘点时采用全盘
        await inventoryStore.startHighFrequencyInventory(MAC, 'Full');
      } else if (systemStore.inventoryType === 'hasReturn') {
        inventoryStore.updateScanProgress(3); // 关门步骤
      }
    }
  });
}

// 取消订阅柜门状态
export const uninitCabinetDoorStatus = () => {
  const mqttStore = useMqttStore();
  return mqttStore.unsubscribe(MQTT_TOPICS.CABINET_DOOR_STATUS);
};

// 订阅设备心跳消息 / 湿度
// 修改后的initHeartbeatEvent方法
export function initHeartbeatEvent() {
  const mqttStore = useMqttStore();
  const deviceStore = useDeviceStore();

  // 保持原有心跳扫描频率，避免改变业务时序
  checkInterval = window.setInterval(() => {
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
  }, 1000);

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
      const _rs = await authStore.loginByVein(FID, MAC);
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
  let shouldProcessRFID = false;
  let cachedInventoryType = '';
  let cachedCountingMethod = '';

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

  // 预编译正则表达式 - 优化字符串处理性能
  const precompiledRegex = {
    whitespace: /\s+/g,
    trailingZeros: /0{2}$/,
    pad18: /^.{0,18}$/ // 用于验证长度
  };

  // 更新处理缓存
  const updateProcessingCache = () => {
    cachedInventoryType = systemStore.inventoryType;
    cachedCountingMethod = systemStore.systemSettings?.inventoryCountingMethod || '';
    shouldProcessRFID =
      (cachedInventoryType === 'home' || cachedInventoryType === 'other') &&
      (cachedCountingMethod === 'ultraHighFrequencyRFID' || cachedCountingMethod === 'highFrequencyRFID');
  };

  // 初始化缓存
  updateProcessingCache();

  // 监听系统设置变化，更新缓存
  const unwatchInventoryType = watch(() => systemStore.inventoryType, updateProcessingCache);
  const unwatchSystemSettings = watch(() => systemStore.systemSettings?.inventoryCountingMethod, updateProcessingCache);

  // === 性能优化：批量计数更新 ===
  const batchCountUpdates = ref<Record<string, number>>({});
  const batchUpdateTimers = ref<Record<string, NodeJS.Timeout>>({});

  const batchCountUpdate = (MAC: string) => {
    if (!batchCountUpdates.value[MAC]) {
      batchCountUpdates.value[MAC] = 0;
    }
    batchCountUpdates.value[MAC]++;

    // 防抖更新，100ms内合并多次更新
    if (batchUpdateTimers.value[MAC]) {
      clearTimeout(batchUpdateTimers.value[MAC]);
    }

    batchUpdateTimers.value[MAC] = setTimeout(() => {
      const count = batchCountUpdates.value[MAC] || 0;
      if (count > 0) {
        inventoryStore.currentRFIDCount += count;
        batchCountUpdates.value[MAC] = 0;
      }
    }, 100);
  };

  // === 性能优化：简化计数器 ===
  const simpleCounters = ref<Record<string, number>>({});

  // === EPC 规范化：根据用户规则实现 ===
  const normalizeEPC = (raw: any): string => {
    try {
      let s = String(raw ?? '').replace(/\s+/g, '');
      // 规则A：若以0开头，则删除最多6个前导0（满足“删除6个0”的要求；不足6个则删尽）
      if (s.startsWith('0')) {
        s = s.replace(/^0{1,6}/, '');
      }
      // 规则B（原有）：若以“00”结尾，去掉一组末尾00
      s = s.replace(/0{2}$/, '');
      // 规则C：长度统一为18位；过长取末18位，过短左侧补0
      if (s.length > 18) s = s.slice(-18);
      if (s.length < 18) s = s.padStart(18, '0');
      return s;
    } catch (e) {
      console.warn('[MQTT][normalizeEPC] 规范化失败，返回原值', raw, e);
      return String(raw ?? '');
    }
  };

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

  // 统一的盘点状态管理器
  class InventoryStateManager {
    // 盘点状态枚举
    static readonly STATES = {
      STARTED: 'started', // 盘点开始
      COMPLETED: 'completed', // 盘点完成
      STOPPED: 'stopped', // 盘点停止
      IDLE: 'idle' // 空闲状态
    };

    // 解析IsStopped状态
    static parseIsStopped(IsStopped: string | boolean): string {
      if (IsStopped === '') {
        return this.STATES.STARTED;
      } else if (IsStopped === false) {
        return this.STATES.COMPLETED;
      } else if (IsStopped === true) {
        return this.STATES.STOPPED;
      }
      return this.STATES.IDLE;
    }

    // 判断是否为盘点开始
    static isStarted(IsStopped: string | boolean): boolean {
      return IsStopped === '';
    }

    // 判断是否为盘点完成
    static isCompleted(IsStopped: string | boolean): boolean {
      return IsStopped !== '' && IsStopped === false;
    }

    // 判断是否为盘点停止
    static isStopped(IsStopped: string | boolean): boolean {
      return IsStopped !== '' && IsStopped === true;
    }

    // 获取状态描述
    static getStateDescription(IsStopped: string | boolean): string {
      const state = this.parseIsStopped(IsStopped);
      switch (state) {
        case this.STATES.STARTED:
          return '盘点开始';
        case this.STATES.COMPLETED:
          return '盘点完成';
        case this.STATES.STOPPED:
          return '盘点停止';
        default:
          return '未知状态';
      }
    }

    // 重置指定MAC地址的状态
    static resetState(MAC: string): void {
      console.log(`重置MAC ${MAC} 的盘点状态`);
      // 这里可以添加特定MAC地址的状态重置逻辑
      // 由于状态管理器主要是静态方法，我们可以在这里添加特定逻辑
    }
  }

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
      while (queue.length > 0) {
        const message = queue.shift();
        if (message) {
          await processRFIDTagMessage(message.payload, message.topic);
        }
      }
    } catch (error) {
      console.error(`处理MAC ${MAC} 的消息队列时发生错误:`, error);
    } finally {
      processingFlags.value[MAC] = false;
    }
  };

  // 处理单个RFID标签消息的函数
  const processRFIDTagMessage = async (payload: any, topic: string) => {
    const rawEPC = payload?.EPC;
    const MAC = resolveMAC(payload);

    if (!MAC) {
      message?.error?.('无法识别设备标识（MAC/IP），已忽略该标签消息');
      console.warn('[MQTT][RFID_TAGS] 未能解析MAC，payload=', payload);
      return;
    }

    // 使用缓存的条件检查结果
    const shouldProcess =
      conditionalCache.get(MAC) ??
      ((
        systemStore.inventoryType === 'home' ||
        systemStore.inventoryType === 'other' ||
        systemStore.inventoryType === 'hasReturn' ||
        systemStore.inventoryType === 'surgeryMode'
      ) &&
        (systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID' ||
          systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID'));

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
      if (!cabinet._rfidSet) {
        cabinet._rfidSet = new Set(cabinet.RFID);
      } else if (cabinet._rfidSet.size !== cabinet.RFID.length) {
        console.warn(
          `Set和数组不同步，重建Set - MAC: ${MAC}, Set大小: ${cabinet._rfidSet.size}, 数组长度: ${cabinet.RFID.length}`
        );
        cabinet._rfidSet = new Set(cabinet.RFID);
      }

      // 使用Set进行O(1)去重检查
      if (!cabinet._rfidSet.has(EPC)) {
        cabinet._rfidSet.add(EPC);
        cabinet.RFID.push(EPC); // 保持数组同步
        batchUpdates.currentRFIDCount++;
        debouncedBatchUpdate(); // 触发防抖批量更新
      }
    }

    // 同步原子化计数器到响应式变量（用于调试显示）
    mqttTagMessageCount.value[MAC] = mqttCount;
  };

  // 处理RFID标签消息（入队）
  const handleRFIDTags = (payload: any, topic: string) => {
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

  // 判断是否在有效盘点上下文
  const isValidInventoryContext = () => {
    const isRFIDMethod =
      systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID' ||
      systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID';
    const isValidType =
      systemStore.inventoryType === 'home' ||
      systemStore.inventoryType === 'other' ||
      systemStore.inventoryType === 'hasReturn' ||
      systemStore.inventoryType === 'surgeryMode';
    return isRFIDMethod && isValidType;
  };

  // 处理盘点结果
  const handleInventoryResult = async (payload: any) => {
    const MAC = resolveMAC(payload);
    const { IsStopped = '', Type, Message: rawMessage } = payload;

    if (!MAC) {
      message?.error?.('无法识别设备标识（MAC/IP），盘点结果无法处理');
      console.warn('[MQTT][inventory_status] 未能解析MAC，payload=', payload);
      return;
    }

    // 使用统一的状态管理器（优先解析 IsStopped，兼容 Type/Message 字段）
    let state = InventoryStateManager.parseIsStopped(IsStopped);

    if (state === InventoryStateManager.STATES.IDLE) {
      const normalizedType = typeof Type === 'string' ? Type.toLowerCase() : '';
      const messageText = typeof rawMessage === 'string' ? rawMessage : '';

      if (normalizedType.includes('start') || messageText.includes('盘存开始') || messageText.includes('盘点开始')) {
        state = InventoryStateManager.STATES.STARTED;
      } else if (
        normalizedType.includes('end') ||
        normalizedType.includes('finish') ||
        messageText.includes('盘存正常结束') ||
        messageText.includes('盘存结束') ||
        messageText.includes('盘点结束')
      ) {
        state = InventoryStateManager.STATES.COMPLETED;
      } else if (normalizedType.includes('stop') || messageText.includes('盘存被停止') || messageText.includes('盘点被停止')) {
        state = InventoryStateManager.STATES.STOPPED;
      }
    }

    if (isDev) {
      console.log('[MQTT][inventory_status] payload=', payload, 'parsedState=', state);
    }

    const mappedStateValue:
      | ''
      | boolean
      | undefined =
      state === InventoryStateManager.STATES.STARTED
        ? ''
        : state === InventoryStateManager.STATES.COMPLETED
        ? false
        : state === InventoryStateManager.STATES.STOPPED
        ? true
        : undefined;

    const stateDescription =
      mappedStateValue === undefined
        ? InventoryStateManager.getStateDescription(IsStopped)
        : InventoryStateManager.getStateDescription(mappedStateValue);

    if (isDev) console.log('收到盘点结果：', payload, `状态: ${stateDescription}`);

    // 检查是否在有效的盘点模式与方式下
    const isValidInventoryMode = isValidInventoryContext();

    switch (state) {
      case InventoryStateManager.STATES.COMPLETED:
        if (isValidInventoryMode) {
          await handleInventoryCompleted(MAC);
        } else {
          message?.warning?.(
            `收到盘点完成，但当前模式(${systemStore.inventoryType})/方式(${systemStore.systemSettings?.inventoryCountingMethod})不处理结果`
          );
        }
        break;

      case InventoryStateManager.STATES.STOPPED:
        await handleInventoryStopped(MAC);
        break;

      case InventoryStateManager.STATES.STARTED:
        await handleInventoryStarted(MAC);
        break;

      default:
        console.warn(`未知的盘点状态: ${IsStopped}`);
        message?.warning?.('收到未知的盘点状态消息，已记录日志');
    }
  };

  // 处理盘点完成
  const handleInventoryCompleted = async (MAC: string) => {
    console.log(`开始处理盘点完成 - MAC: ${MAC}`);

    // 等待消息队列处理完成
    await waitForQueueCompletion(MAC);

    // 数据一致性验证
    const validation = validateDataConsistency(MAC);
    if (!validation.isValid) {
      console.error(`MAC ${MAC} 数据一致性验证失败:`, validation.errors);
      if (message && typeof message.error === 'function') {
        message.error(`数据验证失败，盘点结果可能不完整`);
      }
      // 即使验证失败，也继续处理，但记录警告
    }

    // 获取盘点到的标签数量
    const tagCount = inventoryStore.inStockCabinet[MAC]?.RFID?.length || 0;
    const mqttMessageCount = atomicCounter.get(MAC);

    console.log(`盘点结束，共盘到 ${tagCount} 个标签`);
    console.log(`盘点期间收到 ${mqttMessageCount} 条MQTT标签消息`);

    // 显示盘点调试信息
    console.log(
      `盘点完成 - MAC: ${MAC}, 盘到标签: ${tagCount}, MQTT消息: ${mqttMessageCount}, 当前计数: ${inventoryStore.currentRFIDCount}`
    );

    try {
      const success = await inventoryStore.getInventoryResultByRFID(
        MAC,
        inventoryStore.inStockCabinet[MAC]?.RFID || []
      );
      success && (inventoryStore.showInventory = true);
    } catch (e) {
      const errorMessage = e && typeof e === 'object' && 'message' in e ? e.message : String(e);
      console.error('getInventoryResultByRFID调用失败:', e);
      console.error('错误详情:', {
        errorMessage,
        errorType: typeof e,
        errorKeys: e && typeof e === 'object' ? Object.keys(e) : [],
        stack: e && typeof e === 'object' && 'stack' in e ? e.stack : undefined
      });
      // 安全地使用message对象
      if (message && typeof message.error === 'function') {
        message.error(`处理失败: ${errorMessage}`);
      } else {
        console.error(`处理失败: ${errorMessage}`);
      }
    } finally {
      inventoryStore.loadingVisible = false;
    }
  };

  // 数据一致性验证函数
  const validateDataConsistency = (MAC: string) => {
    const errors: string[] = [];
    const cabinet = inventoryStore.inStockCabinet[MAC];

    if (!cabinet) {
      errors.push(`未找到MAC ${MAC} 的柜子数据`);
      return { isValid: false, errors };
    }

    // 检查Set和数组同步
    if (cabinet._rfidSet && cabinet._rfidSet.size !== cabinet.RFID.length) {
      errors.push(`Set和数组不同步: Set大小=${cabinet._rfidSet.size}, 数组长度=${cabinet.RFID.length}`);
    }

    // 检查重复的RFID标签
    const uniqueRFIDs = new Set(cabinet.RFID);
    if (uniqueRFIDs.size !== cabinet.RFID.length) {
      errors.push(`存在重复的RFID标签: 唯一数量=${uniqueRFIDs.size}, 总数量=${cabinet.RFID.length}`);
    }

    // 检查计数器一致性
    const mqttCount = atomicCounter.get(MAC);
    const rfidCount = cabinet.RFID.length;
    if (Math.abs(mqttCount - rfidCount) > 10) {
      // 允许一定的误差范围
      errors.push(`MQTT消息计数与RFID标签数量差异过大: MQTT=${mqttCount}, RFID=${rfidCount}`);
    }

    // 检查消息队列是否真的清空
    const remainingMessages = messageQueues.value[MAC]?.length || 0;
    if (remainingMessages > 0) {
      errors.push(`消息队列未完全清空: 剩余${remainingMessages}条消息`);
    }

    // 检查待处理的批量更新
    if (batchUpdates.currentRFIDCount > 0) {
      errors.push(`仍有待处理的批量更新: ${batchUpdates.currentRFIDCount}`);
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  };

  // 处理盘点停止
  const handleInventoryStopped = async (MAC: string) => {
    console.log(`盘点被停止: ${MAC}`);
    await clearInventoryData(MAC);
  };

  // 处理盘点开始
  const handleInventoryStarted = async (MAC: string) => {
    console.log(`盘点开始: ${MAC}`);
    resetInventoryCounters(MAC);

    if (
      systemStore.systemSettings?.inventoryCountingMethod !== 'scanner' &&
      (systemStore.inventoryType === 'home' || systemStore.inventoryType === 'other')
    ) {
      inventoryStore.loadingVisible = true;
    }
  };

  // 等待消息队列处理完成
  const waitForQueueCompletion = async (MAC: string) => {
    const startTime = Date.now();
    let lastQueueLength = messageQueues.value[MAC]?.length || 0;
    let stagnantCount = 0;
    const maxStagnantChecks = 50; // 5秒无进展后超时 (50 * 100ms)

    console.log(`开始等待MAC ${MAC} 的消息队列处理完成，初始队列长度: ${lastQueueLength}`);

    while (true) {
      const currentQueueLength = messageQueues.value[MAC]?.length || 0;
      const isProcessing = processingFlags.value[MAC];
      const hasPendingBatchUpdates = batchUpdates.currentRFIDCount > 0;
      const cabinet = inventoryStore.inStockCabinet[MAC];
      const setArraySync = cabinet ? (cabinet._rfidSet?.size || 0) === cabinet.RFID.length : true;

      // 检查是否所有条件都满足
      const queueEmpty = currentQueueLength === 0;
      const notProcessing = !isProcessing;
      const noPendingUpdates = !hasPendingBatchUpdates;
      const dataConsistent = setArraySync;

      console.log(
        `MAC ${MAC} 队列状态 - 长度: ${currentQueueLength}, 处理中: ${isProcessing}, 待处理更新: ${hasPendingBatchUpdates}, 数据同步: ${setArraySync}`
      );

      if (queueEmpty && notProcessing && noPendingUpdates && dataConsistent) {
        console.log(`MAC ${MAC} 的消息队列已完全处理完成，数据同步正常`);
        break;
      }

      // 检查队列长度是否有变化
      if (currentQueueLength === lastQueueLength && !hasPendingBatchUpdates) {
        stagnantCount++;
        if (stagnantCount >= maxStagnantChecks) {
          console.error(
            `MAC ${MAC} 的消息队列处理停滞 ${
              maxStagnantChecks * 100
            }ms，强制终止。剩余消息: ${currentQueueLength}, 待处理更新: ${hasPendingBatchUpdates}, 数据同步: ${setArraySync}`
          );
          break;
        }
      } else {
        stagnantCount = 0;
        lastQueueLength = currentQueueLength;
      }

      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const finalQueueLength = messageQueues.value[MAC]?.length || 0;
    const finalCabinet = inventoryStore.inStockCabinet[MAC];
    const finalSyncStatus = finalCabinet ? (finalCabinet._rfidSet?.size || 0) === finalCabinet.RFID.length : true;

    if (finalQueueLength > 0 || batchUpdates.currentRFIDCount > 0 || !finalSyncStatus) {
      const warnMsg =
        `MAC ${MAC} 的消息队列在盘点结束时仍有未处理的项目 - 剩余消息: ${finalQueueLength}, 待处理更新: ${batchUpdates.currentRFIDCount}, 数据同步: ${finalSyncStatus}`;
      console.error(warnMsg);
      message?.warning?.(warnMsg);
    }
  };

  // 清空盘点数据
  const clearInventoryData = async (MAC: string) => {
    console.log(`开始清空MAC ${MAC} 的盘点数据`);

    try {
      // 强制清空消息队列
      messageQueues.value[MAC] = [];
      processingFlags.value[MAC] = false;

      // 清空待处理的批量更新
      batchUpdates.currentRFIDCount = 0;

      // 清空盘点数据
      if (inventoryStore.inStockCabinet[MAC]) {
        const cabinet = inventoryStore.inStockCabinet[MAC];
        console.log(
          `清空前MAC ${MAC} 的RFID数据: 数组长度=${cabinet.RFID.length}, Set大小=${cabinet._rfidSet?.size || 0}`
        );

        cabinet.RFID = [];
        if (cabinet._rfidSet) {
          cabinet._rfidSet.clear();
          delete cabinet._rfidSet; // 删除引用
        }
        inventoryStore.currentRFIDCount = 0;
      }

      if (inventoryStore.inventoryInfo[MAC]) {
        inventoryStore.inventoryInfo[MAC].isProcessing = false;
      }

      // 清空原子化计数器
      atomicCounter.clear(MAC);
      mqttTagMessageCount.value[MAC] = 0;
      conditionalCache.delete(MAC); // 清空条件缓存

      // 清空批量更新计时器
      if (batchUpdateTimers.value[MAC]) {
        clearTimeout(batchUpdateTimers.value[MAC]);
        delete batchUpdateTimers.value[MAC];
      }
      if (batchCountUpdates.value[MAC]) {
        delete batchCountUpdates.value[MAC];
      }

      console.log(`MAC ${MAC} 的盘点数据已清空`);
    } catch (error) {
      console.error(`清空MAC ${MAC} 的盘点数据时发生错误:`, error);
      message?.error?.(`清空盘点数据失败: ${(error as any)?.message || error}`);
      // 即使发生错误，也要尽力清理关键数据
      try {
        messageQueues.value[MAC] = [];
        processingFlags.value[MAC] = false;
        if (inventoryStore.inStockCabinet[MAC]) {
          inventoryStore.inStockCabinet[MAC].RFID = [];
        }
        atomicCounter.clear(MAC);
      } catch (cleanupError) {
        console.error(`清理MAC ${MAC} 时发生二次错误:`, cleanupError);
      }
    } finally {
      // 确保加载动画关闭
      if (inventoryStore.loadingVisible) {
        inventoryStore.loadingVisible = false;
      }
    }
  };

  // 重置计数器
  const resetInventoryCounters = (MAC: string) => {
    atomicCounter.reset(MAC);
    mqttTagMessageCount.value[MAC] = 0;
    // 不清空消息队列，让剩余的消息继续处理
  };

  // 暴露全局调试对象，便于在控制台排查（不会影响业务逻辑）
  try {
    if (typeof window !== 'undefined') {
      (window as any).mqttStore = {
        messageQueue: messageQueues.value,
        atomicCounter,
        stateManager: InventoryStateManager
      };
    }
  } catch (_) {
    // 忽略
  }

  return {
    handleRFIDTags,
    handleInventoryResult,
    mqttTagMessageCount,
    messageQueues,
    processingFlags,
    atomicCounter,
    InventoryStateManager
  };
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
