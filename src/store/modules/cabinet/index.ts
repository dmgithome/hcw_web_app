import { defineStore } from 'pinia';
import { fetchDevicesApi } from '@/service/api'; // 假设已存在设备接口
import { consumeOrReturnConsumablesApi } from '@/service/api'; // 假设已存在设备接口
import { updateCabinetInfoByID } from '~/src/service/api/deptcabinetgroup';
import { useVeinStore } from '../vein';

// 由于不能将命名空间“CabinetManagement”用作值，这里假设 CabinettParams 是一个全局可用的类型，直接引用该类型名

interface ApiDevice extends CabinetManagement.CabinetParams {
  offlineCount: number;
  lastHeartbeat: number; // 新增最后心跳时间戳
  status: 'online' | 'offline'; // 新增状态字段
}

interface CabinetLoginInfo {
  MAC: string; //货柜MAC地址
  userID: number; //用户ID
  loginTime: string; //登录时间
  openDoorTime: string; //开门时间
  closeDoorTime: string; //关门时间
  // 耗材列表
  RFID: string[]; // RFID 卡号列表

}

export const useDeviceStore = defineStore('device', {
  state: () => ({
    devices: [] as ApiDevice[],
    devicesObj: {} as Record<string, ApiDevice>,
    // 货柜登录信息列表
    cabinetLoginInfo: {} as Record<string, CabinetLoginInfo>, //key是MAC 地址
    // 记录那些柜子出发生物/账号登录验证

  }),

  actions: {
    async fetchDevices() {
      try {
        const { data } = await fetchDevicesApi(1);
        if (data?.length === 0) {
          return
        }
        console.log('获取设备信息列表成功:', data);

        this.devices = data!.map((d: CabinetManagement.CabinetParams) => ({
          ...d,
          offlineCount: 0,
          lastHeartbeat: 0, // 初始化最后心跳时间
        }));

        this.convertArrayToObject(); // 转换数组为对象

        
        // 调用定时器
        const veinStore = useVeinStore();
        veinStore.stopDetection();
        veinStore.initDevices();
        veinStore.startDetection();
      } catch (error) {
        window.$message?.error('获取设备信息失败:' + error);
      }
    },

    updateDevice(updated: Partial<ApiDevice> & { mac: string }) {
      const index = this.devices.findIndex(d => d.macAddress === updated.mac);
      if (index === -1) return

      // 判断之前的状态是否为离线，如果是需要调用接口更新后端状态
      if (this.devices[index].status === 'offline' && updated.status === 'online') {
        // 调用接口更新后端状态
        try {
          const device = this.devices[index];
          updateCabinetInfoByID({
            id: device.id,  // 确保CabinetParams接口包含id字段
            status: 'online'
          });
        } catch (error) {
          console.log("状态更新接口调用失败:", error);

        }
      }

      this.devices[index] = {
        ...this.devices[index],
        ...updated
      };
    },
    // 将数组转换为对象，macAddress作为键
    convertArrayToObject() {
      this.devicesObj = this.devices.reduce((obj, device) => {
        obj[device.macAddress] = device;
        return obj;
      }, {} as Record<string, ApiDevice>);
    },
    // 更新设备状态（增加异步接口调用）
    async updateDeviceStatus(mac: string, status: 'online' | 'offline') {
      const index = this.devices.findIndex(d => d.macAddress === mac);
      if (index === -1) return;

      // 新增状态变更检查
      const device = this.devices[index];
      if (device.status === status) return; // 状态未改变时直接返回


      // 调用接口更新后端状态
      try {
        const device = this.devices[index];
        await updateCabinetInfoByID({
          id: device.id,  // 确保CabinetParams接口包含id字段
          status: status
        });
      } catch (error) {
        console.error('状态更新接口调用失败:', error);
        return; // 接口调用失败时保持原状态
      }

      // 本地状态更新
      this.devices[index].status = status;
      this.devices[index].offlineCount = status === 'online' ? 0 : 10;
      this.convertArrayToObject();
    }

  },

  getters: {
    // 新增主柜获取方法
    getMainCabinet: (state) => {
      let _device = state.devices.find(device => device.type === "main");
      return {
        ipAddress: _device?.ipAddress,
        macAddress: _device?.macAddress,
        name: _device?.name,
        type: _device?.type,
        id: _device?.id,
      }
    },
    getDeviceBymac: (state) => (mac: string) => {
      const device = state.devices.find(d => d.macAddress === mac);
      return {
        ...device
      };
    },
    // 根据ID获取货柜名称
    getDeviceById: (state) => (id: number) => {
      const device = state.devices.find(d => d.id === id);
      return {
        ...device
      };
    },
    // 新增根据名称获取货柜的方法
    getDeviceByName: (state) => (name: string) => {
      const device = state.devices.find(d => d.name === name);
      return device ? device.id : null;
    },
    // 获取对象devicesObj
    getDevicesObj: (state) => {
      return state.devicesObj;
    },
    // 
    getCabinetLoginInfo: (state) => (mac: string) => {
      return state.cabinetLoginInfo[mac];
    }
  },

});


