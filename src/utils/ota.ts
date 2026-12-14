import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { getCurrentBaseURL } from '@/service/request';

export interface OtaManifest {
  app: string;
  version: string;
  file: string;
  sha256?: string;
  size?: number;
  minNativeVersion?: string;
  force?: boolean;
  notes?: string;
  publishedAt?: string;
}

export interface OtaStatus {
  isNative: boolean;
  builtinVersion: string;
  currentVersion: string;
  currentBundleId: string;
  nativeVersion: string;
  manifestUrl: string;
}

export interface OtaCheckResult {
  status: 'not-native' | 'no-server' | 'up-to-date' | 'native-update-required' | 'downloaded' | 'applied' | 'error';
  message: string;
  manifest?: OtaManifest;
  bundleId?: string;
}

const OTA_MANIFEST_RELATIVE_PATH = '/updates/hcw_web_app/latest.json';
const OTA_BASE_RELATIVE_PATH = '/updates/hcw_web_app';
const STARTUP_CHECK_DELAY_MS = 8000;

let startupInitialized = false;
let checkInFlight: Promise<OtaCheckResult> | null = null;

function isNativePlatform(): boolean {
  try {
    return Boolean(Capacitor?.isNativePlatform && Capacitor.isNativePlatform());
  } catch {
    return false;
  }
}

/**
 * 规范化内网后端基址（要求绝对 http/https 地址；若是相对路径则返回空）
 */
export function resolveOtaServerOrigin(): string {
  const raw = (getCurrentBaseURL() || '').trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) {
    return raw.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && /^https?:\/\//i.test(window.location.origin)) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return '';
}

export function getOtaManifestUrl(): string {
  const origin = resolveOtaServerOrigin();
  return origin ? `${origin}${OTA_MANIFEST_RELATIVE_PATH}` : '';
}

function buildBundleUrl(origin: string, file: string): string {
  if (/^https?:\/\//i.test(file)) {
    return file;
  }
  const cleanFile = file.replace(/^\/+/, '');
  return `${origin}${OTA_BASE_RELATIVE_PATH}/${cleanFile}`;
}

/**
 * 轻量语义版本比较：支持 "1.0.2"、"1.0.2+20261211"、"v1.0.2"
 * 返回 >0 表示 a > b，<0 表示 a < b，0 表示相等
 */
export function compareVersions(a: string, b: string): number {
  const norm = (v: string) => v.trim().replace(/^v/i, '');
  const na = norm(a);
  const nb = norm(b);
  if (na === nb) return 0;

  const [mainA, buildA = ''] = na.split('+');
  const [mainB, buildB = ''] = nb.split('+');

  const partsA = mainA.split('.').map(n => Number.parseInt(n, 10) || 0);
  const partsB = mainB.split('.').map(n => Number.parseInt(n, 10) || 0);
  const len = Math.max(partsA.length, partsB.length);

  for (let i = 0; i < len; i += 1) {
    const diff = (partsA[i] ?? 0) - (partsB[i] ?? 0);
    if (diff !== 0) return diff;
  }

  if (buildA !== buildB) {
    return buildA > buildB ? 1 : -1;
  }
  return 0;
}

async function fetchManifest(manifestUrl: string): Promise<OtaManifest> {
  const cacheBustedUrl = `${manifestUrl}${manifestUrl.includes('?') ? '&' : '?'}t=${Date.now()}`;

  if (isNativePlatform() && CapacitorHttp) {
    const response = await CapacitorHttp.get({
      url: cacheBustedUrl,
      headers: { 'Cache-Control': 'no-cache' },
      connectTimeout: 5000,
      readTimeout: 8000
    });
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`HTTP ${response.status}`);
    }
    const parsed = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
    return validateManifest(parsed);
  }

  const res = await fetch(cacheBustedUrl, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return validateManifest(await res.json());
}

function validateManifest(raw: any): OtaManifest {
  if (!raw || typeof raw !== 'object') {
    throw new Error('更新清单格式无效');
  }
  if (typeof raw.version !== 'string' || !raw.version.trim()) {
    throw new Error('更新清单缺少 version 字段');
  }
  if (typeof raw.file !== 'string' || !raw.file.trim()) {
    throw new Error('更新清单缺少 file 字段');
  }
  return {
    app: typeof raw.app === 'string' ? raw.app : 'hcw_web_app',
    version: raw.version.trim(),
    file: raw.file.trim(),
    sha256: typeof raw.sha256 === 'string' && raw.sha256.trim() ? raw.sha256.trim().toLowerCase() : undefined,
    size: typeof raw.size === 'number' ? raw.size : undefined,
    minNativeVersion:
      typeof raw.minNativeVersion === 'string' && raw.minNativeVersion.trim() ? raw.minNativeVersion.trim() : undefined,
    force: Boolean(raw.force),
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    publishedAt: typeof raw.publishedAt === 'string' ? raw.publishedAt : ''
  };
}

/**
 * 获取当前应用版本与热更新状态
 */
export async function getOtaStatus(): Promise<OtaStatus> {
  const builtinVersion = typeof PROJECT_APP_VERSION === 'string' ? PROJECT_APP_VERSION : '0.0.0';
  const manifestUrl = getOtaManifestUrl();

  if (!isNativePlatform()) {
    return {
      isNative: false,
      builtinVersion,
      currentVersion: builtinVersion,
      currentBundleId: 'builtin',
      nativeVersion: 'web',
      manifestUrl
    };
  }

  try {
    const info = await CapacitorUpdater.current();
    const bundleVersion = info?.bundle?.version;
    const isBuiltin = !bundleVersion || bundleVersion === 'builtin';
    return {
      isNative: true,
      builtinVersion,
      currentVersion: isBuiltin ? builtinVersion : bundleVersion,
      currentBundleId: info?.bundle?.id || 'builtin',
      nativeVersion: info?.native || '1.0',
      manifestUrl
    };
  } catch {
    return {
      isNative: true,
      builtinVersion,
      currentVersion: builtinVersion,
      currentBundleId: 'builtin',
      nativeVersion: '1.0',
      manifestUrl
    };
  }
}

/**
 * 从内网 hcw_yao 检查并下载热更新包
 * - applyImmediately = false（默认）：调用 next()，下次重启或切后台自动生效，不打断操作
 * - applyImmediately = true：调用 set() 立即重载应用生效
 */
export async function checkAndApplyOtaUpdate(options?: { applyImmediately?: boolean }): Promise<OtaCheckResult> {
  if (checkInFlight) return checkInFlight;

  checkInFlight = (async (): Promise<OtaCheckResult> => {
    if (!isNativePlatform()) {
      return { status: 'not-native', message: '当前为浏览器环境，热更新仅在 Android App 中生效' };
    }

    const origin = resolveOtaServerOrigin();
    if (!origin) {
      return { status: 'no-server', message: '未配置有效的内网服务器地址，跳过热更新检查' };
    }

    try {
      const status = await getOtaStatus();
      const manifest = await fetchManifest(`${origin}${OTA_MANIFEST_RELATIVE_PATH}`);

      if (manifest.minNativeVersion && compareVersions(status.nativeVersion, manifest.minNativeVersion) < 0) {
        return {
          status: 'native-update-required',
          message: `新版本 ${manifest.version} 需要原生壳版本 >= ${manifest.minNativeVersion}（当前 ${status.nativeVersion}），请安装新版 APK`,
          manifest
        };
      }

      if (compareVersions(manifest.version, status.currentVersion) <= 0) {
        return {
          status: 'up-to-date',
          message: `当前已是最新版本（${status.currentVersion}）`,
          manifest
        };
      }

      const bundleUrl = buildBundleUrl(origin, manifest.file);
      const bundle = await CapacitorUpdater.download({
        url: bundleUrl,
        version: manifest.version,
        ...(manifest.sha256 ? { checksum: manifest.sha256 } : {})
      });

      const shouldApplyNow = Boolean(options?.applyImmediately || manifest.force);
      if (shouldApplyNow) {
        await CapacitorUpdater.set({ id: bundle.id });
        return {
          status: 'applied',
          message: `已更新到 ${manifest.version}，正在重新加载`,
          manifest,
          bundleId: bundle.id
        };
      }

      await CapacitorUpdater.next({ id: bundle.id });
      return {
        status: 'downloaded',
        message: `新版本 ${manifest.version} 已在后台下载完成，将在下次重启应用时生效`,
        manifest,
        bundleId: bundle.id
      };
    } catch (err: any) {
      const reason = err?.message || String(err);
      return {
        status: 'error',
        message: `检查或下载更新失败：${reason}`
      };
    }
  })().finally(() => {
    checkInFlight = null;
  });

  return checkInFlight;
}

/**
 * 立即应用一个已下载好的热更新包
 */
export async function applyDownloadedBundle(bundleId: string): Promise<void> {
  if (!isNativePlatform()) return;
  await CapacitorUpdater.set({ id: bundleId });
}

/**
 * 回退到 APK 内置的初始版本（兜底修复用）
 */
export async function resetToBuiltinBundle(): Promise<boolean> {
  if (!isNativePlatform()) return false;
  await CapacitorUpdater.reset();
  return true;
}

/**
 * 应用启动后调用：
 * 1. 立即通知原生壳本次启动成功（防止误回滚）
 * 2. 延迟在后台静默检查一次内网更新（不阻塞首屏启动和登录）
 */
export function initOtaOnStartup(): void {
  if (startupInitialized || !isNativePlatform()) return;
  startupInitialized = true;

  CapacitorUpdater.notifyAppReady().catch(() => {
    // 忽略非支持环境的异常
  });

  window.setTimeout(() => {
    checkAndApplyOtaUpdate({ applyImmediately: false }).catch(() => {
      // 忽略静默检查异常
    });
  }, STARTUP_CHECK_DELAY_MS);
}
