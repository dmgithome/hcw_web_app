import { Capacitor } from '@capacitor/core';

export interface MqttConfig {
  host: string;
  port?: number;
  path?: string;
  username?: string;
  password?: string;
  clientId?: string;
  keepAlive?: number;
  cleanSession?: boolean;
  /** 是否启用 TLS（wss）。未显式指定时将按端口常见习惯推断 */
  useTLS?: boolean;
}

const STORAGE_KEY = 'mqttConfig';

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

type PreferencesPlugin = {
  get(options: { key: string }): Promise<{ value: string | null }>;
  set(options: { key: string; value: string }): Promise<void>;
  remove(options: { key: string }): Promise<void>;
};

async function getPreferences(): Promise<PreferencesPlugin | null> {
  try {
    const maybePlugin =
      (Capacitor as any)?.Plugins?.Preferences ??
      (Capacitor as any)?.Preferences ??
      (typeof Capacitor.getPlugin === 'function' ? Capacitor.getPlugin('Preferences') : null);
    if (maybePlugin) {
      return maybePlugin as PreferencesPlugin;
    }
  } catch (error) {
    console.warn('[MQTT] 获取 Preferences 插件失败:', error);
  }
  return null;
}

function fallbackRead(): MqttConfig | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as MqttConfig;
  } catch (error) {
    console.warn('[MQTT] 读取 localStorage 失败:', error);
    return null;
  }
}

function fallbackWrite(value: MqttConfig) {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch (error) {
    console.warn('[MQTT] 写入 localStorage 失败:', error);
  }
}

export async function loadStoredMqttConfig(): Promise<MqttConfig | null> {
  try {
    const preferences = await getPreferences();
    if (preferences) {
      const { value } = await preferences.get({ key: STORAGE_KEY });
      if (value) return JSON.parse(value) as MqttConfig;
    }
  } catch (error) {
    console.warn('[MQTT] 读取 Preferences 失败，尝试使用 localStorage:', error);
  }
  return fallbackRead();
}

export async function saveMqttConfig(config: MqttConfig): Promise<void> {
  const sanitized = sanitizeMqttConfig(config);
  const serialized = JSON.stringify(sanitized);
  try {
    const preferences = await getPreferences();
    if (preferences) {
      await preferences.set({ key: STORAGE_KEY, value: serialized });
    }
  } catch (error) {
    console.warn('[MQTT] 写入 Preferences 失败，降级到 localStorage:', error);
  }
  fallbackWrite(sanitized);
}

export async function clearMqttConfig(): Promise<void> {
  try {
    const preferences = await getPreferences();
    if (preferences) {
      await preferences.remove({ key: STORAGE_KEY });
    }
  } catch (error) {
    console.warn('[MQTT] 删除 Preferences 失败:', error);
  }
  if (isBrowser()) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn('[MQTT] 删除 localStorage 失败:', error);
    }
  }
}

export async function loadDefaultMqttConfig(baseUrl?: string): Promise<MqttConfig | null> {
  try {
    const url = resolveMqttJsonUrl(baseUrl);
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`加载默认 MQTT 配置失败：${res.status}`);
    const data = (await res.json()) as MqttConfig;
    return sanitizeMqttConfig(data);
  } catch (error) {
    console.error('[MQTT] 获取默认配置失败:', error);
    return null;
  }
}

function resolveMqttJsonUrl(baseUrl?: string): string {
  if (baseUrl) {
    return baseUrl.endsWith('/') ? `${baseUrl}mqtt.json` : `${baseUrl}/mqtt.json`;
  }
  if (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) {
    const currentBase = import.meta.env.BASE_URL;
    return currentBase.endsWith('/') ? `${currentBase}mqtt.json` : `${currentBase}/mqtt.json`;
  }
  return 'mqtt.json';
}

export function sanitizeMqttConfig(config: MqttConfig): MqttConfig {
  const sanitized: MqttConfig = {
    host: config.host?.trim() || '',
    port: config.port !== undefined && config.port !== null ? Number(config.port) : undefined,
    path: config.path ? ensureLeadingSlash(config.path) : '/mqtt',
    username: config.username?.trim() || undefined,
    password: config.password ?? undefined,
    clientId: config.clientId?.trim() || undefined,
    keepAlive: config.keepAlive !== undefined && config.keepAlive !== null ? Number(config.keepAlive) : undefined,
    cleanSession:
      config.cleanSession !== undefined && config.cleanSession !== null ? Boolean(config.cleanSession) : undefined,
    useTLS: config.useTLS !== undefined && config.useTLS !== null ? Boolean(config.useTLS) : undefined
  };
  if (Number.isNaN(sanitized.port!)) sanitized.port = undefined;
  if (Number.isNaN(sanitized.keepAlive!)) sanitized.keepAlive = undefined;

  return sanitized;
}

function ensureLeadingSlash(path: string): string {
  if (!path) return '/mqtt';
  return path.startsWith('/') ? path : `/${path}`;
}
