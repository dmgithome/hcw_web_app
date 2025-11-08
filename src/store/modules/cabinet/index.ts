import { defineStore } from 'pinia';
import dayjs from 'dayjs';
import { addErrorLogApi, fetchDevicesApi } from '@/service/api'; // 假设已存在设备接口
import { updateCabinetInfoByID } from '~/src/service/api/deptcabinetgroup';
import { useVeinStore } from '../vein';

// 由于不能将命名空间“CabinetManagement”用作值，这里假设 CabinettParams 是一个全局可用的类型，直接引用该类型名

interface ApiDevice extends CabinetManagement.CabinetParams {
  offlineCount: number;
  lastHeartbeat: number; // 新增最后心跳时间戳
  status: 'online' | 'offline'; // 新增状态字段
}

interface CabinetLoginInfo {
  MAC: string; // 货柜MAC地址
  userID: number; // 用户ID
  loginTime: string; // 登录时间
  openDoorTime: string; // 开门时间
  closeDoorTime: string; // 关门时间
  // 耗材列表
  RFID: string[]; // RFID 卡号列表
}

export const useDeviceStore = defineStore('device', {
  state: () => ({
    devices: [] as ApiDevice[],
    devicesObj: {} as Record<string, ApiDevice>,
    // 货柜登录信息列表
    cabinetLoginInfo: {} as Record<string, CabinetLoginInfo>, // key是MAC 地址
    // 记录那些柜子出发生物/账号登录验证
    heartbeatDevices: {} as Record<string, ApiDevice>, // 心跳设备存储
    // 设备驱动状态：按 MAC 聚合 mqtt/mcnfc/芯联的连接与激活状态
    deviceDriverStatus: {} as Record<
      string,
      {
        lastSeen: number;
        mqtt?: { connected?: boolean };
        mcnfc?: { activated?: boolean; connected?: boolean };
        xinlian?: { activated?: boolean; connected?: boolean };
      }
    >
  }),

  actions: {
    // 添加重置设备状态方法
    // resetDeviceState() {
    //   this.devices = [];
    //   this.devicesObj = {};
    //   this.cabinetLoginInfo = {};
    //   this.heartbeatDevices = {};
    // },
    // 修改fetchDevices时的初始化逻辑
    async fetchDevices() {
      try {
        const { data } = await fetchDevicesApi(1);
        if (data?.length === 0) {
          window.$message?.info('暂无设备信息');
          return;
        }
        console.log('获取设备信息列表成功:', data);

        this.devices = data!.map((d: CabinetManagement.CabinetParams) => ({
          ...d,
          offlineCount: 0,
          lastHeartbeat: Date.now() // 初始化为当前时间
        }));

        this.convertArrayToObject(); // 转换数组为对象

        // 初始化指静脉设备列表，但不自动启动检测
        const veinStore = useVeinStore();
        veinStore.stopDetection();
        veinStore.initDevices();
      } catch (error) {
        window.$message?.error(`获取设备信息失败:${error}`);
      }
    },

    async updateDevice(updated: Partial<ApiDevice> & { mac: string }) {
      const index = this.devices.findIndex(d => d.macAddress === updated.mac);
      if (index === -1) return;

      const originalStatus = this.devices[index].status;
      const newStatus = updated.status || originalStatus;

      // 状态变更时调用接口
      if (originalStatus !== newStatus) {
        try {
          await updateCabinetInfoByID({
            id: this.devices[index].id,
            status: newStatus
          });

          // 新增离线状态异常记录
          if (newStatus === 'offline') {
            await addErrorLogApi({
              cabinetID: this.devices[index].id,
              reason: '设备离线',
              status: '400',
              type: 'hardwareCommunicationException',
              position: this.devices[index].name,
              datetime: dayjs().format('YYYY-MM-DD HH:mm:ss')
            });
          }
        } catch (error) {
          console.error('状态更新接口调用失败:', error);
          return;
        }
      }

      // 统一维护offlineCount状态
      const offlineCount = newStatus === 'online' ? 0 : 10;

      this.devices[index] = {
        ...this.devices[index],
        ...updated,
        offlineCount
      };

      this.convertArrayToObject();
    },
    // 将数组转换为对象，macAddress作为键
    convertArrayToObject() {
      this.devicesObj = this.devices.reduce(
        (obj, device) => {
          obj[device.macAddress] = device;
          return obj;
        },
        {} as Record<string, ApiDevice>
      );
    },
    updateHeartbeatDevice(payload: { IpAddress: string; MacAddress: string }) {
      const deviceKey = `${payload.IpAddress}-${payload.MacAddress}`;
      const actualDevice = this.devices.find(d => d.macAddress === payload.MacAddress);

      console.log('设备心跳 actualDevice', actualDevice);

      this.heartbeatDevices[deviceKey] = {
        ...this.heartbeatDevices[deviceKey],
        ipAddress: payload.IpAddress,
        macAddress: payload.MacAddress,
        status: actualDevice?.status || 'offline', // 同步实际状态
        lastHeartbeat: Date.now()
      };
    },
    /**
     * 更新设备驱动状态（由 MQTT device/connection/status/# 上报）
     * 幂等：按 Timestamp 丢弃旧消息
     */
    updateDeviceDriverStatus(
      mac: string,
      patch: {
        timestamp?: number;
        mqtt?: { connected?: boolean };
        mcnfc?: { activated?: boolean; connected?: boolean };
        xinlian?: { activated?: boolean; connected?: boolean };
      }
    ) {
      const current = this.deviceDriverStatus[mac];
      const ts = patch.timestamp ?? Date.now();
      if (current && current.lastSeen && ts < current.lastSeen) return; // 丢弃旧消息
      this.deviceDriverStatus[mac] = {
        lastSeen: ts,
        mqtt: { ...(current?.mqtt || {}), ...(patch.mqtt || {}) },
        mcnfc: { ...(current?.mcnfc || {}), ...(patch.mcnfc || {}) },
        xinlian: { ...(current?.xinlian || {}), ...(patch.xinlian || {}) }
      };
    }
  },

  getters: {
    // 获取心跳设备列表
    getHeartbeatDevices: state => state.heartbeatDevices,
    // 新增主柜获取方法
    getMainCabinet: state => {
      const mainDevice = state.devices.find(device => device.type === 'main');
      return {
        ipAddress: mainDevice?.ipAddress,
        macAddress: mainDevice?.macAddress,
        name: mainDevice?.name,
        type: mainDevice?.type,
        id: mainDevice?.id
      };
    },
    getDeviceBymac: state => (mac: string) => {
      const device = state.devices.find(d => d.macAddress === mac);
      return {
        ...device
      };
    },
    // 根据ID获取货柜名称
    getDeviceById: state => (id: number) => {
      const device = state.devices.find(d => d.id === id);
      return {
        ...device
      };
    },
    // 新增根据名称获取货柜的方法
    getDeviceByName: state => (name: string) => {
      const device = state.devices.find(d => d.name === name);
      return device ? device.id : null;
    },
    // 获取对象devicesObj
    getDevicesObj: state => {
      return state.devicesObj;
    },
    //
    getCabinetLoginInfo: state => (mac: string) => {
      return state.cabinetLoginInfo[mac];
    },
    // 列出设备驱动状态，按最近上报时间倒序
    listDeviceDriverStatus: state => () =>
      Object.entries(state.deviceDriverStatus)
        .map(([mac, status]) => ({ mac, ...status }))
        .sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0)),
    // 按 MAC 获取驱动状态
    getDeviceDriverStatus: state => (mac: string) => state.deviceDriverStatus[mac]
  }
});
