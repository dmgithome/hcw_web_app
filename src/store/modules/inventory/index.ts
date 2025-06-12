import { defineStore } from 'pinia';
import { useAuthStore } from '../auth';
import { useDeviceStore } from '../cabinet';
import { consumeOrReturnConsumablesApi, batchInventoryAPI } from "@/service/api";
import { ManagementTakeOrReturn } from "@/typings/stock.d";


interface InventoryInfo {
    MAC: string; // 设备MAC地址
    userId: string | number; // 用户ID
    cabinetId?: string | number; // 柜子ID
    userName: string; // 用户姓名
    openDoorTime?: string; // 开门时间
    closeDoorTime?: string; // 关门时间
    loginTime?: string; // 登录时间
    RFID: string[]; // RFID 卡号列表
    consumables?: ManagementTakeOrReturn.TakeAndReturnResponse; // 盘点结果
    // 是否启动盘点
    isInventory: boolean;
    // 新增请求锁状态
    isProcessing?: boolean;
    timestamp?: number; // 接口返回时间戳-用于定时自定确认
}

// 记录盘点信息
export const useInventoryStore = defineStore('inventory', {

    state: () => ({
        inventoryInfo: {} as Record<string, InventoryInfo> //mac地址作为key
    }),
    getters: {
        // 根据mac地址获取盘点信息
        getInventoryInfoByMAC: (state) => (MAC: string) => {
            return state.inventoryInfo[MAC];
        },
        // 获取所有盘点信息
        getAllInventoryInfo: (state) => {
            return state.inventoryInfo;
        }
    },
    actions: {
        // 添加关门时间
        addCloseTime(closeDoorTime: string, MAC: string) {
            const authStore = useAuthStore();
            //   先判断是否存在该mac地址
            if (this.inventoryInfo[MAC]) {
                // 如果存在，更新信息
                this.inventoryInfo[MAC] = {
                    ...this.inventoryInfo[MAC],
                    closeDoorTime: closeDoorTime,
                }
            } else {
                this.inventoryInfo[MAC] = {
                    MAC: MAC,
                    userName: authStore.userInfo?.userName || '未知',
                    userId: authStore.userInfo?.userId || '未知',
                    closeDoorTime: closeDoorTime,
                    isInventory: false,
                    RFID: [],
                };
            }
        },
        // 添加开门时间
        addOpenTime(openDoorTime: string, MAC: string) {
            const authStore = useAuthStore();
            //   先判断是否存在该mac地址
            if (this.inventoryInfo[MAC]) {
                // 如果存在，更新信息
                this.inventoryInfo[MAC] = {
                    ...this.inventoryInfo[MAC],
                    openDoorTime: openDoorTime,
                }
            } else {
                this.inventoryInfo[MAC] = {
                    MAC: MAC,
                    userName: authStore.userInfo?.userName || '未知',
                    userId: authStore.userInfo?.userId || '未知',
                    openDoorTime: openDoorTime,
                    isInventory: false,
                    RFID: [],
                };
            }

            console.log("添加开门时间", this.inventoryInfo[MAC]);

        },
        // 添加用户信息
        addUserInfo(userId: string, userName: string, MAC: string) {
            //   先判断是否存在该mac地址
            if (this.inventoryInfo[MAC]) {
                // 如果存在，更新信息
                this.inventoryInfo[MAC] = {
                    ...this.inventoryInfo[MAC],
                    userId: userId,
                    userName: userName,
                    loginTime: new Date().toISOString(),
                }
            } else {
                this.inventoryInfo[MAC] = {
                    MAC: MAC,
                    userId: userId,
                    userName: userName,
                    loginTime: new Date().toISOString(),
                    isInventory: false,
                    RFID: [],
                };
            }
        },
        // 根据mac清空盘点信息
        clearInventoryInfo(MAC: string) {
            //   先判断是否存在该mac地址
            if (this.inventoryInfo[MAC]) {
                // 检查是否超过30秒
                if (Date.now() - (this.inventoryInfo[MAC].timestamp || 0) > 30000) {
                    // 自动提交逻辑
                    console.log(`自动提交${MAC}数据`);
                    // 这里可以调用自动提交API
                   
                    const { cabinetId, userId, RFID, closeDoorTime } = this.inventoryInfo[MAC];
                    if (cabinetId && RFID.length > 0) {
                        consumeOrReturnConsumablesApi({
                            cabinetID: Number(cabinetId),
                            userID: Number(userId),
                            dataList: RFID,
                            closeDoorTime: closeDoorTime || new Date().toISOString()
                        }).then(() => {
                            console.log('自动提交成功');
                        }).catch((e) => {
                            console.error('自动提交失败:', e);
                        });
                    }
                }
                // 新增清除consumables数据
                delete this.inventoryInfo[MAC].consumables;

                delete this.inventoryInfo[MAC];
            }
            else {
                console.log("该mac地址不存在");
            }
        },
        // 清空所有盘点信息
        clearAllInventoryInfo() {
            this.inventoryInfo = {};
        },
        // 调用根据耗材信息获取盘点结果
        async getInventoryResultByRFID(MAC: string, RFID: string[]) {
            const deviceStore = useDeviceStore()
            try {
                // 新增请求锁检查
                if (this.inventoryInfo[MAC]?.isProcessing) {
                    console.log(`${MAC} 已有请求在处理中`);
                    return false;
                }

                // 如果存在，获取货柜IP地址
                let _cabinet = deviceStore.getDeviceBymac(MAC);
                if (_cabinet && _cabinet.id) {
                    // 设置处理中状态
                    this.inventoryInfo[MAC] = {
                        ...this.inventoryInfo[MAC],
                        isProcessing: true
                    };
                    // 调用接口
                    let { error, data } = await consumeOrReturnConsumablesApi({
                        cabinetID: _cabinet.id!,
                        dataList: RFID
                    })
                    if (error) {
                        return false;
                    }
                    // 处理数据
                    if (data && (data.returnList.length> 0 || data.takeList.length > 0 || data.notInStockData.length > 0)) {
                        this.inventoryInfo[MAC] = {
                            ...this.inventoryInfo[MAC],
                            consumables: data,
                        }; // 保存盘点结果到inventoryInfo中，key为mac地址，value为盘点结果
                        return true;
                    }
                 
                }
                return false;

            } catch (e) {
                console.error("获取盘点结果失败:", e);
                return false;
            } finally {
                // 清除处理中状态
                if (this.inventoryInfo[MAC]) {
                    this.inventoryInfo[MAC].isProcessing = false;
                }
            }
            return false;

        },
        // 调用盘点接口
        async startInventory(MAC: string) {
            const deviceStore = useDeviceStore();
            const device = deviceStore.getDeviceBymac(MAC);
            if (!device) return false;

            // 新增初始化逻辑
            if (!this.inventoryInfo[MAC]) {
                const authStore = useAuthStore();
                this.inventoryInfo[MAC] = {
                    MAC: MAC,
                    userId: authStore.userInfo?.userId || '未知',
                    userName: authStore.userInfo?.userName || '未知',
                    isInventory: false,
                    RFID: [],
                    // 其他必要字段初始化
                };
            }

            if (this.inventoryInfo[MAC].isInventory) {
                console.log("盘点已经启动");
                return false;
            }
            this.inventoryInfo[MAC].isInventory = true;

            try {
                let response = await batchInventoryAPI(device.ipAddress as string);
                console.log("启动盘点接口返回结果", response);
                return true;
            } catch (e) {
                console.error("启动盘点失败:", e);
                return false;
            } finally {
                this.inventoryInfo[MAC].isInventory = false;
            }
        },
        // 调用盘点接口
        async stopInventory(MAC: string) {
            const deviceStore = useDeviceStore();
            const device = deviceStore.getDeviceBymac(MAC);
            if (!device) return false;
        }

    }
})