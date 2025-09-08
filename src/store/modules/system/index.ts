import { defineStore } from 'pinia';
import { fetchBusinessSettingList, fetchSystemSettingList } from '@/service/api/system';


interface SystemState {
    inventoryType: 'inbound' | 'outbound' | 'other' | 'validate' | "home" | 'hasReturn' | 'surgeryMode';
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
        consumeRecord: number;//消耗记录，获取商品消耗记录的时间间隔，分钟
        lastConsumeFetchTime: string;//更新消耗记录时间，上次更新消耗记录的时间
        veinDetectionInterval: number; // 指静脉检测轮询间隔（毫秒）
        pendingTime: number;//待上架时间间隔，获取待上架时间的间隔，单位：分钟
        lastPendingFetchTime: string;//更新待上架单时间，上次更新待上架单的时间
        takeOrReturnConfirmTime: string;//更新取用归还确认时间，上次更新取用归还确认的时间
        isShowHighFrequencyInventoryConfirm: boolean; //是否显示高频盘点确认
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
        async initSystemSettings() {
            try {
                const res = await fetchSystemSettingList();
                this.systemSettings = res.data;

                // 同步系统设置到localStorage，供请求配置使用
                if (res.data) {
                    localStorage.setItem('systemSettings', JSON.stringify(res.data));

                    // 如果有服务器地址配置，更新请求baseURL
                    if (res.data.serverAddress) {
                        // 动态导入避免循环依赖
                        const { updateRequestBaseURL } = await import('@/service/request');
                        updateRequestBaseURL(res.data.serverAddress);
                    }
                }

                return res.data;
            } catch (error) {
                console.error('Failed to load system settings:', error);
            }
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

