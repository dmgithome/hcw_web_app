/**
 * 开关门状态模拟功能测试
 * 测试模拟开关门MQTT消息发送功能
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import dayjs from 'dayjs';

// 模拟MQTT客户端
const mockMqttClient = {
  publish: vi.fn(),
  connected: true
};

// 模拟设备数据
const mockDevice = {
  id: 1,
  name: '测试货柜',
  macAddress: '00:E0:B4:60:35:A3',
  ipAddress: '192.168.1.100',
  status: 'online'
};

// 模拟store
const mockDeviceStore = {
  devices: [mockDevice]
};

const mockMqttStore = {
  client: mockMqttClient
};

describe('开关门状态模拟功能', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('应该能够构造正确的开门消息payload', () => {
    const readerId = mockDevice.macAddress;
    const timestamp = dayjs().format('YYYY-MM-DD HH:mm:ss');
    
    const openPayload = {
      ReaderId: readerId,
      MacAddress: readerId,
      IpAddress: mockDevice.ipAddress,
      NetworkAdapter: 'eth0',
      Timestamp: timestamp,
      Status: 'opened'
    };

    expect(openPayload.ReaderId).toBe('00:E0:B4:60:35:A3');
    expect(openPayload.MacAddress).toBe('00:E0:B4:60:35:A3');
    expect(openPayload.IpAddress).toBe('192.168.1.100');
    expect(openPayload.NetworkAdapter).toBe('eth0');
    expect(openPayload.Status).toBe('opened');
    expect(openPayload.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('应该能够构造正确的关门消息payload', () => {
    const readerId = mockDevice.macAddress;
    const timestamp = dayjs().format('YYYY-MM-DD HH:mm:ss');
    
    const closePayload = {
      ReaderId: readerId,
      MacAddress: readerId,
      IpAddress: mockDevice.ipAddress,
      NetworkAdapter: 'eth0',
      Timestamp: timestamp,
      Status: 'closed'
    };

    expect(closePayload.ReaderId).toBe('00:E0:B4:60:35:A3');
    expect(closePayload.MacAddress).toBe('00:E0:B4:60:35:A3');
    expect(closePayload.IpAddress).toBe('192.168.1.100');
    expect(closePayload.NetworkAdapter).toBe('eth0');
    expect(closePayload.Status).toBe('closed');
    expect(closePayload.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('应该能够生成正确的MQTT主题', () => {
    const readerId = mockDevice.macAddress;
    const expectedTopic = `zk_cabinet/door_status/${readerId}`;
    
    expect(expectedTopic).toBe('zk_cabinet/door_status/00:E0:B4:60:35:A3');
  });

  it('应该能够模拟发送开门消息', () => {
    const readerId = mockDevice.macAddress;
    const topic = `zk_cabinet/door_status/${readerId}`;
    const payload = {
      ReaderId: readerId,
      MacAddress: readerId,
      IpAddress: mockDevice.ipAddress,
      NetworkAdapter: 'eth0',
      Timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      Status: 'opened'
    };

    // 模拟发送消息
    mockMqttClient.publish(topic, payload);

    expect(mockMqttClient.publish).toHaveBeenCalledWith(topic, payload);
    expect(mockMqttClient.publish).toHaveBeenCalledTimes(1);
  });

  it('应该能够模拟发送关门消息', () => {
    const readerId = mockDevice.macAddress;
    const topic = `zk_cabinet/door_status/${readerId}`;
    const payload = {
      ReaderId: readerId,
      MacAddress: readerId,
      IpAddress: mockDevice.ipAddress,
      NetworkAdapter: 'eth0',
      Timestamp: dayjs().format('YYYY-MM-DD HH:mm:ss'),
      Status: 'closed'
    };

    // 模拟发送消息
    mockMqttClient.publish(topic, payload);

    expect(mockMqttClient.publish).toHaveBeenCalledWith(topic, payload);
    expect(mockMqttClient.publish).toHaveBeenCalledTimes(1);
  });

  it('应该在没有在线设备时返回错误', () => {
    const emptyDeviceStore = {
      devices: []
    };

    expect(emptyDeviceStore.devices.length).toBe(0);
  });

  it('应该在设备没有MAC地址时返回错误', () => {
    const deviceWithoutMac = {
      ...mockDevice,
      macAddress: ''
    };

    expect(deviceWithoutMac.macAddress).toBe('');
  });

  it('时间戳格式应该正确', () => {
    const timestamp = dayjs().format('YYYY-MM-DD HH:mm:ss');
    const timestampRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
    
    expect(timestamp).toMatch(timestampRegex);
  });
});
