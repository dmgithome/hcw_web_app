import { defineStore } from 'pinia';

interface SystemState {
    inventoryType: 'inbound' | 'outbound' | 'other' | 'validate';
}

export const useSystemStore = defineStore('system', {
    state: (): SystemState => ({
        inventoryType: 'other'
    }),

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
    
    actions: {
        updateInventoryType(type: SystemState['inventoryType']) {
            this.inventoryType = type;
        }
    }
});