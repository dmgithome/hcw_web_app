import { defineStore } from 'pinia';
import { markRaw } from 'vue';
import { useDriverHeartbeatStore } from '@/store/modules/driver-heartbeat';
import MQTTClient from '@/utils/mqtt/mqttClient';
// import { MQTT_TOPICS } from '@/settings/mqttTopic';
import { inventoryApiByIP } from '@/service/api';
import type { MqttConfig } from '@/utils/mqtt/configStorage';
import { sanitizeMqttConfig } from '@/utils/mqtt/configStorage';

type MqttCallback = (payload: any, topic: string) => void;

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
    // 每主题维护一组回调，支持多订阅者并存
    subscriptions: new Map<string, Set<MqttCallback>>(),
    isConnected: false,
    config: null as MqttConfig | null
  }),
  actions: {
    // 由于找不到 MQTTConfig 类型，暂时使用 any 类型替代
    initialize(config: MqttConfig) {
      const sanitized = sanitizeMqttConfig(config);
      if (!sanitized.host) {
        console.error('[MQTT] 初始化失败：host 不能为空');
        return;
      }
      if (!sanitized.username || !sanitized.password) {
        console.error('[MQTT] 初始化失败：必须填写用户名与密码');
        return;
      }
      // 强制持久会话：若未指定，则默认 cleanSession=false
      if (sanitized.cleanSession === undefined || sanitized.cleanSession === null) {
        (sanitized as any).cleanSession = false;
      }
      // clientId 若为空，交由 system store 生成并持久化；此处仅兜底防止随机
      if (!sanitized.clientId || sanitized.clientId.length === 0) {
        const fallbackId = `hv_${Date.now().toString(36)}_${Math.random().toString(16).slice(2, 8)}`;
        (sanitized as any).clientId = fallbackId;
      }

      // 不再使用初始化时的快照；改为在 onConnect 中基于当前 subscriptions 重新订阅，
      // 以解决“初始化后新增订阅但 connect 才触发”的订阅丢失问题。

      if (this.client) {
        try {
          this.client.disconnect();
        } catch (error) {
          console.warn('[MQTT] 断开旧连接失败:', error);
        }
      }

      this.config = sanitized;
      this.isConnected = false;
      const heartbeats = useDriverHeartbeatStore();
      heartbeats.connection(false);
      this.client = markRaw(new MQTTClient({
        ...sanitized,
        port: sanitized.port ?? 1883,
        path: sanitized.path ?? '/mqtt'
      }));
      const currentClient = this.client;

      // 连接成功后按当前 subscriptions 全量重订阅（含连接前新增的订阅）
      currentClient.onConnect(() => {
        if (currentClient !== this.client) return;
        this.isConnected = true;
        heartbeats.connection(true);
        console.log('MQTT连接已建立');
        this.resubscribeAll();
      });
      currentClient.onClose(() => {
        if (currentClient !== this.client) return;
        this.isConnected = false;
        heartbeats.connection(false);
      });
      currentClient.connect();
    },
    async applyConfig(config: MqttConfig) {
      this.initialize(config);
    },
    async reloadStoredConfig(loader: () => Promise<MqttConfig | null>) {
      const next = await loader();
      if (next) {
        this.initialize(next);
      }
    },
    subscribe(topic: string, callback: MqttCallback) {
      // 每主题维护回调集合，防止覆盖与重复添加
      const set = this.subscriptions.get(topic) ?? new Set<MqttCallback>();
      if (!set.has(callback)) set.add(callback);
      this.subscriptions.set(topic, set);
      if (this.client) this.client.subscribe(topic, callback);
    },
    unsubscribe(topic: string) {
      if (!this.client) {
        this.subscriptions.delete(topic);
        return;
      }
      const set = this.subscriptions.get(topic);
      if (!set || set.size === 0) {
        // 兼容原语义：仍然尝试退订底层
        this.client.unsubscribe(topic);
        this.subscriptions.delete(topic);
        return;
      }
      // 移除该主题下所有已登记回调，并通知底层按回调退订
      set.forEach(cb => this.client?.unsubscribe(topic, cb));
      this.subscriptions.delete(topic);
    },
    resubscribeAll() {
      if (!this.client) return;
      this.subscriptions.forEach((set, topic) => {
        set.forEach(cb => this.client?.subscribe(topic, cb));
      });
    },
    // 柜门状态处理方法
    async handleDoorStatus(payload: { IP: string; Status: 'opened' | 'closed'; Timestamp: string }) {
      console.log('handleDoorStatus', payload);

      const { IP, Status } = payload;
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
