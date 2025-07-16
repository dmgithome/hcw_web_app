import { defineStore } from 'pinia';
import { useAuthStore } from '../auth';
import { useDeviceStore } from '../cabinet';
import { consumeOrReturnConsumablesApi, batchInventoryAPI, highFrequencyInventoryAPI } from "@/service/api";
import { ManagementTakeOrReturn } from "@/typings/stock.d";
import { DebouncedFunc } from 'lodash-es';
import { speakText } from '~/src/utils/speechUtils';
import { useSystemStore } from '../system';


interface InventoryInfo {
    MAC: string; // 设备MAC地址
    userId: string | number; // 用户ID
    cabinetId?: string | number; // 柜子ID
    userName: string; // 用户姓名
    openDoorTime?: string; // 开门时间
    closeDoorTime?: string; // 关门时间
    loginTime?: string; // 登录时间
    RFID: string[]; // RFID 卡号列表
    consumables: ManagementTakeOrReturn.TakeAndReturnResponse; // 盘点结果
    // 是否启动盘点
    isInventory: boolean;
    // 新增请求锁状态
    isProcessing?: boolean;
    timestamp?: number; // 接口返回时间戳-用于定时自定确认
}

interface InventoryState {
    inventoryInfo: Record<string, InventoryInfo>;
    showInventory: boolean;
    loadingVisible: boolean;
    currentRFIDCount: number;
    inStockCabinet: Record<string, any>;
    debouncedMap: Record<string, DebouncedFunc<(...args: any[]) => Promise<void>>>;
    showScanDialog: boolean;
    scanProgress: number; // 扫描进度状态
    isPassiveStop: boolean;  // 是否被动停止盘点
}

// 记录盘点信息
export const useInventoryStore = defineStore('inventory', {

    state: (): InventoryState => ({
        inventoryInfo: {}, //mac地址作为key
        showInventory: false,
        loadingVisible: false,
        currentRFIDCount: 0,
        inStockCabinet: {} as Record<string, any>,
        debouncedMap: {},
        showScanDialog: false,
        scanProgress: 0, // 初始化扫描进度
        isPassiveStop: false,  // 初始化被动停止盘点状态
    }),
    getters: {
        // 根据mac地址获取盘点信息
        getInventoryInfoByMAC: (state) => (MAC: string) => {
            return state.inventoryInfo[MAC];
        },
        // 获取所有盘点信息
        getAllInventoryInfo: (state) => {
            return state.inventoryInfo;
        },
        // 获取盘点信息数量
        getInventoryInfoCount: (state) => {
            return Object.keys(state.inventoryInfo).length;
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
                    consumables: {
                        cabinetID: 0,
                        errorData: [],
                        notInStockData: [],
                        returnList: [],
                        takeList: []
                    }
                }
                this.currentRFIDCount = 0;

            } else {
                this.inventoryInfo[MAC] = {
                    MAC: MAC,
                    userName: authStore.userInfo?.userName || '未知',
                    userId: authStore.userInfo?.userId || '未知',
                    closeDoorTime: closeDoorTime,
                    isInventory: false,
                    RFID: [],
                    consumables: {
                        cabinetID: 0,
                        errorData: [],
                        notInStockData: [],
                        returnList: [],
                        takeList: []
                    }
                };
                this.currentRFIDCount = 0;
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
                    RFID: [],
                    consumables: {
                        cabinetID: 0,
                        errorData: [],
                        notInStockData: [],
                        returnList: [],
                        takeList: []
                    }
                }
            } else {
                this.inventoryInfo[MAC] = {
                    MAC: MAC,
                    userName: authStore.userInfo?.userName || '未知',
                    userId: authStore.userInfo?.userId || '未知',
                    openDoorTime: openDoorTime,
                    isInventory: false,
                    RFID: [],
                    consumables: {
                        cabinetID: 0,
                        errorData: [],
                        notInStockData: [],
                        returnList: [],
                        takeList: []
                    }
                };
            }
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
                    RFID: [],
                    consumables: {
                        cabinetID: 0,
                        errorData: [],
                        notInStockData: [],
                        returnList: [],
                        takeList: []
                    }
                }
            } else {
                this.inventoryInfo[MAC] = {
                    MAC: MAC,
                    userId: userId,
                    userName: userName,
                    loginTime: new Date().toISOString(),
                    isInventory: false,
                    RFID: [],
                    consumables: {
                        cabinetID: 0,
                        errorData: [],
                        notInStockData: [],
                        returnList: [],
                        takeList: []
                    }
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
                if (this.inventoryInfo[MAC]?.isProcessing) {
                    return false;
                }

                let _cabinet = deviceStore.getDeviceBymac(MAC);
                if (_cabinet && _cabinet.id) {
                    this.inventoryInfo[MAC] = {
                        ...this.inventoryInfo[MAC],
                        isProcessing: true
                    };

                    // 使用setTimeout实现300ms延迟调用
                    this.loadingVisible = false;
                    // await new Promise(resolve => setTimeout(resolve, 300));

                    this.currentRFIDCount = 0;
                    let { error, data } = await consumeOrReturnConsumablesApi({
                        cabinetID: _cabinet.id!,
                        dataList: RFID
                    });
                    if (error) {
                        return false;
                    }
                    // 处理数据
                    if (data && (data.returnList.length > 0 || data.takeList.length > 0 || data.notInStockData.length > 0)) {
                        this.inventoryInfo[MAC] = {
                            ...this.inventoryInfo[MAC],
                            consumables: data,
                            RFID: []
                        }; // 保存盘点结果到
                        // 新增清理inStockCabinet
                        return true;
                    }
                    else {
                        speakText("本次无取用归还耗材");
                        this.inventoryInfo[MAC] = {
                            ...this.inventoryInfo[MAC],
                            consumables: {
                                cabinetID: 0,
                                errorData: [],
                                notInStockData: [],
                                returnList: [],
                                takeList: []
                            },
                            RFID: []
                        }; // 保存盘点结果到
                        this.currentRFIDCount = 0;
                        // 新增清理inStockCabinet
                        // this.inStockCabinet[MAC].RFID = [];
                    }
                }
                return false;

            } catch (e) {
                console.error("获取盘点结果失败:", e);
                return false;
            } finally {
                this.currentRFIDCount = 0;
                if (this.inventoryInfo[MAC]) {
                    this.inventoryInfo[MAC].isProcessing = false;
                    this.inventoryInfo[MAC].RFID = [];
                }
                // 确保清理inStockCabinet
                if (this.inStockCabinet[MAC]) {
                    this.inStockCabinet[MAC].RFID = [];
                }
            }
        },
        // 超高频调用盘点接口
        async startInventory(MAC: string) {
            this.isPassiveStop = false;
            const deviceStore = useDeviceStore();
            const device = deviceStore.getDeviceBymac(MAC);
            const systemStore = useSystemStore();
            if (!device) return false;
            this.currentRFIDCount = 0;

            // 新增初始化逻辑
            if (!this.inventoryInfo[MAC]) {

                const authStore = useAuthStore();
                this.inventoryInfo[MAC] = {
                    MAC: MAC,
                    userId: authStore.userInfo?.userId || '未知',
                    userName: authStore.userInfo?.userName || '未知',
                    isInventory: false,
                    RFID: [],
                    consumables: {
                        cabinetID: 0,
                        errorData: [],
                        notInStockData: [],
                        returnList: [],
                        takeList: []
                    }
                    // 其他必要字段初始化
                };
            }
            if (this.inventoryInfo[MAC].isInventory) {

                return false;
            }
            this.inventoryInfo[MAC].isInventory = true;
            const duration = systemStore.systemSettings?.inventoryCountingTime || 5
            try {
                let response = await batchInventoryAPI(device.ipAddress as string, duration);
                return true;
            } catch (e) {
                console.error("启动盘点失败:", e);
                return false;
            } finally {
                this.inventoryInfo[MAC].isInventory = false;
            }
        },
        // 超高频停止盘点接口
        async stopInventory(MAC: string) {
            const deviceStore = useDeviceStore();
            const device = deviceStore.getDeviceBymac(MAC);
            if (!device) return false;
            this.isPassiveStop = true;
            this.currentRFIDCount = 0;
            // 清除数据
            if (this.inventoryInfo[MAC]) {
                this.inventoryInfo[MAC].RFID = [];
            }
            if (this.inStockCabinet[MAC]) {
                this.inStockCabinet[MAC].RFID = [];
            }
        },
        // 高频调用盘点接口
        async startHighFrequencyInventory(MAC: string, type: "Quick" | "Full") {
            this.isPassiveStop = false;
            const deviceStore = useDeviceStore();
            const device = deviceStore.getDeviceBymac(MAC);
            if (["Quick", "Full"].indexOf(type) === -1) {
                console.error("type参数错误");
                return false;
            }

            if (!device) return false;
            this.currentRFIDCount = 0;
            // 新增初始化逻辑
            if (!this.inventoryInfo[MAC]) {
                const authStore = useAuthStore();
                this.inventoryInfo[MAC] = {
                    MAC: MAC,
                    userId: authStore.userInfo?.userId || '未知',
                    userName: authStore.userInfo?.userName || '未知',
                    isInventory: false,
                    RFID: [],
                    consumables: {
                        cabinetID: 0,
                        errorData: [],
                        notInStockData: [],
                        returnList: [],
                        takeList: []
                    }
                    // 其他必要字段初始化
                };
            }
            if (this.inventoryInfo[MAC].isInventory) {
                return false;
            }
            this.inventoryInfo[MAC].isInventory = true;
            try {
                let response = await highFrequencyInventoryAPI(device.ipAddress as string, type);
                return true;
            }
            catch (e) {
                console.error("启动盘点失败:", e);
                return false;
            }finally {
                this.inventoryInfo[MAC].isInventory = false;
            }
        },
        // 高频停止盘点接口
        async stopHighFrequencyInventory(MAC: string) {
            const deviceStore = useDeviceStore();
            const device = deviceStore.getDeviceBymac(MAC);
            if (!device) return false;
            this.isPassiveStop = true;
        },
        setInventoryVisibility(visible: boolean) {
            this.showInventory = visible;
        },
        setLoadingVisibility(visible: boolean) {
            this.loadingVisible = visible;
        },
        setShowScanDialog(visible: boolean) {
            this.showScanDialog = visible;
        },
        // 新增进度控制方法
        updateScanProgress(step: number) {
            this.scanProgress = step;
        },
        resetScanProgress(MAC: string) {
            this.scanProgress = 0;
        },
        // 判断当前货柜盘点状态
        isInventory(MAC: string) {
            return this.inventoryInfo[MAC]?.isInventory || false;
        }

    }
})