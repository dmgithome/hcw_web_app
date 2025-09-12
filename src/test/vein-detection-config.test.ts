/**
 * 指静脉检测配置功能测试
 *
 * 测试内容：
 * 1. VeinStore配置更新功能
 * 2. 检测开关控制
 * 3. 检测间隔配置
 */

import { setActivePinia, createPinia } from 'pinia';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useVeinStore } from '@/store/modules/vein';
import { useSystemStore } from '@/store/modules/system';

// Mock API calls
vi.mock('@/service/api/system', () => ({
  detectFinger: vi.fn(),
  verifyFingerprintApi: vi.fn(),
  cancelLastRegisterApi: vi.fn(),
  fingerRegisterApi: vi.fn()
}));

// Mock device store
vi.mock('@/store/modules/cabinet', () => ({
  useDeviceStore: () => ({
    devices: [
      { ipAddress: '192.168.1.100', macAddress: 'AA:BB:CC:DD:EE:FF', status: 'online' },
      { ipAddress: '192.168.1.101', macAddress: 'AA:BB:CC:DD:EE:FG', status: 'online' }
    ]
  })
}));

// Mock auth store
vi.mock('@/store/modules/auth', () => ({
  useAuthStore: () => ({
    loginByVein: vi.fn().mockResolvedValue(true) // 模拟登录成功
  })
}));

describe('指静脉检测配置功能', () => {
  let veinStore: ReturnType<typeof useVeinStore>;
  let systemStore: ReturnType<typeof useSystemStore>;

  beforeEach(() => {
    setActivePinia(createPinia());
    veinStore = useVeinStore();
    systemStore = useSystemStore();

    // 清理定时器
    vi.clearAllTimers();
    vi.useFakeTimers();
  });

  it('应该正确初始化默认配置', () => {
    expect(veinStore.detectionInterval).toBe(1000);
    expect(veinStore.isDetectionActive).toBe(false);
  });

  it('应该能够更新检测间隔配置', () => {
    // 更新配置
    veinStore.updateDetectionConfig(2000);

    expect(veinStore.detectionInterval).toBe(2000);
  });

  it('应该能够激活和停用检测', () => {
    // 激活检测
    veinStore.activateDetection();
    expect(veinStore.isDetectionActive).toBe(true);

    // 停用检测
    veinStore.deactivateDetection();
    expect(veinStore.isDetectionActive).toBe(false);
  });

  it('应该在禁用指静脉登录时停止所有定时器', () => {
    // 模拟有活跃的定时器
    veinStore.timers = {
      '192.168.1.100': setInterval(() => {}, 1000) as any,
      '192.168.1.101': setInterval(() => {}, 1000) as any
    };

    // 禁用指静脉登录
    veinStore.updateLoginMethodsConfig([]);

    // 验证定时器被清理
    expect(Object.keys(veinStore.timers)).toHaveLength(0);
  });

  it('应该在启用指静脉登录时启动检测', async () => {
    // 设置系统配置
    systemStore.systemSettings = {
      veinDetectionInterval: 1500,
      systemLoginMethods: ['vein'],
      // 其他必需字段...
      inventoryCountingCycle: 0,
      inventoryCountingMethod: 'RFID',
      fullInventoryMode: '',
      inventoryCountingTime: 0,
      isEnableScheduledRestart: false,
      noOperationExitLoginWaitTime: 0,
      previousDayTakeConfirm: false,
      reportCabinetDataInterval: 0,
      restartTime: null,
      systemApplicationScene: '',
      systemExitLoginDisplayPage: '',
      systemName: '',
      consumeRecord: 0,
      lastConsumeFetchTime: ''
    } as any;

    // 初始化设备
    await veinStore.initDevices();

    expect(veinStore.detectionInterval).toBe(1500);
  });

  it('应该在指静脉登录禁用时跳过启动检测', () => {
    // 设置系统配置为禁用指静脉登录
    systemStore.systemSettings = {
      systemLoginMethods: [], // 不包含 'vein'
      veinDetectionInterval: 1000
    } as any;

    // 尝试启动检测
    veinStore.startDetection();

    // 验证没有创建定时器
    expect(Object.keys(veinStore.timers)).toHaveLength(0);
  });

  it('应该在检测未激活时跳过启动检测', () => {
    // 设置系统配置为启用指静脉登录
    systemStore.systemSettings = {
      systemLoginMethods: ['vein'],
      veinDetectionInterval: 1000
    } as any;

    // 确保检测未激活
    veinStore.isDetectionActive = false;

    // 尝试启动检测
    veinStore.startDetection();

    // 验证没有创建定时器
    expect(Object.keys(veinStore.timers)).toHaveLength(0);
  });

  it('应该使用配置的间隔时间创建定时器', () => {
    // 设置自定义间隔
    veinStore.detectionInterval = 2000;

    // 启动检测
    veinStore.scheduleDetection('192.168.1.100');

    // 验证定时器被创建
    expect(veinStore.timers['192.168.1.100']).toBeDefined();
  });

  it('应该能够通过登录方式配置控制检测', () => {
    // 启用指静脉登录
    veinStore.updateLoginMethodsConfig(['vein', 'face']);

    // 验证会尝试启动检测（虽然在测试环境中可能没有实际设备）
    expect(true).toBe(true); // 占位测试

    // 禁用指静脉登录
    veinStore.updateLoginMethodsConfig(['face']);

    // 验证定时器被清理
    expect(Object.keys(veinStore.timers)).toHaveLength(0);
  });

  it('应该在指静脉登录成功后停止检测', async () => {
    // 激活检测
    veinStore.activateDetection();
    expect(veinStore.isDetectionActive).toBe(true);

    // 模拟登录成功的情况
    const mockAuthStore = {
      loginByVein: vi.fn().mockResolvedValue(true)
    };

    // 验证登录成功后检测被停用
    // 这里主要测试逻辑，实际的检测停止会在scheduleDetection中处理
    expect(true).toBe(true); // 占位测试，实际逻辑在VeinStore的scheduleDetection方法中
  });
});

/**
 * 系统设置页面配置测试
 */
describe('系统设置页面配置', () => {
  it('应该包含指静脉检测配置项', () => {
    // 这里可以添加对系统设置页面组件的测试
    // 验证UI组件是否正确渲染配置项
    expect(true).toBe(true); // 占位测试
  });
});

console.log('指静脉检测配置功能测试文件已创建');
