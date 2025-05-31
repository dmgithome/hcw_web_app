import mqtt, { MqttClient } from 'mqtt'
import { EventEmitter } from 'events';  // 新增导入

interface MQTTConfig {
  host: string
  port?: number
  path: string,
  username?: string
  password?: string
  clientId?: string
  reconnectInterval?: number
  maxReconnectAttempts?: number
}

// 在类声明中添加事件接口
declare interface MQTTClient {
  on(event: 'connect' | 'close', callback: () => void): this;
}

class MQTTClient {
  private client: MqttClient | null = null
  private topics = new Map<string, (payload: any) => void>()
  private reconnectAttempts = 0
  private config: MQTTConfig
  private emitter = new EventEmitter();
  
  constructor(config: MQTTConfig) {
    this.config = {
      port: 1883,
      reconnectInterval: 5000,
      maxReconnectAttempts: 5,
      ...config
    }
  }

  // 连接服务
  connect() {
    this.client = mqtt.connect({
      host: this.config.host,
      port: this.config.port,
      path: this.config.path,  // 修改这里使用配置的path参数
      protocol: 'ws',
      username: this.config.username,
      password: this.config.password,
      clientId: this.config.clientId || `mqtt_${Math.random().toString(16).substr(2, 8)}`,
      clean: true,
      keepalive: 30
    })

    // 连接成功
    this.client.on('connect', () => {
      this.reconnectAttempts = 0
      console.log('MQTT Connected')
      
      // 自动订阅已注册主题
      this.topics.forEach((callback, topic) => {
        this.client?.subscribe(topic)
      })
    })

    // 消息处理
    this.client.on('message', (topic, payload) => {
      const callback = this.topics.get(topic)
      if (callback) {
        try {
          const data = JSON.parse(payload.toString())
          callback(data)
        } catch (e) {
          console.error('Message parse error:', e)
        }
      }
    })

    // 连接断开
    this.client.on('close', () => {
      console.log('MQTT Disconnected')
      this.handleReconnect()
    })

    // 错误处理
    this.client.on('error', (err) => {
      console.error('MQTT Error:', err)
      this.handleReconnect()
    })
  }

  // 添加事件监听方法
  onConnect(callback: () => void) {
    this.emitter.on('connect', callback);
  }

  onClose(callback: () => void) {
    this.emitter.on('close', callback);
  }
  
  // 在连接成功时触发
  private handleConnect() {
    this.emitter.emit('connect');
  }
  
  // 在连接关闭时触发
  private handleClose() {
    this.emitter.emit('close');
  }

  // 订阅主题
  subscribe(topic: string, callback: (payload: any) => void) {
    this.topics.set(topic, callback)
    if (this.client?.connected) {
      this.client.subscribe(topic)
    }
  }

  // 取消订阅
  unsubscribe(topic: string) {
    this.topics.delete(topic)
    if (this.client?.connected) {
      this.client.unsubscribe(topic)
    }
  }

  // 断开连接
  disconnect() {
    this.client?.end(true)
  }

  // 自动重连逻辑
  private handleReconnect() {
    if (this.reconnectAttempts < this.config.maxReconnectAttempts!) {
      this.reconnectAttempts++
      console.log(`Reconnecting in ${this.config.reconnectInterval}ms...`)

      setTimeout(() => {
        this.connect()
      }, this.config.reconnectInterval)
    }
  }
}

export default MQTTClient