import { defineStore } from 'pinia';
import { fetchBusinessSettingList, fetchSystemSettingList } from '@/service/api/system';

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
  // Android 构建下强制使用环境配置地址，避免被缓存/服务端 serverAddress 覆盖为 localhost
  const isAndroidBuild = import.meta.env.MODE === 'android' || import.meta.env.VITE_SERVICE_ENV === 'android';
  if (isAndroidBuild) {
    updateRequestBaseURL();
    return;
  }
  if (usingProxy) {
    updateRequestBaseURL();
  } else if (settings?.serverAddress && settings.serverAddress.trim().length > 0) {
    updateRequestBaseURL(settings.serverAddress.trim());
  } else {
    updateRequestBaseURL();
  }
}

interface SystemState {
  inventoryType: 'inbound' | 'outbound' | 'other' | 'validate' | 'home' | 'hasReturn' | 'surgeryMode';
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
  } | null; // 允许为null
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
  } | null;
}

type SystemSettings = SystemState['systemSettings'];

export const useSystemStore = defineStore('system', {
  state: (): SystemState => ({
    inventoryType: 'other',
    nfcAuthStatus: 'logging',
    nfcCardNumber: '',
    systemSettings: null, // 初始化为null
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
              this.systemSettings = res.data;
              localStorage.setItem('systemSettings', JSON.stringify(res.data));
              await syncRequestBaseURL(res.data);
            }
          } catch (_) {
            // ignore background failures
          }
        })();
        return this.systemSettings;
      }

      if (!options?.force && this.systemSettings) {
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
          this.systemSettings = res.data;
          localStorage.setItem('systemSettings', JSON.stringify(res.data));
          await syncRequestBaseURL(res.data);
          return res.data;
        }
      } catch (error) {
        console.error('Failed to load system settings:', error);
      }

      if (cached) {
        this.systemSettings = cached;
        await syncRequestBaseURL(cached);
        return cached;
      }
      return null;
    },
    async initBusinessSettings() {
      try {
        const res = await fetchBusinessSettingList();
        this.businessSettings = res.data;
      } catch (error) {
        console.error('Failed to load business settings:', error);
      }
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
