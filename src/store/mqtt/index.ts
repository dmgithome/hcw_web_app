import { defineStore } from 'pinia';
import MQTTClient from '@/utils/mqtt/mqttClient';
import { EventEmitter } from 'events';  // 新增导入

interface Subscription {
  topic: string;
  callback: (payload: any) => void;
}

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

      // 修改事件监听方式
      this.client.onConnect(() => {
        this.isConnected = true;
      });

      this.client.onClose(() => {
        this.isConnected = false;
      });
    },
    subscribe(topic: string, callback: (payload: any) => void) {
      if (!this.client) return;
      console.log('订阅主题：', topic);
      

      // 避免重复订阅
      if (!this.subscriptions.some(sub => sub.topic === topic)) {
        this.client.subscribe(topic, callback);
        this.subscriptions.push({ topic, callback });
      }
    },
    unsubscribe(topic: string) {
      if (!this.client) return;

      this.client.unsubscribe(topic);
      this.subscriptions = this.subscriptions.filter(sub => sub.topic !== topic);
    }
  }
});
