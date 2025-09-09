/**
 * MQTT标签计数器功能演示脚本
 * 
 * 这个脚本演示了新增的MQTT标签计数器功能如何工作
 * 模拟盘点过程中的MQTT消息接收和计数
 */

// 模拟Vue的ref函数
function ref(initialValue) {
    return {
        value: initialValue
    };
}

// 模拟stores
const mockInventoryStore = {
    inStockCabinet: {},
    currentRFIDCount: 0,
    loadingVisible: false,
    showInventory: false,
    inventoryInfo: {},
    getInventoryResultByRFID: async (mac, rfidList) => {
        console.log(`📊 调用盘点结果API: MAC=${mac}, RFID数量=${rfidList.length}`);
        return true;
    }
};

const mockSystemStore = {
    inventoryType: 'home',
    systemSettings: {
        inventoryCountingMethod: 'ultraHighFrequencyRFID'
    }
};

const mockAuthStore = {
    userInfo: {
        userId: '123',
        userName: 'testUser'
    }
};

const mockMessage = {
    error: (msg) => console.error(`❌ ${msg}`)
};

// 模拟initInventoryHandlers函数的核心逻辑
function createInventoryHandlers() {
    // 添加MQTT标签消息计数器，按设备MAC地址分别计数
    const mqttTagMessageCount = ref({});

    // 处理RFID标签消息
    const handleRFIDTags = (payload, topic) => {
        const { EPC: rawEPC, IP: MAC } = payload;
        const EPC = rawEPC.replace(/\s+/g, '').replace(/0{2}$/, '').padStart(18, '0');
        
        if ((mockSystemStore.inventoryType === 'home' || mockSystemStore.inventoryType === 'other') && 
            (mockSystemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID' || 
             mockSystemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID')) {
            
            console.log("📡 收到RFID标签消息：", rawEPC);
            
            // 增加MQTT标签消息计数
            if (!mqttTagMessageCount.value[MAC]) {
                mqttTagMessageCount.value[MAC] = 0;
            }
            mqttTagMessageCount.value[MAC]++;
            
            if (!mockInventoryStore.inStockCabinet[MAC]) {
                mockInventoryStore.inStockCabinet[MAC] = {
                    MAC,
                    userID: Number(mockAuthStore.userInfo.userId),
                    RFID: [EPC]
                };
                mockInventoryStore.currentRFIDCount = 1;
            } else if (!mockInventoryStore.inStockCabinet[MAC].RFID.includes(EPC)) {
                mockInventoryStore.inStockCabinet[MAC].RFID.push(EPC);
                mockInventoryStore.currentRFIDCount++;
            }
        }
    };

    // 处理盘点结果
    const handleInventoryResult = async (payload) => {
        const { ReaderId: MAC, IsStopped = "" } = payload;
        console.log("📋 收到盘点结果：", payload);
        
        if ((mockSystemStore.inventoryType === 'home' || mockSystemStore.inventoryType === 'other') && 
            (mockSystemStore.systemSettings?.inventoryCountingMethod === 'ultraHighFrequencyRFID' || 
             mockSystemStore.systemSettings?.inventoryCountingMethod === 'highFrequencyRFID') && 
            IsStopped !== "" && IsStopped === false) {
            
            // 获取盘点到的标签数量
            const tagCount = mockInventoryStore.inStockCabinet[MAC]?.RFID?.length || 0;
            const mqttMessageCount = mqttTagMessageCount.value[MAC] || 0;
            
            console.log(`🏁 盘点结束，共盘到 ${tagCount} 个标签`);
            console.log(`📊 盘点期间收到 ${mqttMessageCount} 条MQTT标签消息`);

            // 显示盘点调试信息
            console.log('🔍 盘点调试信息:', {
                MAC: MAC,
                tagCount: tagCount,
                mqttMessageCount: mqttMessageCount,
                rfidList: mockInventoryStore.inStockCabinet[MAC]?.RFID || [],
                currentRFIDCount: mockInventoryStore.currentRFIDCount
            });

            try {
                const success = await mockInventoryStore.getInventoryResultByRFID(
                    MAC,
                    mockInventoryStore.inStockCabinet[MAC]?.RFID || []
                );
                success && (mockInventoryStore.showInventory = true);
            } catch (e) {
                mockMessage.error(`处理失败: ${e}`);
            } finally {
                mockInventoryStore.loadingVisible = false;
            }
        } else if (IsStopped !== "" && IsStopped === true) {
            // 盘点为正常结束 清空本次盘点到的标签信息
            if (mockInventoryStore.inStockCabinet[MAC]) {
                mockInventoryStore.inStockCabinet[MAC].RFID = [];
                mockInventoryStore.currentRFIDCount = 0;
                mockInventoryStore.inventoryInfo[MAC] = { isProcessing: false };
                // 清空MQTT消息计数
                mqttTagMessageCount.value[MAC] = 0;
                console.log("🧹 清空盘点数据和MQTT消息计数");
                if (mockInventoryStore.loadingVisible) {
                    mockInventoryStore.loadingVisible = false;
                }
            }
        } else {
            console.log("🚀 盘点开始");
            // 盘点开始时重置MQTT消息计数器
            mqttTagMessageCount.value[MAC] = 0;
            
            if ("scanner" !== mockSystemStore.systemSettings?.inventoryCountingMethod && 
                (mockSystemStore.inventoryType === 'home' || mockSystemStore.inventoryType === 'other')) {
                mockInventoryStore.loadingVisible = true;
            }
        }
    };

    return {
        handleRFIDTags,
        handleInventoryResult,
        mqttTagMessageCount
    };
}

// 演示函数
async function demonstrateMqttTagCounter() {
    console.log("🎯 开始演示MQTT标签计数器功能\n");
    
    const handlers = createInventoryHandlers();
    const testMAC = 'AA:BB:CC:DD:EE:FF';
    
    // 1. 模拟盘点开始
    console.log("=== 步骤1: 盘点开始 ===");
    await handlers.handleInventoryResult({
        ReaderId: testMAC,
        IsStopped: ""
    });
    console.log(`计数器状态: ${handlers.mqttTagMessageCount.value[testMAC] || 0}\n`);
    
    // 2. 模拟接收RFID标签消息
    console.log("=== 步骤2: 接收RFID标签消息 ===");
    const tagMessages = [
        { EPC: '123456789012345600', IP: testMAC },
        { EPC: '123456789012345601', IP: testMAC },
        { EPC: '123456789012345600', IP: testMAC }, // 重复消息
        { EPC: '123456789012345602', IP: testMAC },
        { EPC: '123456789012345601', IP: testMAC }, // 重复消息
    ];
    
    for (const msg of tagMessages) {
        handlers.handleRFIDTags(msg, 'test/topic');
        await new Promise(resolve => setTimeout(resolve, 100)); // 模拟时间间隔
    }
    console.log(`计数器状态: ${handlers.mqttTagMessageCount.value[testMAC]}\n`);
    
    // 3. 模拟盘点结束
    console.log("=== 步骤3: 盘点结束 ===");
    await handlers.handleInventoryResult({
        ReaderId: testMAC,
        IsStopped: false
    });
    console.log("");
    
    // 4. 模拟盘点正常结束（清理）
    console.log("=== 步骤4: 盘点正常结束（清理） ===");
    await handlers.handleInventoryResult({
        ReaderId: testMAC,
        IsStopped: true
    });
    console.log(`计数器状态: ${handlers.mqttTagMessageCount.value[testMAC] || 0}\n`);
    
    console.log("✅ 演示完成！");
    console.log("\n📝 总结:");
    console.log("- 盘点开始时计数器重置为0");
    console.log("- 每收到一条MQTT标签消息，计数器+1（包括重复消息）");
    console.log("- 盘点结束时显示总消息数和去重后的标签数");
    console.log("- 盘点正常结束时清空计数器");
}

// 运行演示
if (require.main === module) {
    demonstrateMqttTagCounter().catch(console.error);
}

module.exports = {
    demonstrateMqttTagCounter,
    createInventoryHandlers
};
