// mqtt.js 在 SUBACK 回调中使用 packets.at(-1)，Android 11 的旧 WebView 需要兼容。
import 'core-js/modules/es.array.at.js';
import { EventEmitter } from 'events';
import type { MqttClient } from 'mqtt';
import mqtt from 'mqtt';
import { MQTT_TOPICS } from '@/settings/mqttTopic';

interface MQTTConfig {
  host: string;
  port?: number;
  path: string;
  username?: string;
  password?: string;
  clientId?: string;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
  useTLS?: boolean;
  // 新增：透传配置
  keepAlive?: number;
  cleanSession?: boolean; // 对应 mqtt.js 的 clean
}

// 刷卡和驱动状态只接收实时消息。报警、盘点等主题仍保留原来的 QoS 和持久会话。
const liveTopics = new Set<string>([MQTT_TOPICS.DEVICE_STATUS, MQTT_TOPICS.NFC_CARD]);

class MQTTClient {
  private client: MqttClient | null = null;

  // 支持同一主题多回调：每个主题维护一个回调集合
  private topics = new Map<string, Set<(payload: any, topic: string) => void>>();

  // 记录已向底层发起订阅的主题，避免重复 subscribe
  private subscribedTopics = new Set<string>();

  private liveReady = new Set<string>();

  // remove custom reconnect attempts; rely on mqtt.js internal reconnect
  // 依赖 mqtt.js 内置重连策略；不维护本地计数

  private config: MQTTConfig;

  private emitter = new EventEmitter();

  constructor(config: MQTTConfig) {
    this.config = {
      port: 1883,
      reconnectInterval: 5000,
      maxReconnectAttempts: 5,
      ...config
    };
  }

  // 连接服务
  connect() {
    const port = this.config.port ?? 1883;
    const useTLS = this.config.useTLS ?? [443, 8085].includes(port);
    const scheme = useTLS ? 'wss' : 'ws';
    const wsUrl = `${scheme}://${this.config.host}:${port}${this.config.path}`;
    console.log('MQTT 连接 URL:', wsUrl);

    // 强制要求用户名与密码
    if (!this.config.username || !this.config.password) {
      console.error('[MQTT] 缺少用户名或密码，已阻止连接');
      return;
    }

    // 禁止随机 clientId：应由上层配置生成并持久化
    const clientId = this.config.clientId;

    this.client = mqtt.connect(wsUrl, {
      username: this.config.username,
      password: this.config.password,
      clientId,
      clean: this.config.cleanSession !== undefined ? Boolean(this.config.cleanSession) : false,
      keepalive: this.config.keepAlive ?? 30,
      reconnectPeriod: this.config.reconnectInterval ?? 5000,
      // Store 在每次 CONNACK 后恢复订阅，避免和 mqtt.js 重复发起。
      resubscribe: false,
      connectTimeout: 30000
    });

    // 以明确方式设置选项（避免上方占位影响可读性）
    // v5 客户端会按照 options 接受上述属性；保持简单以提高兼容性

    // 连接成功
    this.client.on('connect', () => {
      this.subscribedTopics.clear();
      this.liveReady = new Set();
      console.log('MQTT Connected');
      // 对外抛出连接事件；订阅恢复交由 Store 统一处理（避免重复订阅）
      this.emitter.emit('connect');
    });

    // 消息处理
    this.client.on('message', (topic, payload, packet) => {
      // 旧版本持久会话可能仍有 QoS 1 积压。只接受本轮 SUBACK 之后的新实时消息。
      for (const pattern of liveTopics) {
        if (MQTTClient.matchTopic(topic, pattern) &&
            (packet.retain || packet.qos !== 0 || !this.liveReady.has(pattern))) return;
      }
      this.handleMessage(topic, payload);
    });

    // 连接断开
    this.client.on('close', () => {
      this.liveReady = new Set();
      console.log('MQTT Disconnected');
      this.emitter.emit('close');
      // 依赖 mqtt.js 内置 reconnectPeriod 自动重连
    });

    // 错误处理
    this.client.on('error', err => {
      console.error('MQTT Error:', err);
      // 不再触发自定义重连，交给 mqtt.js
    });
  }

  // 添加事件监听方法
  onConnect(callback: () => void) {
    this.emitter.on('connect', callback);
  }

  onClose(callback: () => void) {
    this.emitter.on('close', callback);
  }

  // 未确认实时订阅时不能把本机收不到消息归因于驱动。
  liveSubscriptionsReady() {
    return this.client?.connected === true && this.liveReady.size === liveTopics.size;
  }

  // 订阅主题：同一主题允许注册多个回调；底层仅首次真正订阅
  subscribe(topic: string, callback: (payload: any, topic: string) => void) {
    const set = this.topics.get(topic) ?? new Set();
    if (!set.has(callback)) set.add(callback);
    this.topics.set(topic, set);

    if (this.client?.connected && !this.subscribedTopics.has(topic)) {
      console.log('订阅主题:', topic);
      this.subscribedTopics.add(topic);
      if (!liveTopics.has(topic)) {
        this.client.subscribe(topic, { qos: 1 });
        return;
      }
      const ready = this.liveReady;
      this.client.subscribe(topic, { qos: 0 }, (error, grants) => {
        if (ready !== this.liveReady || !this.subscribedTopics.has(topic)) return;
        if (error || grants?.[0]?.qos !== 0) {
          this.subscribedTopics.delete(topic);
          console.warn('[MQTT] 实时订阅未确认', topic);
          setTimeout(() => {
            if (ready !== this.liveReady || !this.client?.connected) return;
            const active = this.topics.get(topic)?.values().next().value;
            if (active) this.subscribe(topic, active);
          }, 15000);
          return;
        }
        ready.add(topic);
      });
    }
  }

  // 取消订阅：支持可选按回调移除；若该主题已无回调，则真正退订底层
  unsubscribe(topic: string, callback?: (payload: any, topic: string) => void) {
    const set = this.topics.get(topic);
    if (set) {
      if (callback) set.delete(callback);
      else set.clear();

      if (set.size === 0) {
        this.topics.delete(topic);
        this.liveReady.delete(topic);
        if (this.client?.connected && this.subscribedTopics.has(topic)) {
          this.client.unsubscribe(topic);
          this.subscribedTopics.delete(topic);
        }
      } else {
        this.topics.set(topic, set);
      }
    } else {
      this.liveReady.delete(topic);
      // 无本地记录但仍保护性退订
      if (this.client?.connected && this.subscribedTopics.has(topic)) {
        this.client.unsubscribe(topic);
        this.subscribedTopics.delete(topic);
      }
    }
  }

  // 断开连接
  disconnect() {
    this.topics.clear();
    this.subscribedTopics.clear();
    this.liveReady = new Set();
    this.emitter.removeAllListeners();
    this.client?.end(true);
  }

  // 已删除：自定义自动重连逻辑，改为依赖 mqtt.js reconnectPeriod

  // 消息处理
  private handleMessage(topic: string, payload: Buffer) {
    try {
      this.topics.forEach((callbackSet, subscribedTopic) => {
        if (!MQTTClient.matchTopic(topic, subscribedTopic)) return;
        let data: any;
        try {
          data = JSON.parse(payload.toString());
        } catch (e) {
          console.error('Message parse error:', e);
          return;
        }
        // 广播给该主题下的所有回调
        callbackSet.forEach(cb => {
          try {
            cb(data, topic);
          } catch (err) {
            console.error('MQTT callback error:', err);
          }
        });
      });
    } catch (e) {
      console.error('消息处理流程异常:', e);
    }
  }

  // 新增通配符匹配方法 <mcreference link="https://blog.csdn.net/weixin_42028153/article/details/146984847" index="0">0</mcreference>
  private static matchTopic(topic: string, pattern: string): boolean {
    const patternSegments = pattern.split('/');
    const topicSegments = topic.split('/');

    for (let i = 0; i < patternSegments.length; i += 1) {
      const patternSegment = patternSegments[i];
      if (patternSegment === '#') {
        return true;
      }
      if (patternSegment !== '+' && patternSegment !== topicSegments[i]) {
        return false;
      }
    }

    return patternSegments.length === topicSegments.length;
  }

  // 添加消息发布方法
  publish(topic: string, message: any) {
    if (!this.client?.connected) {
      console.error('MQTT client not connected');
      return;
    }
    const payload = JSON.stringify(message);
    this.client.publish(topic, payload, { qos: 1 }, err => {
      if (err) {
        console.error('Publish error:', err);
      }
    });
  }
}

export default MQTTClient;
