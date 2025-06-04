import { defineStore } from 'pinia';
import { fetchDevicesApi } from '@/service/api'; // 假设已存在设备接口
import { consumeOrReturnConsumablesApi } from '@/service/api'; // 假设已存在设备接口

// 由于不能将命名空间“CabinetManagement”用作值，这里假设 CabinettParams 是一个全局可用的类型，直接引用该类型名

interface CabinetParams {
  cabinetGroupID: number;
  // ID，ID 编号
  id: number;
  // IP地址
  ipAddress: string;
  // Mac地址
  macAddress: string;
  // 货柜名称
  name: string;
  // 状态，online-在线，offline-离线
  status: "online" | "offline";
  // 类型，main-主柜，secondary-副柜
  type: "main" | "secondary";
}

interface ApiDevice extends CabinetParams {

  offlineCount: number; // 离线次数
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
        if (data?.length === 0) throw new Error('获取设备信息列表失败')
        this.devices = data!.map((d: CabinetParams) => ({
          ...d, // 复制其他属性

          offlineCount: 0
        }));
        this.convertArrayToObject(); // 转换数组为对象
      } catch (error) {
        console.error('获取设备信息失败:', error);
      }
    },

    updateDevice(updated: Partial<ApiDevice> & { ip: string }) {
      const index = this.devices.findIndex(d => d.ipAddress === updated.ip);
      if (index === -1) throw new Error('设备不存在');

      this.devices[index] = {
        ...this.devices[index],
        ...updated
      };
    },
    // 将数组转换为对象，ipAddress作为键
    convertArrayToObject() {
      this.devicesObj = this.devices.reduce((obj, device) => {
        obj[device.ipAddress] = device;
        return obj;
      }, {} as Record<string, ApiDevice>);
    },
    // 新消息写入cabinetLoginInfo
    updateCabinetLoginInfo(ip: string, info: CabinetLoginInfo) {
      // 判断是否存在该ip地址
      if (this.cabinetLoginInfo[ip]) {
        // 如果存在，更新信息
        // this.cabinetLoginInfo[ip] = {
        //   ...this.cabinetLoginInfo[ip],
        //   ...info
        // };

        // 如果地址存在先调用接口，再更新信息
        // 调用接口
        consumeOrReturnConsumablesApi({
          list: [
            {
              cabinetID: Number(this.cabinetLoginInfo[ip].MAC),
              closeDoorTime: this.cabinetLoginInfo[ip].closeDoorTime,
              openDoorTime: this.cabinetLoginInfo[ip].openDoorTime,
              dataList: this.cabinetLoginInfo[ip].RFID,
              userID: this.cabinetLoginInfo[ip].userID,
            }
          ]
        })

        this.cabinetLoginInfo[ip] = {
          ...this.cabinetLoginInfo[ip],
          ...info
        }
      } else {
        // 如果不存在，添加信息
        this.cabinetLoginInfo[ip] = info;
      }
    }
  },

  getters: {
    getDeviceByIP: (state) => (ip: string) => {
      const device = state.devices.find(d => d.ipAddress === ip);
      return {
        ...device
      };
    },
    // 获取对象devicesObj
    getDevicesObj: (state) => {
      return state.devicesObj;
    },
    // 
    getCabinetLoginInfo: (state) => (ip: string) => {
      return state.cabinetLoginInfo[ip];
    }
  }
});