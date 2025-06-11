import { defineStore } from 'pinia';

interface SystemState {
    inventoryType: 'inbound' | 'outbound' | 'other' | 'validate' | "home";
    nfcAuthStatus: 'logging' | 'registering';
    nfcCardNumber: string; // 新增卡号字段
}

export const useSystemStore = defineStore('system', {
    state: (): SystemState => ({
        inventoryType: 'other',
        nfcAuthStatus: 'logging',
        nfcCardNumber: '' // 初始化卡号字段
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

