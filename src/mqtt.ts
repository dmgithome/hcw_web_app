import { Ref, ref } from 'vue';
import { MQTT_TOPICS } from '~/src/settings/mqttTopic';
import { useMqttStore, useAuthStore, useDeviceStore, useInventoryStore, useSystemStore } from '~/src/store';
import { useMessage } from 'naive-ui';
import { nfcLogin } from './service/api';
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

    const inventoryStore = useInventoryStore();
    const { handleRFIDTags, handleInventoryResult } = initInventoryHandlers();

    const mqttStore = useMqttStore();

    // 订阅RFID标签
    mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, handleRFIDTags);
    // 订阅盘点结果
    mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_RESULT, handleInventoryResult);

}

// Move store initializations inside functions NFC
export const initNFCListener = () => {
    const mqttStore = useMqttStore();
    const systemStore = useSystemStore();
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
            window.$message.error("货柜报警");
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

    return mqttStore.subscribe(MQTT_TOPICS.CABINET_DOOR_STATUS, (payload: any, topic: string) => {
        console.log("收到柜门消息：", payload, topic);
        const systemStore = useSystemStore();

        const topicParts = topic.split('/');
        const deviceAddress = topicParts[2];
        let MAC = deviceAddress
        let { Status } = payload; // 移除了Timestamp解构

        // 使用dayjs获取当前时间 2023-10-19 14:32:00
        const currentTimestamp = dayjs().format('YYYY-MM-DD HH:mm:ss');

        if (Status === "opened") {
            inventoryStore.addOpenTime(currentTimestamp, MAC);

            // 扫码模式下打开弹窗
            if (systemStore.systemSettings?.inventoryCountingMethod === 'scanner' && (systemStore.inventoryType === 'home' || systemStore.inventoryType === 'other')) {
                inventoryStore.showScanDialog = true;
                inventoryStore.updateScanProgress(1); // 开门步骤
            }
        }
        else if (Status === "closed") {
            inventoryStore.addCloseTime(currentTimestamp, MAC);
            if (systemStore.systemSettings?.inventoryCountingMethod === 'RFID') {
                setTimeout(async () => {
                    let _rs = await inventoryStore.startInventory(MAC)
                }, 100);
            } else if (systemStore.systemSettings?.inventoryCountingMethod === 'scanner') {
                inventoryStore.updateScanProgress(4); // 关门步骤
            }
        }
    })
}

// 取消订阅柜门状态
export const uninitCabinetDoorStatus = () => {
    const mqttStore = useMqttStore();
    return mqttStore.unsubscribe(MQTT_TOPICS.CABINET_DOOR_STATUS);
}

// // 订阅盘点事件
// export function initInventoryEvent() {
//     const mqttStore = useMqttStore();
//     return mqttStore.subscribe(MQTT_TOPICS.RFID_TAGS, (payload, topic) => {
//         console.log("收到盘点消息：", payload, topic);
//     })
// }

// // 订阅盘点停止事件
// export function uninitInventoryEvent() {
//     const mqttStore = useMqttStore();
//     return mqttStore.subscribe(MQTT_TOPICS.RFID_INVENTORY_RESULT, async (payload) => {
//         // console.log("收到盘点停止消息：", payload);
//     })
// }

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
            }
        });
    }, 1000);

    return mqttStore.subscribe(MQTT_TOPICS.CABINET_TEMPERATURE, (payload) => {
        console.log("收到设备温度消息：", payload);
        const { MacAddress, IpAddress } = payload;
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

    // 处理RFID标签消息
    const handleRFIDTags = (payload: any, topic: string) => {
        const { EPC: rawEPC, IP: MAC } = payload;
        const EPC = rawEPC.replace(/\s+/g, '').replace(/0{2}$/, '').padStart(18, '0');
        if ((systemStore.inventoryType === 'home' || systemStore.inventoryType === 'other') && systemStore.systemSettings?.inventoryCountingMethod === 'RFID') {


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

            } else {

            }
            // 统一根据实际数组长度更新计数

            if (!inventoryStore.showInventory && inventoryStore.currentRFIDCount > 0) {
                inventoryStore.loadingVisible = true;
            }
        }
    };

    // 处理盘点结果
    const handleInventoryResult = (payload: any) => {
        const { ReaderId: MAC } = payload;
        if ((systemStore.inventoryType === 'home' || systemStore.inventoryType === 'other') && systemStore.systemSettings?.inventoryCountingMethod === 'RFID') {
            // 将防抖函数提到外层作用域
            if (!inventoryStore.debouncedMap[MAC]) {
                inventoryStore.debouncedMap[MAC] = debounce(async (mac: string) => {
                    try {
                        // inventoryStore.loadingVisible = false;
                        const success = await inventoryStore.getInventoryResultByRFID(
                            mac,
                            inventoryStore.inStockCabinet[mac]?.RFID || []
                        );
                        success && (inventoryStore.showInventory = true);
                    } catch (e) {
                        message.error(`处理失败: ${e}`);
                    }
                }, 4000);
            }
            // 取消未完成的防抖调用并重新计时
            inventoryStore.debouncedMap[MAC].cancel();
            inventoryStore.debouncedMap[MAC](MAC);
        }
    };
    return {
        handleRFIDTags,
        handleInventoryResult
    };
}
