import { Ref, ref } from 'vue';
import { MQTT_TOPICS } from '~/src/settings/mqttTopic';
import { useMqttStore, useAuthStore, useDeviceStore, useInventoryStore, useSystemStore } from '~/src/store';
import { c, useMessage } from 'naive-ui';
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
    initHeartbeatEvent();// 心跳事件
    initVeinLoginEvent();// 指静脉登录事件
    initFaceLoginEvent();// 人脸识别登录事件

    const inventoryStore = useInventoryStore();
    const { handleRFIDTags, handleInventoryResult } = initInventoryHandlers();

    const mqttStore = useMqttStore();

    // 订阅RFID标签
    mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, handleRFIDTags);
    // 订阅盘点结果
    mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_END, handleInventoryResult);

}

// Move store initializations inside functions NFC
export const initNFCListener = () => {
    const mqttStore = useMqttStore();
    const deviceStore = useDeviceStore();
    const lastLoginTimestamps = ref<Record<string, number>>({}); // 新增防抖记录

    return mqttStore.subscribe(MQTT_TOPICS.NFC_CARD, async (payload, topic) => {
        console.log("收到nfc消息：", payload);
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

            let device = deviceStore.getDeviceBymac(MAC)
            if (!device.ipAddress) {
                if (typeof window.$message !== 'undefined') {
                    window.$message.error("未找到改地址对应的设备信息，请先将设备添加到系统中");
                }
            }
            if (cardNumber) {
                authStore.loginByNFC(
                    device.ipAddress!,
                    cardNumber,
                    MAC
                )
                // if (_rs) {
                //     if (typeof window.$message !== 'undefined') {

                //     }
                // }
            } else {
                if (typeof window.$message !== 'undefined') {
                    window.$message.error("未获取到卡号信息");
                }
            }
        }
    });
}
// 取消订阅nfc 事件
export const uninitNFCListener = () => {
    const mqttStore = useMqttStore();
    mqttStore.unsubscribe(MQTT_TOPICS.NFC_CARD);
}
// 监听货柜报警信息
export const initCabinetAlarm = () => {
    const mqttStore = useMqttStore();
    return mqttStore.subscribe(MQTT_TOPICS.CABINET_ALARM, (payload, topic) => {
        console.log("收到货柜报警消息：", payload);
        if (typeof window.$message !== 'undefined') {
            // window.$message.error("货柜报警");
        }
    });
}
// 取消订阅货柜报警信息
export const uninitCabinetAlarm = () => {
    const mqttStore = useMqttStore();
    mqttStore.unsubscribe(MQTT_TOPICS.CABINET_ALARM);
}


// 监听柜门状态
export function initCabinetDoorStatus() {
    const mqttStore = useMqttStore();
    const inventoryStore = useInventoryStore();
    const lastCloseTimestamps = ref<Record<string, number>>({}); // 将防抖变量提升到函数作用域

    return mqttStore.subscribe(MQTT_TOPICS.CABINET_DOOR_STATUS, async (payload: any, topic: string) => {
        console.log("收到柜门消息：", payload, topic);
        const systemStore = useSystemStore();
        const deviceStore = useDeviceStore();
        const topicParts = topic.split('/');
        const deviceAddress = topicParts[2];
        let MAC = deviceAddress
        let { Status } = payload; // 移除了Timestamp解构
        // 使用dayjs获取当前时间 2023-10-19 14:32:00
        const currentTimestamp = dayjs().format('YYYY-MM-DD HH:mm:ss');
        if (Status === "opened") {
            inventoryStore.addOpenTime(currentTimestamp, MAC);

            // 我需要判断systemStore.systemSettings.takeAndReturnSettings ==="surgerytakeReturn"？ 
            if(systemStore.systemSettings?.takeReturnPage === "surgerytakeReturn"){
                return;
            }

            // 扫码模式下打开弹窗
            if (systemStore.systemSettings?.inventoryCountingMethod === 'scanner' && (systemStore.inventoryType === 'home' || systemStore.inventoryType === 'other')) {
                inventoryStore.showScanDialog = true;
                inventoryStore.updateScanProgress(1); // 开门步骤
            } else if (systemStore.inventoryType === 'hasReturn') {
                inventoryStore.updateScanProgress(2); // 开门步骤
            } else if (systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID' || systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID') {
                // 需要调用停止盘点的接口
                if (systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID') {
                    await highFrequencyUnlock(deviceStore.getDeviceBymac(MAC).ipAddress!)
                    await inventoryStore.stopInventory(MAC)
                } else {
                    await inventoryStore.stopHighFrequencyInventory(MAC)
                }
            }
        }
        else if (Status === "closed") {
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
            if ((systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID' || (systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID') && !["inbound", "validate"].includes(systemStore.inventoryType))) {
                console.log("开始盘点");
                // setTimeout(async () => {
                //     let _rs = await inventoryStore.startInventory(MAC)
                // }, 100);
                if (systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID' ) {
                    await inventoryStore.startInventory(MAC)
                } else if (systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID') {
                    await highFrequencyLock(deviceStore.getDeviceBymac(MAC).ipAddress!)
                    await inventoryStore.startHighFrequencyInventory(MAC, "Quick")
                }

            } else if (systemStore.systemSettings?.inventoryCountingMethod === 'scanner') {
                inventoryStore.updateScanProgress(4); // 关门步骤
            } else if (['inbound', "validate"].includes(systemStore.inventoryType) && systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID') {
                // 高频盘点时采用全盘
                await inventoryStore.startHighFrequencyInventory(MAC, "Full")
            }
            else if (systemStore.inventoryType === 'hasReturn') {
                inventoryStore.updateScanProgress(3); // 关门步骤
            }
        }
    })
}

// 取消订阅柜门状态
export const uninitCabinetDoorStatus = () => {
    const mqttStore = useMqttStore();
    return mqttStore.unsubscribe(MQTT_TOPICS.CABINET_DOOR_STATUS);
}

// 订阅设备心跳消息 / 湿度
// 修改后的initHeartbeatEvent方法
export function initHeartbeatEvent() {
    const mqttStore = useMqttStore();
    const deviceStore = useDeviceStore();

    checkInterval = window.setInterval(() => {
        const now = Date.now();
        deviceStore.devices.forEach(device => {
            if (now - device.lastHeartbeat > 30000) { // 30秒未收到心跳
                if (device.status === 'online') { // 仅在当前在线时更新
                    deviceStore.updateDevice({
                        mac: device.macAddress,
                        status: 'offline'
                    });
                }
            }else {
                if (device.status === 'offline') { // 仅在当前离线时更新
                    deviceStore.updateDevice({
                        mac: device.macAddress,
                        status: 'online'
                    });
                }
            }
        });
    }, 1000);

    return mqttStore.subscribe(MQTT_TOPICS.CABINET_TEMPERATURE, (payload) => {

        const { MacAddress, IpAddress } = payload;
        console.log('设备心跳 payload', payload);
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

    return mqttStore.subscribe(MQTT_TOPICS.FINGER_VEIN_RECOGNITION, async (payload) => {
        let { MAC, FID } = payload;
        const now = Date.now();

        // 防抖检查
        if (lastLoginTimestamps.value[MAC] && now - lastLoginTimestamps.value[MAC] < 500) {
            console.log(`设备${MAC} 500ms内已触发过登录，本次忽略`);
            return;
        }
        lastLoginTimestamps.value[MAC] = now;

        let device = deviceStore.getDeviceBymac(MAC);
        if (device) {
            let _rs = await authStore.loginByVein(FID, MAC);
        } else {
            console.log("未找到对应的设备信息,请先添加设备");
            speakText("未找到对应的设备信息,请先添加设备", 1.2);
        }
    })
}

export function initInventoryHandlers() {
    const inventoryStore = useInventoryStore();
    const systemStore = useSystemStore();
    const authStore = useAuthStore();
    const message = useMessage();

    // 添加MQTT标签消息计数器，按设备MAC地址分别计数
    const mqttTagMessageCount = ref<Record<string, number>>({});

    // 处理RFID标签消息
    const handleRFIDTags = (payload: any, topic: string) => {
        const { EPC: rawEPC, IP: MAC } = payload;
        const EPC = rawEPC.replace(/\s+/g, '').replace(/0{2}$/, '').padStart(18, '0');
        if ((systemStore.inventoryType === 'home' || systemStore.inventoryType === 'other') && (systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID' || systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID')) {
            console.log("收到RFID标签消息：", rawEPC,);

            // 增加MQTT标签消息计数
            if (!mqttTagMessageCount.value[MAC]) {
                mqttTagMessageCount.value[MAC] = 0;
            }
            mqttTagMessageCount.value[MAC]++;

            if (!inventoryStore.inStockCabinet[MAC]) {
                // inventoryStore.currentRFIDCount++
                inventoryStore.inStockCabinet[MAC] = {
                    MAC,
                    userID: Number(authStore.userInfo.userId),
                    RFID: [EPC]
                };
                inventoryStore.currentRFIDCount = 1

            } else if (!inventoryStore.inStockCabinet[MAC].RFID.includes(EPC)) {

                inventoryStore.inStockCabinet[MAC].RFID.push(EPC);
                inventoryStore.currentRFIDCount++

            }
            // 统一根据实际数组长度更新计数

            // if (!inventoryStore.showInventory && inventoryStore.currentRFIDCount > 0) {
            //     inventoryStore.loadingVisible = true;
            // }
        }
    };

    // 处理盘点结果
    const handleInventoryResult = async (payload: any) => {
        const { ReaderId: MAC, IsStopped = "" } = payload;
        console.log("收到盘点结果：", payload);
        if ((systemStore.inventoryType === 'home' || systemStore.inventoryType === 'other') && (systemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID' || systemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID') && IsStopped !== "" && IsStopped === false) {
            // 获取盘点到的标签数量
            const tagCount = inventoryStore.inStockCabinet[MAC]?.RFID?.length || 0;
            const mqttMessageCount = mqttTagMessageCount.value[MAC] || 0;

            console.log(`盘点结束，共盘到 ${tagCount} 个标签`);
            console.log(`盘点期间收到 ${mqttMessageCount} 条MQTT标签消息`);

            // 显示盘点调试信息
            console.log('盘点调试信息:', {
                MAC: MAC,
                tagCount: tagCount,
                mqttMessageCount: mqttMessageCount,
                rfidList: inventoryStore.inStockCabinet[MAC]?.RFID || [],
                currentRFIDCount: inventoryStore.currentRFIDCount
            });

            // 将防抖函数提到外层作用域
            try {
                // inventoryStore.loadingVisible = false;
                const success = await inventoryStore.getInventoryResultByRFID(
                    MAC,
                    inventoryStore.inStockCabinet[MAC]?.RFID || []
                );
                success && (inventoryStore.showInventory = true);
            } catch (e) {
                message.error(`处理失败: ${e}`);
            } finally {
                inventoryStore.loadingVisible = false;
            }
        } else if (IsStopped !== "" && IsStopped === true) {
            // 盘点为正常结束 清空本次盘点到的标签信息
            if (inventoryStore.inStockCabinet[MAC]) {
                inventoryStore.inStockCabinet[MAC].RFID = [];
                inventoryStore.currentRFIDCount = 0;
                inventoryStore.inventoryInfo[MAC].isProcessing = false;
                // 清空MQTT消息计数
                mqttTagMessageCount.value[MAC] = 0;
                // 关闭加载动画
                if (inventoryStore.loadingVisible) {
                    inventoryStore.loadingVisible = false;
                }
            }
        } else {
            console.log("盘点开始");
            // 盘点开始时重置MQTT消息计数器
            mqttTagMessageCount.value[MAC] = 0;

            // 盘点开始
            // if (!inventoryStore.showInventory) {
            //     inventoryStore.loadingVisible = true;
            // }
            if ("scanner" !== systemStore.systemSettings?.inventoryCountingMethod && (systemStore.inventoryType === 'home' || systemStore.inventoryType === 'other')) {
                inventoryStore.loadingVisible = true;
            }

        }
    };
    return {
        handleRFIDTags,
        handleInventoryResult,
        mqttTagMessageCount
    };
}


// 在已有导入后添加以下代码
export function initFaceLoginEvent() {
    const mqttStore = useMqttStore();
    const authStore = useAuthStore();
    const message = useMessage();
    let isLogging = false; // 新增请求状态标志
    let lastCallTime = 0;  // 新增时间戳记录

    return mqttStore.subscribe(MQTT_TOPICS.FACE_DETECTED, debounce((payload: any) => {
        try {
            // 防重复调用检查
            if (isLogging || Date.now() - lastCallTime < 1000) {
                console.log('请求处理中或1秒内已触发，跳过本次请求');
                return;
            }
            if (payload.image?.length > 0) {
                isLogging = true; // 设置请求状态
                lastCallTime = Date.now(); // 记录请求时间 
                authStore.loginByface("data:image/png;base64," + payload.image[0])
                    .then((res) => res)
                    .catch((error) => {
                        message.error('登录失败: ' + error.message);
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
    }, 1000, { leading: true, trailing: false })); // 配置防抖参数
}
