export interface OtaManifest {
  app: string;
  version: string;
  file: string;
  sha256: string;
  size: number;
  minNativeVersion?: string;
  force?: boolean;
  notes?: string;
  publishedAt?: string;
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
    const left = buildA.split('.');
    const right = buildB.split('.');
    for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
      if (i >= left.length) return -1;
      if (i >= right.length) return 1;
      const x = left[i].replace(/^0+(?=\d)/, '');
      const y = right[i].replace(/^0+(?=\d)/, '');
      if (x === y) continue;
      if (/^\d+$/.test(x) && /^\d+$/.test(y) && x.length !== y.length) return x.length - y.length;
      return x > y ? 1 : -1;
    }
  }
  return 0;
}

export async function verifyManifest(envelope: { payload: string; signature: string }, publicKey: string): Promise<OtaManifest> {
  if (!publicKey || !globalThis.crypto?.subtle) throw new Error('缺少更新公钥或安全验签环境');
  if (typeof envelope?.payload !== 'string' || typeof envelope.signature !== 'string') {
    throw new Error('缺少更新清单签名');
  }
  const decode = (value: string) => Uint8Array.from(atob(value), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    'spki', decode(publicKey), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']
  );
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5', key, decode(envelope.signature), new TextEncoder().encode(envelope.payload)
  );
  if (!valid) throw new Error('更新清单签名无效');
  const raw = JSON.parse(envelope.payload);
  if (
    raw?.app !== 'hcw_web_app' || typeof raw.version !== 'string' ||
    (raw.notes != null && typeof raw.notes !== 'string') ||
    (raw.publishedAt != null && typeof raw.publishedAt !== 'string') ||
    !/^v?\d+(?:\.\d+)*(?:\+\d+(?:\.\d+)*)?$/.test(raw.version) ||
    typeof raw.file !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._+-]*\.zip$/.test(raw.file) ||
    typeof raw.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(raw.sha256) ||
    !Number.isSafeInteger(raw.size) || raw.size <= 0 || typeof raw.force !== 'boolean' ||
    typeof raw.minNativeVersion !== 'string' || !/^v?\d+(?:\.\d+)*$/.test(raw.minNativeVersion)
  ) throw new Error('更新清单内容无效');
  return raw;
}

export function resolveBundleVersion(bundle: { id: string; version: string }, builtinVersion: string): string {
  if (bundle.id === 'builtin') return builtinVersion;
  if (!bundle.id || !bundle.version) throw new Error('无法确认当前热更新版本');
  return bundle.version;
}

/** 操作以用户看过的已签名版本为准，包括更新说明。 */
export function sameRelease(a: OtaManifest, b: OtaManifest): boolean {
  const fields: (keyof OtaManifest)[] = [
    'app', 'version', 'file', 'sha256', 'size', 'minNativeVersion', 'force', 'notes', 'publishedAt'
  ];
  return fields.every(key => a[key] === b[key]);
}

export function classifyUpdate(current: string, native: string, target: OtaManifest) {
  if (compareVersions(target.version, current) <= 0) return 'current';
  if (compareVersions(native, target.minNativeVersion || '0') < 0) return 'requires-apk';
  return 'available';
}
