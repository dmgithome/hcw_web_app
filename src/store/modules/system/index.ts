import { defineStore } from 'pinia';
import { fetchBusinessSettingList, fetchSystemSettingList } from '@/service/api/system';
import type { MqttConfig } from '@/utils/mqtt/configStorage';
import {
  loadStoredMqttConfig,
  loadDefaultMqttConfig,
  saveMqttConfig as persistMqttConfig,
  sanitizeMqttConfig
} from '@/utils/mqtt/configStorage';

function readCachedSystemSettings(): SystemSettings {
  try {
    const cached = localStorage.getItem('systemSettings');
    if (!cached) return null;
    return JSON.parse(cached) as SystemSettings;
  } catch (error) {
    console.warn('读取系统设置缓存失败:', error);
    return null;
  }
}

async function syncRequestBaseURL(settings: SystemSettings) {
  const { updateRequestBaseURL } = await import('@/service/request');
  const usingProxy = import.meta.env.VITE_HTTP_PROXY === 'Y';
  const isAndroidBuild = import.meta.env.MODE === 'android' || import.meta.env.VITE_SERVICE_ENV === 'android';
  const customAddress =
    settings?.serverAddress && settings.serverAddress.trim().length > 0 ? settings.serverAddress.trim() : undefined;

  if (!isAndroidBuild && usingProxy) {
    updateRequestBaseURL();
    return;
  }

  if (customAddress) {
    updateRequestBaseURL(customAddress);
  } else {
    updateRequestBaseURL();
  }
}

interface SystemState {
  inventoryType: 'inbound' | 'outbound' | 'other' | 'validate' | 'home' | 'hasReturn';
  nfcAuthStatus: 'logging' | 'registering';
  nfcCardNumber: string;
  systemSettings: {
    inventoryCountingCycle: number;
    inventoryCountingMethod: string;
    fullInventoryMode: string;
    inventoryCountingTime: number;
    isEnableScheduledRestart: boolean;
    noOperationExitLoginWaitTime: number;
    previousDayTakeConfirm: boolean;
    reportCabinetDataInterval: number;
    restartTime: null | string;
    systemApplicationScene: string; // 改为string类型
    systemExitLoginDisplayPage: string;
    systemLoginMethods: string[] | null;
    systemName: string | null;
    consumeRecord: number; // 消耗记录，获取商品消耗记录的时间间隔，分钟
    lastConsumeFetchTime: string; // 更新消耗记录时间，上次更新消耗记录的时间
    veinDetectionInterval: number; // 指静脉检测轮询间隔（毫秒）
    pendingTime: number; // 待上架时间间隔，获取待上架时间的间隔，单位：分钟
    lastPendingFetchTime: string; // 更新待上架单时间，上次更新待上架单的时间
    takeOrReturnConfirmTime: string; // 更新取用归还确认时间，上次更新取用归还确认的时间
    isShowHighFrequencyInventoryConfirm: boolean; // 是否显示高频盘点确认
    homepageOpenButton: boolean; // 首页开门按钮
    loginDefaultOpen: boolean; // 登录时默认开门
    homepageSimulateDoorButton: boolean; // 首页开关门模拟按钮
    takeReturnPage: string; // 取用归还页面
    cameraDirection: string; // 相机方向 up上 down下 left 左 right 右
    imageDirection: string; // 图片方向 left 左 right 右 up上 down下
    serverAddress?: string; // 后端服务器地址（可选，用于前端动态配置）
    // 新增：NFC 格式转换开关（当为 true 时，按“第7位起8位HEX→10位十进制”的规则转换 Value）
    nfcFormatTransform?: boolean;
    // 新增：NFC 格式转换严格模式（转换失败时提示并拒绝流程），默认开启
    nfcFormatTransformStrict?: boolean;
  } | null; // 允许为null
  mqttConfig: MqttConfig | null;
  businessSettings: {
    isEnableAutoApplication: boolean;
    isEnableExpiryWarning: boolean;
    isEnableOverprivilegeWarning: boolean;
    isEnableStockWarning: boolean;
    isEnableTakeUnreturnWarning: boolean;
    isShowInventoryResult: boolean;
    onShelfInboundMethod: string;
    outboundMethod: string;
    setTakeUnconsumedPromptTime: number;
    /**
     * UI 单一来源：菜单模式（派生自 onShelfInboundMethod/outboundMethod，缓存时一并保存）
     */
    menuMode?: 'hasOrder' | 'noOrder';
  } | null;
}

type SystemSettings = SystemState['systemSettings'];

export const useSystemStore = defineStore('system', {
  state: (): SystemState => ({
    inventoryType: 'other',
    nfcAuthStatus: 'logging',
    nfcCardNumber: '',
    systemSettings: null, // 初始化为null
    mqttConfig: null,
    businessSettings: null
  }),
  getters: {
    // h获取nfc状态
    getNfcAuthStatus(): SystemState['nfcAuthStatus'] {
      return this.nfcAuthStatus;
    },
    // 获取nfc卡号
    getNfcCardNumber(): string {
      return this.nfcCardNumber;
    },
    // 获取盘点状态
    getInventoryType(): SystemState['inventoryType'] {
      return this.inventoryType;
    },
    // 获取业务设置
    getBusinessSettings(): SystemState['businessSettings'] {
      return this.businessSettings;
    },
    // 获取配置的服务器地址
    getServerAddress(): string | null {
      return this.systemSettings?.serverAddress || null;
    },
    getMqttConfig(): MqttConfig | null {
      return this.mqttConfig;
    }
  },

  actions: {
    updateInventoryType(type: SystemState['inventoryType']) {
      this.inventoryType = type;
    },
    setnfcAuthStatus(status: SystemState['nfcAuthStatus']) {
      this.nfcAuthStatus = status;
    },
    setNfcCardNumber(cardNumber: string) {
      this.nfcCardNumber = cardNumber;
    },
    // 重置卡号和状态
    resetNfcCardNumber() {
      this.nfcCardNumber = '';
      this.nfcAuthStatus = 'logging';
    },
    /* eslint-disable complexity */
    async initSystemSettings(options?: { force?: boolean; timeoutMs?: number }) {
      const cached = readCachedSystemSettings();
      const timeoutMs = options?.timeoutMs ?? 1500;

      // If we have cached settings and not forcing, return immediately (fast-boot)
      if (!options?.force && cached && !this.systemSettings) {
        this.systemSettings = cached;
        await syncRequestBaseURL(cached);
        // Fire-and-forget background refresh with a soft timeout
        (async () => {
          try {
            const slow = fetchSystemSettingList();
            const fastTimeout = new Promise<null>(resolve => {
              setTimeout(() => resolve(null), timeoutMs);
            });
            const res = (await Promise.race([slow as any, fastTimeout])) as any;
            if (res && res.data) {
              // 合并本地缓存中的自定义扩展字段（后端未下发时保留本地配置）
              const cachedLocal = readCachedSystemSettings();
              const merged = { ...res.data } as any;
              if (cachedLocal && typeof cachedLocal === 'object') {
                if (merged.serverAddress === undefined && cachedLocal.serverAddress !== undefined) {
                  merged.serverAddress = cachedLocal.serverAddress;
                }
                if (merged.nfcFormatTransform === undefined && cachedLocal.nfcFormatTransform !== undefined) {
                  merged.nfcFormatTransform = cachedLocal.nfcFormatTransform;
                }
                if (
                  merged.nfcFormatTransformStrict === undefined &&
                  cachedLocal.nfcFormatTransformStrict !== undefined
                ) {
                  merged.nfcFormatTransformStrict = cachedLocal.nfcFormatTransformStrict;
                }
              }
              this.systemSettings = merged;
              localStorage.setItem('systemSettings', JSON.stringify(merged));
              await syncRequestBaseURL(merged);
            }
          } catch (_) {
            // ignore background failures
          }
        })();
        await this.initMqttConfig();
        return this.systemSettings;
      }

      if (!options?.force && this.systemSettings) {
        await this.initMqttConfig();
        return this.systemSettings;
      }

      // No cache available or forced: try with short timeout, then fallback to cache
      try {
        const slow = fetchSystemSettingList();
        const fastTimeout = new Promise<null>(resolve => {
          setTimeout(() => resolve(null), timeoutMs);
        });
        const res = (await Promise.race([slow as any, fastTimeout])) as any;
        if (res && res.error) throw res.error;
        if (res && res.data) {
          const cachedLocal = readCachedSystemSettings();
          const merged = { ...res.data } as any;
          if (cachedLocal && typeof cachedLocal === 'object') {
            if (merged.serverAddress === undefined && cachedLocal.serverAddress !== undefined) {
              merged.serverAddress = cachedLocal.serverAddress;
            }
            if (merged.nfcFormatTransform === undefined && cachedLocal.nfcFormatTransform !== undefined) {
              merged.nfcFormatTransform = cachedLocal.nfcFormatTransform;
            }
            if (merged.nfcFormatTransformStrict === undefined && cachedLocal.nfcFormatTransformStrict !== undefined) {
              merged.nfcFormatTransformStrict = cachedLocal.nfcFormatTransformStrict;
            }
          }
          this.systemSettings = merged;
          localStorage.setItem('systemSettings', JSON.stringify(merged));
          await syncRequestBaseURL(merged);
          await this.initMqttConfig();
          return merged;
        }
      } catch (error) {
        console.error('Failed to load system settings:', error);
      }

      if (cached) {
        this.systemSettings = cached;
        await syncRequestBaseURL(cached);
        await this.initMqttConfig();
        return cached;
      }
      await this.initMqttConfig();
      return null;
    },
    /* eslint-enable complexity */
    async initBusinessSettings(options?: { force?: boolean; timeoutMs?: number }) {
      const timeoutMs = options?.timeoutMs ?? 1500;
      function readCachedBusinessSettings(): SystemState['businessSettings'] {
        try {
          const cached = localStorage.getItem('businessSettings');
          if (!cached) return null;
          return JSON.parse(cached);
        } catch (_) {
          return null;
        }
      }

      const enrichMenuMode = (data: SystemState['businessSettings']) => {
        if (!data) return data;
        const inbound = data.onShelfInboundMethod;
        const outbound = data.outboundMethod;
        let menuMode: 'hasOrder' | 'noOrder' = 'hasOrder';
        if (inbound === 'noOrder' && outbound === 'noOrder') menuMode = 'noOrder';
        else if (inbound === 'hasOrder' && outbound === 'hasOrder') menuMode = 'hasOrder';
        else if (inbound === 'noOrder' || outbound === 'noOrder') menuMode = 'noOrder';
        return { ...data, menuMode } as SystemState['businessSettings'];
      };

      const cached = readCachedBusinessSettings();
      if (!options?.force && cached && !this.businessSettings) {
        this.businessSettings = enrichMenuMode(cached);
        // 背景刷新（软超时）
        (async () => {
          try {
            const slow = fetchBusinessSettingList();
            const fastTimeout = new Promise<null>(resolve => {
              setTimeout(() => resolve(null), timeoutMs);
            });
            const res = (await Promise.race([slow as any, fastTimeout])) as any;
            if (res && res.data) {
              const merged = enrichMenuMode(res.data);
              this.businessSettings = merged;
              localStorage.setItem('businessSettings', JSON.stringify(merged));
            }
          } catch (_) {
            // 忽略后台失败
          }
        })();
        return this.businessSettings;
      }

      if (!options?.force && this.businessSettings) return this.businessSettings;

      try {
        const slow = fetchBusinessSettingList();
        const fastTimeout = new Promise<null>(resolve => {
          setTimeout(() => resolve(null), timeoutMs);
        });
        const res = (await Promise.race([slow as any, fastTimeout])) as any;
        if (res && res.data) {
          const merged = enrichMenuMode(res.data);
          this.businessSettings = merged;
          localStorage.setItem('businessSettings', JSON.stringify(merged));
          return merged;
        }
      } catch (error) {
        console.error('Failed to load business settings:', error);
      }

      if (cached) {
        const merged = enrichMenuMode(cached);
        this.businessSettings = merged;
        localStorage.setItem('businessSettings', JSON.stringify(merged));
        return merged;
      }
      return null;
    },
    async initMqttConfig(options?: { force?: boolean; baseUrl?: string }) {
      if (this.mqttConfig && !options?.force) return this.mqttConfig;
      const stored = await loadStoredMqttConfig();
      if (stored) {
        const sanitized = sanitizeMqttConfig(stored);
        // 若没有稳定 clientId，则生成一次并持久化
        if (!sanitized.clientId || sanitized.clientId.length === 0) {
          const genId = `hv_${Date.now().toString(36)}_${Math.random().toString(16).slice(2, 8)}`;
          sanitized.clientId = genId;
          await persistMqttConfig(sanitized);
        }
        this.mqttConfig = sanitized;
        return sanitized;
      }
      const defaults = await loadDefaultMqttConfig(options?.baseUrl);
      if (defaults) {
        const sanitized = sanitizeMqttConfig(defaults);
        if (!sanitized.clientId || sanitized.clientId.length === 0) {
          const genId = `hv_${Date.now().toString(36)}_${Math.random().toString(16).slice(2, 8)}`;
          sanitized.clientId = genId;
        }
        await persistMqttConfig(sanitized);
        this.mqttConfig = sanitized;
        return sanitized;
      }
      return null;
    },
    async saveMqttConfig(config: MqttConfig) {
      const sanitized = sanitizeMqttConfig(config);
      if (!sanitized.host) throw new Error('MQTT host 不能为空');
      if (!sanitized.username || !sanitized.password) {
        throw new Error('MQTT 用户名与密码不能为空');
      }
      if (!sanitized.clientId || sanitized.clientId.length === 0) {
        const genId = `hv_${Date.now().toString(36)}_${Math.random().toString(16).slice(2, 8)}`;
        sanitized.clientId = genId;
      }
      await persistMqttConfig(sanitized);
      this.mqttConfig = sanitized;
      return sanitized;
    },
    async resetMqttConfig(options?: { baseUrl?: string }) {
      const defaults = await loadDefaultMqttConfig(options?.baseUrl);
      if (!defaults) return null;
      const sanitized = sanitizeMqttConfig(defaults);
      await persistMqttConfig(sanitized);
      this.mqttConfig = sanitized;
      return sanitized;
    }
  }
});

// 调整持久化配置格式
// persist: {
//     enabled: true,
//     strategies: [
//         {
//             key: 'system-state',
//             storage: localStorage,
//             paths: ['inventoryType']
//         }
//     ]
// },
