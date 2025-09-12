import { defineStore } from 'pinia';
import { useAuthStore } from '../auth';
import { useDeviceStore } from '../cabinet';
import { consumeOrReturnConsumablesApi, batchInventoryAPI, highFrequencyInventoryAPI, createTakeAndReturnLogApi } from "@/service/api";
import { ManagementTakeOrReturn } from "@/typings/stock.d";
import { DebouncedFunc } from 'lodash-es';
import { speakText } from '~/src/utils/speechUtils';
import { useSystemStore } from '../system';
import dayjs from 'dayjs';
import { useMessage } from 'naive-ui';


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
    // 取用归还盘点结果，key为mac地址，value为取用归还结果,key是唯一的，用Map来存储
    takeOrReturnResult: Map<string, ManagementTakeOrReturn.TakeAndReturnResponse>;
    // 是否显示高频无取用提示弹窗
    showHighFrequencyInventoryDialog: boolean;
    // 分布式锁管理器
    lockManager?: {
        locks: Map<string, { timestamp: number, timeout: number }>;
        timeouts: Map<string, NodeJS.Timeout>;
        acquire: (MAC: string, timeout?: number) => boolean;
        release: (MAC: string) => void;
        isLocked: (MAC: string) => boolean;
        releaseAll: () => void;
        getLockInfo: (MAC: string) => { timestamp: number, timeout: number } | undefined;
    };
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
        takeOrReturnResult: new Map(), // 初始化取用归还结果
        showHighFrequencyInventoryDialog: false, // 初始化高频无取用提示弹窗状态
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
        },
        // 获取盘点信息
        getTakeOrReturnResult: (state) => state.takeOrReturnResult,
    },
    actions: {
        // 初始化分布式锁管理器
        initLockManager() {
            if (!this.lockManager) {
                const locks = new Map<string, { timestamp: number, timeout: number }>();
                const timeouts = new Map<string, NodeJS.Timeout>();
                
                this.lockManager = {
                    locks: locks,
                    timeouts: timeouts,
                    
                    // 获取锁
                    acquire: function(MAC: string, timeout: number = 10000): boolean {
                        const now = Date.now();
                        const existing = locks.get(MAC);
                        
                        // 如果锁已存在且未超时，获取失败
                        if (existing && now - existing.timestamp < existing.timeout) {
                            return false;
                        }
                        
                        // 设置新的锁
                        locks.set(MAC, { timestamp: now, timeout });
                        
                        // 设置超时自动释放
                        const timeoutId = setTimeout(() => {
                            locks.delete(MAC);
                            const timeoutId = timeouts.get(MAC);
                            if (timeoutId) {
                                clearTimeout(timeoutId);
                                timeouts.delete(MAC);
                            }
                        }, timeout);
                        
                        timeouts.set(MAC, timeoutId);
                        return true;
                    },
                    
                    // 释放锁
                    release: function(MAC: string): void {
                        locks.delete(MAC);
                        const timeoutId = timeouts.get(MAC);
                        if (timeoutId) {
                            clearTimeout(timeoutId);
                            timeouts.delete(MAC);
                        }
                    },
                    
                    // 检查锁状态
                    isLocked: function(MAC: string): boolean {
                        const lock = locks.get(MAC);
                        if (!lock) return false;
                        
                        // 检查是否超时
                        if (Date.now() - lock.timestamp > lock.timeout) {
                            locks.delete(MAC);
                            const timeoutId = timeouts.get(MAC);
                            if (timeoutId) {
                                clearTimeout(timeoutId);
                                timeouts.delete(MAC);
                            }
                            return false;
                        }
                        
                        return true;
                    },
                    
                    // 强制释放所有锁
                    releaseAll: function(): void {
                        locks.clear();
                        timeouts.forEach(timeoutId => clearTimeout(timeoutId));
                        timeouts.clear();
                    },
                    
                    // 获取锁信息
                    getLockInfo: function(MAC: string) {
                        return locks.get(MAC);
                    }
                };
            }
        },
        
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
            const deviceStore = useDeviceStore();
            const authStore = useAuthStore();
            const systemStore = useSystemStore();
            
            // 初始化锁管理器
            this.initLockManager();
            
            // 使用增强的锁机制
            if (!this.lockManager!.acquire(MAC, 15000)) { // 15秒超时
                console.warn(`MAC ${MAC} 正在处理中，跳过本次请求`);
                return false;
            }

            let _cabinet = deviceStore.getDeviceBymac(MAC);
            if (!_cabinet || !_cabinet.id) {
                console.error(`未找到MAC ${MAC} 对应的柜子信息`);
                this.lockManager!.release(MAC);
                return false;
            }

            // 设置处理状态
            this.inventoryInfo[MAC] = {
                ...this.inventoryInfo[MAC],
                isProcessing: true
            };

            this.loadingVisible = false;
            this.currentRFIDCount = 0;
            
            try {
                // 调用API获取盘点结果
                let { error, data } = await consumeOrReturnConsumablesApi({
                    cabinetID: _cabinet.id!,
                    dataList: RFID
                });
                
                if (error) {
                    console.error(`获取盘点结果失败: ${error}`);
                    return false;
                }
                
                // 处理数据
                if (data && (data.returnList.length > 0 || data.takeList.length > 0 || data.notInStockData.length > 0)) {
                    // 7-16
                    // 判断takeOrReturnResult 是否有该mac地址，如果有，更新信息，如果没有，添加信息
                    if (this.takeOrReturnResult.has(MAC)) {
                        // 如果存在，更新信息，data的值覆盖原来的值
                        this.takeOrReturnResult.set(MAC, {
                            timeStamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
                            openDoorTime: this.inventoryInfo[MAC].openDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
                            closeDoorTime: this.inventoryInfo[MAC].closeDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
                            userID: this.inventoryInfo[MAC].userId || authStore.userInfo?.userId,
                            userName: this.inventoryInfo[MAC].userName || authStore.userInfo?.userName,
                            cabinetID: _cabinet.id,
                            cabinetName: _cabinet.name,
                            ...data
                        });
                    } else {
                        // 创建一个新的对象，将this.inventoryInfo[MAC]和data合并
                        this.takeOrReturnResult.set(MAC, {
                            timeStamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
                            openDoorTime: this.inventoryInfo[MAC].openDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
                            closeDoorTime: this.inventoryInfo[MAC].closeDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
                            userID: this.inventoryInfo[MAC].userId || authStore.userInfo?.userId,
                            userName: this.inventoryInfo[MAC].userName || authStore.userInfo?.userName,
                            cabinetID: _cabinet.id,
                            cabinetName: _cabinet.name,
                            ...data
                        })
                    }

                    this.inventoryInfo[MAC] = {
                        ...this.inventoryInfo[MAC],
                        consumables: data,
                        RFID: []
                    }; // 保存盘点结果到
                    // 新增清理inStockCabinet
                    return true;
                } else {
                    // 判断本次盘点方式是高频还是超高频？
                    if (systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID' && systemStore.systemSettings.isShowHighFrequencyInventoryConfirm) {
                        // 高频无取用提示弹窗
                        this.showHighFrequencyInventoryDialog = true;
                        speakText("本次无取用操作,请确认本次是否需要归还耗材");
                        window.$message?.info("本次无取用操作,请确认本次是否需要归还耗材");
                    } else {
                        speakText("本次无取用归还耗材");
                    }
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

                    // // 从inventoryInfo中删除该MAC
                    // if (this.inventoryInfo[MAC]) {
                    //     delete this.inventoryInfo[MAC];
                    // }
                    this.currentRFIDCount = 0;
                    // 新增清理inStockCabinet
                    // this.inStockCabinet[MAC].RFID = [];
                    return false;
                }

            } catch (e) {
                console.error("获取盘点结果失败:", e);
                return false;
            } finally {
                // 确保清理和状态重置
                this.currentRFIDCount = 0;
                
                if (this.inventoryInfo[MAC]) {
                    this.inventoryInfo[MAC].isProcessing = false;
                    this.inventoryInfo[MAC].RFID = [];
                }
                
                // 确保清理inStockCabinet
                if (this.inStockCabinet[MAC]) {
                    this.inStockCabinet[MAC].RFID = [];
                }
                
                // 释放锁
                if (this.lockManager) {
                    this.lockManager.release(MAC);
                }
            }
        },
        // 超高频调用盘点接口
        async startInventory(MAC: string) {
            this.isPassiveStop = false;
            const deviceStore = useDeviceStore();
            const device = deviceStore.getDeviceBymac(MAC);
            const systemStore = useSystemStore();
            
            if (!device) {
                console.error(`未找到MAC ${MAC} 对应的设备`);
                return false;
            }
            
            // 初始化锁管理器
            this.initLockManager();
            
            // 检查是否已有锁
            if (this.lockManager!.isLocked(MAC)) {
                console.warn(`MAC ${MAC} 正在盘点中，无法重复启动`);
                return false;
            }
            
            this.currentRFIDCount = 0;

            // 初始化盘点信息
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
                };
            }
            
            if (this.inventoryInfo[MAC].isInventory) {
                console.warn(`MAC ${MAC} 盘点已在进行中`);
                return false;
            }
            
            this.inventoryInfo[MAC].isInventory = true;
            const duration = systemStore.systemSettings?.inventoryCountingTime || 5;
            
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
                this.inventoryInfo[MAC].isInventory = false;
            }
            if (this.inStockCabinet[MAC]) {
                this.inStockCabinet[MAC].RFID = [];
            }
            // 释放锁
            if (this.lockManager) {
                this.lockManager.release(MAC);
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
            
            // 初始化锁管理器
            this.initLockManager();
            
            // 检查是否已有锁
            if (this.lockManager!.isLocked(MAC)) {
                console.warn(`MAC ${MAC} 正在盘点中，无法重复启动`);
                return false;
            }
            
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
            } finally {
                this.inventoryInfo[MAC].isInventory = false;
                // 释放锁
                if (this.lockManager) {
                    this.lockManager.release(MAC);
                }
            }
        },
        // 高频停止盘点接口
        async stopHighFrequencyInventory(MAC: string) {
            const deviceStore = useDeviceStore();
            const device = deviceStore.getDeviceBymac(MAC);
            if (!device) return false;
            this.isPassiveStop = true;
            // 清除状态
            if (this.inventoryInfo[MAC]) {
                this.inventoryInfo[MAC].isInventory = false;
            }
            // 释放锁
            if (this.lockManager) {
                this.lockManager.release(MAC);
            }
        },
        // 自动提交盘点结果
        autoSubmitTakeOrResult() {
            const now = dayjs().valueOf();
            const authStore = useAuthStore();
            const deviceStore = useDeviceStore();


            this.takeOrReturnResult.forEach(async (value, MAC) => {
                const device = deviceStore.getDeviceBymac(MAC);
                try {
                    // 检查时间差是否超过35秒
                    if (now - dayjs(value.timeStamp).valueOf() > 35000) {

                        const params = {
                            cabinetID: Number(value.cabinetID || device?.id),
                            userID: Number(authStore.userInfo?.userId),
                            userName: value.userName || authStore.userInfo?.userName || '未知',
                            openDoorTime: value.openDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
                            closeDoorTime: value.closeDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
                            takeList: value.takeList || [],
                            returnList: value.returnList || []
                        };

                        const { error } = await createTakeAndReturnLogApi(params);

                        if (!error) {
                            this.takeOrReturnResult.delete(MAC);
                            console.log(`货柜 ${device.name} 数据自动提交成功`);
                            window.$message?.success(`货柜 ${device.name} 数据自动提交成功`);
                        }
                    }

                } catch (e) {
                    console.error(`MAC ${device.name} 自动提交失败:`, e);
                    window.$message?.error(`货柜 ${device.name} 数据自动提交失败`);
                }
            });
        },
        // 手动提交盘点结果
        async submitTakeOrResult(MAC?: string) {  // 修改参数为可选
            const authStore = useAuthStore();
            const deviceStore = useDeviceStore();
            // 处理指定MAC或全部MAC的逻辑
            const processSubmission = async (targetMAC: string) => {
                const device = deviceStore.getDeviceBymac(targetMAC);
                const value = this.takeOrReturnResult.get(targetMAC);
                if (!value) {
                    console.error(`MAC ${targetMAC} 数据不存在`);
                    window.$message?.error(`提交取用归还记录失败，货柜 ${device?.name} 数据不存在`);
                    return;
                }
                const params = {
                    cabinetID: Number(value.cabinetID || device?.id),
                    userID: Number(authStore.userInfo?.userId),
                    userName: value.userName || authStore.userInfo?.userName || '未知',
                    openDoorTime: value.openDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
                    closeDoorTime: value.closeDoorTime || dayjs().format('YYYY-MM-DD HH:mm:ss'),
                    takeList: value.takeList || [],
                    returnList: value.returnList || []
                }
                try {
                    const { error } = await createTakeAndReturnLogApi(params);
                    if (!error) {
                        this.takeOrReturnResult.delete(targetMAC);
                        // 清除inventoryInfo
                        if (this.inventoryInfo[targetMAC]) {
                            delete this.inventoryInfo[targetMAC];
                        }
                        window.$message?.success(`货柜 ${device?.name} 数据提交成功`);
                        console.log(`货柜 ${device?.name} 数据提交成功`);
                    }
                } catch (e) {
                    window.$message?.error(`货柜 ${device?.name} 数据提交失败`);
                    console.error(`MAC ${targetMAC} 提交失败:`, e);
                }
            };

            if (MAC) {
                // 有参数时处理单个MAC
                await processSubmission(MAC);
            } else {
                // 无参数时处理全部MAC
                const allMACs = Array.from(this.takeOrReturnResult.keys());
                for (const mac of allMACs) {
                    await processSubmission(mac);
                }

            }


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
        },
        
        // 增强异常恢复机制 - 状态回滚
        async rollbackInventoryState(MAC: string, reason: string) {
            console.warn(`开始回滚MAC ${MAC} 的盘点状态，原因: ${reason}`);
            
            try {
                // 1. 保存当前状态用于日志记录
                const currentState = this.inventoryInfo[MAC] ? {
                    MAC,
                    isInventory: this.inventoryInfo[MAC].isInventory,
                    RFID: [...this.inventoryInfo[MAC].RFID],
                    timestamp: this.inventoryInfo[MAC].timestamp,
                    isProcessing: this.inventoryInfo[MAC].isProcessing,
                    currentRFIDCount: this.currentRFIDCount
                } : null;
                
                // 2. 重置计数器
                this.currentRFIDCount = 0;
                
                // 3. 清理MQTT消息队列
                if (window.mqttStore && window.mqttStore.messageQueue) {
                    if (window.mqttStore.messageQueue[MAC]) {
                        window.mqttStore.messageQueue[MAC] = [];
                        console.log(`已清理MAC ${MAC} 的MQTT消息队列`);
                    }
                }
                
                // 4. 重置原子计数器
                if (window.mqttStore && window.mqttStore.atomicCounter) {
                    window.mqttStore.atomicCounter.reset(MAC);
                    console.log(`已重置MAC ${MAC} 的原子计数器`);
                }
                
                // 5. 重置状态管理器
                if (window.mqttStore && window.mqttStore.stateManager) {
                    window.mqttStore.stateManager.resetState(MAC);
                    console.log(`已重置MAC ${MAC} 的状态管理器`);
                }
                
                // 6. 清理库存信息
                if (this.inventoryInfo[MAC]) {
                    this.inventoryInfo[MAC].isInventory = false;
                    this.inventoryInfo[MAC].isProcessing = false;
                    this.inventoryInfo[MAC].RFID = [];
                    this.inventoryInfo[MAC].consumables = {
                        cabinetID: 0,
                        errorData: [],
                        notInStockData: [],
                        returnList: [],
                        takeList: []
                    };
                }
                
                // 7. 清理库存柜信息
                if (this.inStockCabinet[MAC]) {
                    this.inStockCabinet[MAC].RFID = [];
                }
                
                // 8. 释放分布式锁
                if (this.lockManager) {
                    this.lockManager.release(MAC);
                    console.log(`已释放MAC ${MAC} 的分布式锁`);
                }
                
                // 9. 记录回滚日志
                console.log(`MAC ${MAC} 状态回滚完成`, {
                    reason,
                    previousState: currentState,
                    newState: {
                        isInventory: this.inventoryInfo[MAC]?.isInventory,
                        isProcessing: this.inventoryInfo[MAC]?.isProcessing,
                        RFID: this.inventoryInfo[MAC]?.RFID,
                        currentRFIDCount: this.currentRFIDCount
                    }
                });
                
                return true;
                
            } catch (error) {
                console.error(`MAC ${MAC} 状态回滚失败:`, error);
                
                // 强制清理（即使发生错误也要尽量清理）
                try {
                    this.currentRFIDCount = 0;
                    if (this.inventoryInfo[MAC]) {
                        this.inventoryInfo[MAC].isInventory = false;
                        this.inventoryInfo[MAC].isProcessing = false;
                        this.inventoryInfo[MAC].RFID = [];
                    }
                    if (this.inStockCabinet[MAC]) {
                        this.inStockCabinet[MAC].RFID = [];
                    }
                    if (this.lockManager) {
                        this.lockManager.release(MAC);
                    }
                } catch (cleanupError) {
                    console.error(`MAC ${MAC} 强制清理失败:`, cleanupError);
                }
                
                return false;
            }
        },
        
        // 自动恢复机制 - 定期检查和恢复异常状态
        startAutoRecovery() {
            // 每30秒检查一次异常状态
            setInterval(() => {
                this.checkAndRecoverAbnormalStates();
            }, 30000);
            
            console.log('异常状态自动恢复机制已启动');
        },
        
        // 检查并恢复异常状态
        checkAndRecoverAbnormalStates() {
            const now = Date.now();
            const timeoutThreshold = 120000; // 2分钟超时阈值
            
            Object.keys(this.inventoryInfo).forEach(MAC => {
                const info = this.inventoryInfo[MAC];
                
                // 检查是否处于异常状态
                const isAbnormal = (
                    (info.isInventory && (!info.timestamp || now - info.timestamp > timeoutThreshold)) ||
                    (info.isProcessing && (!info.timestamp || now - info.timestamp > timeoutThreshold)) ||
                    (this.lockManager && this.lockManager.isLocked(MAC) && 
                     this.lockManager.getLockInfo(MAC) && 
                     now - this.lockManager.getLockInfo(MAC).timestamp > timeoutThreshold)
                );
                
                if (isAbnormal) {
                    console.warn(`检测到MAC ${MAC} 处于异常状态，开始自动恢复`, {
                        isInventory: info.isInventory,
                        isProcessing: info.isProcessing,
                        timestamp: info.timestamp,
                        elapsed: now - (info.timestamp || 0),
                        isLocked: this.lockManager?.isLocked(MAC)
                    });
                    
                    this.rollbackInventoryState(MAC, '自动恢复机制检测到异常状态');
                }
            });
        },
        
        // 获取系统状态诊断信息
        getSystemDiagnostics() {
            const now = Date.now();
            const diagnostics = {
                timestamp: now,
                inventoryInfo: {},
                lockManager: null,
                globalCounters: {
                    currentRFIDCount: this.currentRFIDCount,
                    isPassiveStop: this.isPassiveStop
                }
            };
            
            // 收集各MAC地址的状态信息
            Object.keys(this.inventoryInfo).forEach(MAC => {
                const info = this.inventoryInfo[MAC];
                diagnostics.inventoryInfo[MAC] = {
                    isInventory: info.isInventory,
                    isProcessing: info.isProcessing,
                    RFID: info.RFID.length,
                    timestamp: info.timestamp,
                    elapsed: info.timestamp ? now - info.timestamp : 0,
                    hasTimeout: info.timestamp ? now - info.timestamp > 120000 : false
                };
            });
            
            // 收集锁管理器状态
            if (this.lockManager) {
                diagnostics.lockManager = {
                    activeLocks: Array.from(this.lockManager.locks.keys()).map(MAC => {
                        const lockInfo = this.lockManager.getLockInfo(MAC);
                        return {
                            MAC,
                            ...lockInfo,
                            elapsed: lockInfo ? now - lockInfo.timestamp : 0
                        };
                    })
                };
            }
            
            return diagnostics;
        }

    }
})