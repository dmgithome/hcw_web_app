import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { computed, reactive } from 'vue';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { getCurrentBaseURL } from '@/service/request';

import { assertUpdateIdle } from './update-guard';
import { compareVersions, resolveBundleVersion, verifyManifest, sameRelease, classifyUpdate } from './ota-policy';
import type { OtaManifest } from './ota-policy';

declare const PROJECT_RELEASE_NOTES: string;

export { compareVersions };
export type { OtaManifest };

export interface OtaStatus {
  isNative: boolean;
  builtinVersion: string;
  currentVersion: string;
  currentBundleId: string;
  nativeVersion: string;
  manifestUrl: string;
}

const OTA_MANIFEST_RELATIVE_PATH = '/updates/hcw_web_app/latest.json';
const OTA_BASE_RELATIVE_PATH = '/updates/hcw_web_app';
const STARTUP_CHECK_DELAY_MS = 8000;

let startupInitialized = false;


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
  return `${origin}${OTA_BASE_RELATIVE_PATH}/${file}`;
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
    return verifyManifest(parsed, UPDATE_PUBLIC_KEY);
  }

  const res = await fetch(cacheBustedUrl, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return verifyManifest(await res.json(), UPDATE_PUBLIC_KEY);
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
    return {
      isNative: true,
      builtinVersion,
      currentVersion: resolveBundleVersion(info.bundle, builtinVersion),
      currentBundleId: info.bundle.id,
      nativeVersion: info.native,
      manifestUrl
    };
  } catch {
    return {
      isNative: true,
      builtinVersion,
      currentVersion: '未知',
      currentBundleId: '',
      nativeVersion: '',
      manifestUrl
    };
  }
}

type UpdateState = 'idle' | 'current' | 'available' | 'requires-apk' | 'ready';
const seenKey = 'hcw.ota.lastViewedVersion';
const buildVersion = typeof PROJECT_APP_VERSION === 'string' ? PROJECT_APP_VERSION : '0.0.0';
const installedNotes = typeof PROJECT_RELEASE_NOTES === 'string' ? PROJECT_RELEASE_NOTES : '';
export const ota = reactive({
  status: { currentVersion: buildVersion, currentBundleId: '', nativeVersion: '', manifestUrl: '', isNative: isNativePlatform(), builtinVersion: buildVersion } as OtaStatus,
  phase: 'idle' as UpdateState,
  operation: '' as '' | 'checking' | 'downloading' | 'applying',
  progress: 0,
  error: '',
  manifest: null as OtaManifest | null,
  bundleId: '',
  installedNotes,
  unread: false
});
export const hasUpgrade = computed(() => ['available', 'requires-apk', 'ready'].includes(ota.phase));

export function markVersionViewed() {
  ota.unread = false;
  try { localStorage.setItem(seenKey, ota.status.currentVersion); } catch { /* 私有存储不可用时仍允许手动检查 */ }
}

function clearCandidate() {
  ota.phase = 'idle';
  ota.bundleId = '';
  ota.manifest = null;
}

function ensureSource(url: string) {
  if (!url || getOtaManifestUrl() !== url) throw new Error('服务器设置已变化，请重新检查更新');
}

async function refreshStatus() {
  const status = await getOtaStatus();
  if (!status.isNative || !status.currentBundleId || !status.nativeVersion) throw new Error('无法读取设备版本，请稍后重试');
  if (ota.status.manifestUrl !== status.manifestUrl || ota.status.currentVersion !== status.currentVersion) clearCandidate();
  ota.status = status;
  try {
    ota.unread = status.currentBundleId !== 'builtin' && localStorage.getItem(seenKey) !== status.currentVersion;
  } catch { ota.unread = false; }
  return status;
}

async function matchingBundle(manifest: OtaManifest) {
  const { bundles } = await CapacitorUpdater.list();
  return bundles.find(item =>
    item.status === 'pending' && item.version === manifest.version && item.checksum === manifest.sha256 &&
    item.id && item.id !== ota.status.currentBundleId
  );
}

function messageOf(error: unknown) {
  return error instanceof Error ? error.message : '更新服务暂时不可用，请稍后重试';
}

let lastCheck = 0;
/** 启动、定时和手动检查仅请求清单，绝不启动下载。 */
export async function checkForUpdates() {
  if (!ota.status.isNative || ota.operation) return;
  ota.operation = 'checking';
  ota.error = '';
  lastCheck = Date.now();
  try {
    const status = await refreshStatus();
    if (!status.manifestUrl) throw new Error('请先设置内网服务器地址');
    const manifest = await fetchManifest(status.manifestUrl);
    ensureSource(status.manifestUrl);
    const phase = classifyUpdate(status.currentVersion, status.nativeVersion, manifest);
    const stored = phase === 'available' ? await matchingBundle(manifest).catch(() => undefined) : undefined;
    ensureSource(status.manifestUrl);
    ota.manifest = manifest;
    ota.phase = stored ? 'ready' : phase;
    ota.bundleId = stored?.id || '';
    if (manifest.version === status.currentVersion && manifest.notes) ota.installedNotes = manifest.notes;
  } catch (error) {
    clearCandidate();
    ota.error = messageOf(error);
  } finally {
    ota.operation = '';
  }
}

async function verifyChoice(selected: OtaManifest, url: string) {
  ensureSource(url);
  const fresh = await fetchManifest(url);
  const current = await getOtaStatus();
  ensureSource(url);
  if (!sameRelease(selected, fresh) || current.currentBundleId !== ota.status.currentBundleId ||
      !current.currentBundleId || !current.nativeVersion ||
      classifyUpdate(current.currentVersion, current.nativeVersion, fresh) !== 'available') {
    throw new Error('版本或更新说明已变化，请重新检查后确认');
  }
}

export async function downloadUpdate() {
  const selected = ota.manifest;
  if (ota.operation || ota.phase !== 'available' || !selected) return;
  const url = ota.status.manifestUrl;
  ota.operation = 'downloading';
  ota.error = '';
  ota.progress = 0;
  try {
    await verifyChoice(selected, url);
    const bundle = await CapacitorUpdater.download({
      url: buildBundleUrl(resolveOtaServerOrigin(), selected.file),
      version: selected.version,
      checksum: selected.sha256
    });
    ensureSource(url);
    if (!bundle.id || bundle.version !== selected.version || bundle.checksum !== selected.sha256) {
      throw new Error('下载文件与签名清单不一致，请重新检查');
    }
    ota.bundleId = bundle.id;
    ota.phase = 'ready';
  } catch (error) {
    clearCandidate();
    ota.error = messageOf(error);
  } finally {
    ota.operation = '';
  }
}

/** 只允许用户明确确认后重载。检查期间切页、退到后台或业务状态变化都取消本次操作。 */
export async function applyDownloadedBundle(stillOpen: () => boolean) {
  const selected = ota.manifest;
  const id = ota.bundleId;
  if (ota.operation || ota.phase !== 'ready' || !selected || !id) return;
  ota.operation = 'applying';
  ota.error = '';
  try {
    const url = ota.status.manifestUrl;
    await verifyChoice(selected, url);
    const stored = await matchingBundle(selected);
    if (stored?.id !== id) throw new Error('下载内容已变化，请重新检查');
    ensureSource(url);
    if (!stillOpen() || document.visibilityState !== 'visible') throw new Error('页面已切换，更新已暂停');
    assertUpdateIdle();
    await CapacitorUpdater.set({ id });
  } catch (error) {
    clearCandidate();
    ota.error = messageOf(error);
  } finally {
    ota.operation = '';
  }
}

export async function resetToBuiltinBundle() {
  if (!isNativePlatform() || ota.operation || document.visibilityState !== 'visible') return;
  assertUpdateIdle();
  ota.operation = 'applying';
  try { await CapacitorUpdater.reset(); } finally { ota.operation = ''; }
}

export function initOtaOnStartup(): void {
  if (startupInitialized || !isNativePlatform()) return;
  startupInitialized = true;
  void CapacitorUpdater.notifyAppReady().catch(() => undefined);
  void refreshStatus().catch(() => undefined);
  void CapacitorUpdater.addListener('updaterEvent', event => {
    if (event.type === 'download' && ota.operation === 'downloading' && event.data.bundle.version === ota.manifest?.version) {
      ota.progress = Math.max(0, Math.min(100, Math.round(event.data.percent)));
    }
  }).catch(() => undefined);
  const checkIfDue = () => {
    if (document.visibilityState === 'visible' && Date.now() - lastCheck >= 2 * 60 * 60 * 1000) void checkForUpdates();
  };
  window.setTimeout(checkIfDue, STARTUP_CHECK_DELAY_MS);
  window.setInterval(checkIfDue, 15 * 60 * 1000);
  document.addEventListener('visibilitychange', checkIfDue);
}
