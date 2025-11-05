import { EventEmitter } from 'events';
import type { MqttClient } from 'mqtt';
import mqtt from 'mqtt';
import { initMqttConnection } from '~/src/mqtt';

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
}

// 在类声明中添加事件接口
declare interface MQTTClient {
  on(event: 'connect' | 'close', callback: () => void): this;
}

class MQTTClient {
  private client: MqttClient | null = null;

  private topics = new Map<string, (payload: any, topic: string) => void>(); // 添加topic参数

  private reconnectAttempts = 0;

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
    // 构建完整的 WebSocket URL（按配置或常见端口自动选择 ws/wss）
    const port = this.config.port ?? 1883;
    // 在未显式指定 useTLS 时，仅对常见 WSS 端口（443/8085）启用 TLS；8084 在你的环境是明文 WS
    const guessTLS = this.config.useTLS ?? [443, 8085].includes(port);
    const scheme = guessTLS ? 'wss' : 'ws';
    const wsUrl = `${scheme}://${this.config.host}:${port}${this.config.path}`;
    console.log('MQTT 连接 URL:', wsUrl);

    this.client = mqtt.connect(wsUrl, {
      username: this.config.username,
      password: this.config.password,
      clientId: this.config.clientId || `mqtt_${Math.random().toString(16).substr(2, 8)}`,
      clean: true,
      keepalive: 30,
      reconnectPeriod: 5000,
      connectTimeout: 30000
    });

    // 连接成功
    this.client.on('connect', () => {
      this.reconnectAttempts = 0;
      console.log('MQTT Connected');

      // 自动订阅已注册主题
      this.topics.forEach((callback, topic) => {
        this.client?.subscribe(topic);
      });

      // 立即添加全局连接监听
      initMqttConnection();
      // 对外抛出连接事件
      this.emitter.emit('connect');
    });

    // 消息处理
    this.client.on('message', (topic, payload) => {
      this.handleMessage(topic, payload);
    });

    // 连接断开
    this.client.on('close', () => {
      console.log('MQTT Disconnected');
      this.handleReconnect();
      // 对外抛出断开事件
      this.emitter.emit('close');
    });

    // 错误处理
    this.client.on('error', err => {
      console.error('MQTT Error:', err);
      this.handleReconnect();
    });
  }

  // 添加事件监听方法
  onConnect(callback: () => void) {
    this.emitter.on('connect', callback);
  }

  onClose(callback: () => void) {
    this.emitter.on('close', callback);
  }

  // 订阅主题
  // 订阅主题时添加qos配置
  subscribe(topic: string, callback: (payload: any, topic: string) => void) {
    // 修改参数定义
    this.topics.set(topic, callback);
    if (this.client?.connected) {
      console.log('订阅主题:', topic);
      this.client.subscribe(topic, { qos: 1 });
    }
  }

  // 取消订阅
  unsubscribe(topic: string) {
    this.topics.delete(topic);
    if (this.client?.connected) {
      this.client.unsubscribe(topic);
    }
  }

  // 断开连接
  disconnect() {
    this.client?.end(true);
  }

  // 自动重连逻辑
  private handleReconnect() {
    if (this.reconnectAttempts < this.config.maxReconnectAttempts!) {
      this.reconnectAttempts++;
      console.log(`Reconnecting in ${this.config.reconnectInterval}ms...`);

      setTimeout(() => {
        this.connect();
      }, this.config.reconnectInterval);
    }
  }

  // 消息处理
  private handleMessage(topic: string, payload: Buffer) {
    try {
      this.topics.forEach((callback, subscribedTopic) => {
        if (this.matchTopic(topic, subscribedTopic)) {
          try {
            const data = JSON.parse(payload.toString());
            callback(data, topic); // 添加topic参数传递
          } catch (e) {
            console.error('Message parse error:', e);
          }
        }
      });
    } catch (e) {
      console.error('消息处理流程异常:', e);
    }
  }

  // 新增通配符匹配方法 <mcreference link="https://blog.csdn.net/weixin_42028153/article/details/146984847" index="0">0</mcreference>
  private matchTopic(topic: string, pattern: string): boolean {
    const patternSegments = pattern.split('/');
    const topicSegments = topic.split('/');

    for (let i = 0; i < patternSegments.length; i++) {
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
