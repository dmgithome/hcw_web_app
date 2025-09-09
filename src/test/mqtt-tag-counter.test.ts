import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ref } from 'vue';
import { initInventoryHandlers } from '../mqtt';

// Mock stores
const mockInventoryStore = {
    inStockCabinet: {},
    currentRFIDCount: 0,
    loadingVisible: false,
    showInventory: false,
    inventoryInfo: {},
    getInventoryResultByRFID: vi.fn().mockResolvedValue(true)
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
    error: vi.fn()
};

// Mock store hooks
vi.mock('../store', () => ({
    useInventoryStore: () => mockInventoryStore,
    useSystemStore: () => mockSystemStore,
    useAuthStore: () => mockAuthStore
}));

vi.mock('naive-ui', () => ({
    useMessage: () => mockMessage
}));

describe('MQTT标签计数器测试', () => {
    let handlers: any;
    const testMAC = 'AA:BB:CC:DD:EE:FF';

    beforeEach(() => {
        // 重置mock状态
        mockInventoryStore.inStockCabinet = {};
        mockInventoryStore.currentRFIDCount = 0;
        mockInventoryStore.loadingVisible = false;
        mockInventoryStore.showInventory = false;
        mockInventoryStore.inventoryInfo = {};
        
        // 初始化handlers
        handlers = initInventoryHandlers();
    });

    it('应该在盘点开始时重置MQTT消息计数器', async () => {
        // 模拟盘点开始消息
        const startPayload = {
            ReaderId: testMAC,
            IsStopped: ""
        };

        await handlers.handleInventoryResult(startPayload);

        // 验证计数器被重置
        expect(handlers.mqttTagMessageCount.value[testMAC]).toBe(0);
    });

    it('应该正确计数RFID标签消息', () => {
        // 先模拟盘点开始
        const startPayload = {
            ReaderId: testMAC,
            IsStopped: ""
        };
        handlers.handleInventoryResult(startPayload);

        // 模拟接收多个RFID标签消息
        const tagPayloads = [
            { EPC: '123456789012345600', IP: testMAC },
            { EPC: '123456789012345601', IP: testMAC },
            { EPC: '123456789012345602', IP: testMAC }
        ];

        tagPayloads.forEach(payload => {
            handlers.handleRFIDTags(payload, 'test/topic');
        });

        // 验证计数器正确计数
        expect(handlers.mqttTagMessageCount.value[testMAC]).toBe(3);
    });

    it('应该在盘点结束时显示正确的计数信息', async () => {
        // 模拟完整的盘点流程
        const startPayload = {
            ReaderId: testMAC,
            IsStopped: ""
        };
        await handlers.handleInventoryResult(startPayload);

        // 模拟接收RFID标签消息
        const tagPayload = { EPC: '123456789012345600', IP: testMAC };
        handlers.handleRFIDTags(tagPayload, 'test/topic');
        handlers.handleRFIDTags(tagPayload, 'test/topic'); // 重复标签，应该只计数一次去重后的标签

        // 模拟盘点结束
        const endPayload = {
            ReaderId: testMAC,
            IsStopped: false
        };

        // 监听console.log调用
        const consoleSpy = vi.spyOn(console, 'log');
        
        await handlers.handleInventoryResult(endPayload);

        // 验证控制台输出包含正确的计数信息
        expect(consoleSpy).toHaveBeenCalledWith(
            expect.stringContaining('盘点期间收到 2 条MQTT标签消息')
        );
        
        consoleSpy.mockRestore();
    });

    it('应该在盘点正常结束时清空计数器', async () => {
        // 设置初始状态
        mockInventoryStore.inStockCabinet[testMAC] = {
            MAC: testMAC,
            RFID: ['123456789012345600']
        };
        mockInventoryStore.inventoryInfo[testMAC] = {
            isProcessing: true
        };

        // 模拟盘点正常结束
        const normalEndPayload = {
            ReaderId: testMAC,
            IsStopped: true
        };

        await handlers.handleInventoryResult(normalEndPayload);

        // 验证计数器被清空
        expect(handlers.mqttTagMessageCount.value[testMAC]).toBe(0);
    });

    it('应该为不同设备分别计数', () => {
        const testMAC1 = 'AA:BB:CC:DD:EE:F1';
        const testMAC2 = 'AA:BB:CC:DD:EE:F2';

        // 为两个设备分别发送标签消息
        handlers.handleRFIDTags({ EPC: '123456789012345600', IP: testMAC1 }, 'test/topic');
        handlers.handleRFIDTags({ EPC: '123456789012345601', IP: testMAC1 }, 'test/topic');
        handlers.handleRFIDTags({ EPC: '123456789012345602', IP: testMAC2 }, 'test/topic');

        // 验证每个设备的计数器独立工作
        expect(handlers.mqttTagMessageCount.value[testMAC1]).toBe(2);
        expect(handlers.mqttTagMessageCount.value[testMAC2]).toBe(1);
    });
});
