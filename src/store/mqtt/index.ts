import { defineStore } from 'pinia';
import MQTTClient from '@/utils/mqtt/mqttClient';
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import { inventoryApiByIP } from '@/service/api';

interface Subscription {
  topic: string;
  callback: (payload: any, topic: string) => void; // 添加topic参数
}

// 在非组件环境通过 window.$message 提示，避免 inject() 警告
const getMessage = () => {
  const anyWin = typeof window !== 'undefined' ? (window as any) : undefined;
  if (anyWin?.$message) return anyWin.$message;
  return {
    error: (msg: string) => console.error('Message:', msg),
    success: (msg: string) => console.log('Message:', msg),
    warning: (msg: string) => console.warn('Message:', msg)
  } as const;
};
const message = getMessage();

export const useMqttStore = defineStore('mqtt', {
  state: () => ({
    client: null as MQTTClient | null,
    subscriptions: [] as Subscription[],
    isConnected: false
  }),
  actions: {
    // 由于找不到 MQTTConfig 类型，暂时使用 any 类型替代
    initialize(config: any) {
      this.client = new MQTTClient(config);
      this.client.connect();

      // 全局订阅柜门状态主题
      this.client.onConnect(() => {
        this.isConnected = true;
        console.log('MQTT连接已建立'); // 增加日志
      });
      this.client.onClose(() => {
        this.isConnected = false;
      });
    },
    subscribe(topic: string, callback: (payload: any, topic: string) => void) {
      if (!this.client) return;
      // 避免重复订阅
      const exists = this.subscriptions.some(sub => sub.topic === topic);
      if (!exists) {
        this.client.subscribe(topic, (payload, t) => callback(payload, t));
        this.subscriptions.push({ topic, callback });
      }
    },
    unsubscribe(topic: string) {
      if (!this.client) return;

      this.client.unsubscribe(topic);
      this.subscriptions = this.subscriptions.filter(sub => sub.topic !== topic);
    },
    // 柜门状态处理方法
    async handleDoorStatus(payload: { IP: string; Status: 'opened' | 'closed'; Timestamp: string }) {
      console.log('handleDoorStatus', payload);

      const { IP, Status, Timestamp } = payload;
      // 记录该货柜关门时间

      // 处理柜门关闭事件
      if (Status === 'closed') {
        // 调用盘点接口
        if (!IP) {
          message.error('IP地址不存在');
        }
        // 监听到关门时间调用盘点接口
        const { data, error } = await inventoryApiByIP({
          cabinetIPList: [IP]
        });
        if (error) {
          message.error(`${IP}盘点启动失败失败，接口返回错误如下：${error};${data}`);
          return;
        }
      }

      // 处理柜门打开事件
      if (Status === 'opened') {
        // 记录该货柜开门时间
      }
    }
  }
});
