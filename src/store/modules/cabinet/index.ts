import { defineStore } from 'pinia';
import { fetchDevicesApi } from '@/service/api'; // 假设已存在设备接口

interface ApiDevice extends CabinetParams {

    offlineCount: number; // 离线次数
}

export const useDeviceStore = defineStore('device', {
  state: () => ({
    devices: [] as ApiDevice[],
    devicesObj: {} as Record<string, ApiDevice>,
  }),
  
  actions: {
    async fetchDevices() {
      try {
        const { data } = await fetchDevicesApi(1);
        if(data?.length === 0) throw new Error('获取设备信息列表失败')
        this.devices = data!.map((d: CabinetParams) => ({
         ...d, // 复制其他属性
          
          offlineCount: 0
        }));
        this.convertArrayToObject(); // 转换数组为对象
      } catch (error) {
        console.error('获取设备信息失败:', error);
      }
    },

    updateDevice(updated: Partial<ApiDevice> & { mac: string }) {
      const index = this.devices.findIndex(d => d.macAddress === updated.mac);
      if (index === -1) throw new Error('设备不存在');
      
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
    }
  },

  getters: {
    getDeviceByMac: (state) => (mac: string) => {
      const device = state.devices.find(d => d.macAddress === mac);
      return {
        ...device,
        // 货柜地址映射逻辑（根据实际需求修改）
        location: device ? `货柜区-${device.type}-${mac.slice(-4)}` : undefined
      };
    },
    // 获取对象devicesObj
    getDevicesObj: (state) => {
      return state.devicesObj;
    }
  }
});