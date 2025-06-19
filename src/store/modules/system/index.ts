import { defineStore } from 'pinia';
import { fetchSystemSettingList } from '@/service/api/system'; 


interface SystemState {
    inventoryType: 'inbound' | 'outbound' | 'other' | 'validate' | "home";
    nfcAuthStatus: 'logging' | 'registering';
    nfcCardNumber: string;
    systemSettings: {
        inventoryCountingCycle: number;
        inventoryCountingMethod: string;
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
    } | null; // 允许为null
}

export const useSystemStore = defineStore('system', {
    state: (): SystemState => ({
        inventoryType: 'other',
        nfcAuthStatus: 'logging',
        nfcCardNumber: '',
        systemSettings: null, // 初始化为null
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
            } catch (error) {
                console.error('Failed to load system settings:', error);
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

