import { defineStore } from 'pinia';
import MQTTClient from '@/utils/mqtt/mqttClient';
import { EventEmitter } from 'events';  // 新增导入
import { MQTT_TOPICS } from '@/settings/mqttTopic';
import { inventoryApiByIP } from '@/service/api';
import { useMessage } from 'naive-ui';

interface Subscription {
  topic: string;
  callback: (payload: any, topic: string) => void;  // 添加topic参数
}

const message = useMessage();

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
        this.subscribe(MQTT_TOPICS.CABINET_DOOR_STATUS, this.handleDoorStatus);
      });

      this.client.onClose(() => {
        this.isConnected = false;
      });
    },
    subscribe(topic: string, callback: (payload: any, topic: string) => void) {  // 修改回调参数
      if (!this.client) return;
      
      // 添加通配符订阅验证
      if (topic.includes('#') || topic.includes('+')) {
        this.client.subscribe(topic, (payload, topic) => callback(payload, topic), { qos: 1 })  // 传递topic
      } else {
        this.client.subscribe(topic, (payload, topic) => callback(payload, topic))  // 传递topic
      }
      
      // 避免重复订阅
      if (!this.subscriptions.some(sub => sub.topic === topic)) {
        this.client.subscribe(topic, (payload, topic) => callback(payload, topic));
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
        })
        if (error) {
          message.error(IP + "盘点启动失败失败，接口返回错误如下：" + error + ";" + data);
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

