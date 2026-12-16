import { defineStore } from 'pinia';
import { fetchDevicesApi, reportDeviceStatus } from '@/service/api/cabinet';
import { useVeinStore } from '../vein';

// 由于不能将命名空间“CabinetManagement”用作值，这里假设 CabinettParams 是一个全局可用的类型，直接引用该类型名

interface ApiDevice extends CabinetManagement.CabinetParams {
  offlineCount: number;
  lastHeartbeat: number;
  trackingSince?: number;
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
    heartbeatDevices: {} as Record<string, ApiDevice> // 心跳设备存储
  }),

  actions: {
    // 冷启动停留在登录页时，也需要知道本机读卡器对应的设备 ID。
    async fetchDevices(heartbeatOnly = false) {
      try {
        const { data } = await fetchDevicesApi(1, true);
        if (heartbeatOnly && this.devices.length) return;
        if (!data?.length) {
          if (!heartbeatOnly && data) window.$message?.info('暂无设备信息');
          return;
        }
        this.devices = data.map((d: CabinetManagement.CabinetParams) => ({
          ...d,
          offlineCount: 0,
          lastHeartbeat: Date.now(),
          trackingSince: performance.now()
        }));

        this.convertArrayToObject();
        if (heartbeatOnly) return;

        // 初始化指静脉设备列表，但不自动启动检测
        const veinStore = useVeinStore();
        veinStore.stopDetection();
        veinStore.initDevices();
      } catch (error) {
        if (!heartbeatOnly) window.$message?.error(`获取设备信息失败:${error}`);
      }
    },

    async updateDevice(updated: Pick<ApiDevice, 'status'> & { mac: string; lastHeartbeat?: number }, retry = false) {
      const device = this.devices.find(d => d.macAddress === updated.mac);
      if (!device) return false;
      const { id, macAddress } = device;
      if (retry || device.status !== updated.status) {
        try {
          const { error, data } = await reportDeviceStatus({ id, macAddress, status: updated.status });
          if (error || data !== true) return false;
        } catch (error) {
          console.error('状态更新接口调用失败:', error);
          return false;
        }
      }

      // 网络请求期间可能重新拉取过列表，不能按旧下标覆盖其他设备。
      const current = this.devices.find(d => d.id === id && d.macAddress === macAddress);
      if (!current) return false;
      current.status = updated.status;
      current.offlineCount = updated.status === 'online' ? 0 : 10;
      if (updated.lastHeartbeat !== undefined) current.lastHeartbeat = updated.lastHeartbeat;
      return true;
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
    }
  }
});
