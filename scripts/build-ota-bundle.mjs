#!/usr/bin/env node
/**
 * 零外部依赖构建内网 OTA 热更新包：
 * - 将 dist/ 打包为标准 ZIP（根目录直接包含 index.html）
 * - 计算 SHA-256 校验值与字节数
 * - 输出 ota-dist/hcw_web_app-<version>.zip 与 供签名步骤使用的 ota-dist/manifest.json
 *
 * 可选环境变量：
 *   OTA_VERSION          覆盖版本号（默认 package.json 的 version）
 *   OTA_MIN_NATIVE       最低原生壳 versionName（默认 "1.0"）
 *   OTA_FORCE            "true" 时设为强制立即更新（默认 false）
 *   OTA_NOTES            更新说明
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const outDir = path.join(rootDir, 'ota-dist');

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('[build-ota-bundle] 未找到 dist/index.html，请先运行 pnpm run build:android');
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const version = (process.env.OTA_VERSION || pkg.version || '0.0.0').trim();
const minNativeVersion = (process.env.OTA_MIN_NATIVE || '1.0').trim();
const force = String(process.env.OTA_FORCE || '').toLowerCase() === 'true';
const notes = (process.env.OTA_NOTES || '').trim();

if (!/^v?\d+(?:\.\d+)*(?:\+\d+(?:\.\d+)*)?$/.test(version) || !/^v?\d+(?:\.\d+)*$/.test(minNativeVersion)) {
  throw new Error('OTA 版本或最低壳版本无效');
}
const safeVersionForFile = version.replace(/[^a-zA-Z0-9._+-]/g, '_');
const zipFileName = `hcw_web_app-${safeVersionForFile}.zip`;

// 预计算 IEEE 802.3 CRC32 查找表
const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i += 1) {
  let c = i;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function collectFiles(dir, prefix = '') {
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  const files = [];
  for (const entry of entries) {
    if (entry.name === '.DS_Store') continue;
    const abs = path.join(dir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...collectFiles(abs, rel));
    } else if (entry.isFile()) {
      files.push({ abs, rel });
    }
  }
  return files;
}

function toDosTimeDate(date) {
  const year = Math.max(1980, date.getFullYear());
  const dosTime = ((date.getHours() & 0x1f) << 11) | ((date.getMinutes() & 0x3f) << 5) | ((date.getSeconds() >> 1) & 0x1f);
  const dosDate = (((year - 1980) & 0x7f) << 9) | (((date.getMonth() + 1) & 0x0f) << 5) | (date.getDate() & 0x1f);
  return { dosTime, dosDate };
}

function createZipBuffer(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  const now = new Date();
  const { dosTime, dosDate } = toDosTimeDate(now);

  for (const file of files) {
    const raw = fs.readFileSync(file.abs);
    const compressed = zlib.deflateRawSync(raw, { level: 9 });
    const useDeflate = compressed.length < raw.length;
    const payload = useDeflate ? compressed : raw;
    const method = useDeflate ? 8 : 0;
    const checksum = crc32(raw);
    const nameBuf = Buffer.from(file.rel, 'utf8');

    // Local file header (30 bytes + name)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(payload.length, 18);
    localHeader.writeUInt32LE(raw.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, payload);

    // Central directory header (46 bytes + name)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 flag
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(raw.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra length
    centralHeader.writeUInt16LE(0, 32); // comment length
    centralHeader.writeUInt16LE(0, 34); // disk number
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
  }

  const centralBuffer = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuffer.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuffer, eocd]);
}

fs.mkdirSync(outDir, { recursive: true });
const files = collectFiles(distDir);
const zipBuffer = createZipBuffer(files);
const zipPath = path.join(outDir, zipFileName);
fs.writeFileSync(zipPath, zipBuffer);

const sha256 = crypto.createHash('sha256').update(zipBuffer).digest('hex');
const manifest = {
  app: 'hcw_web_app',
  version,
  file: zipFileName,
  sha256,
  size: zipBuffer.length,
  minNativeVersion,
  force,
  notes,
  publishedAt: new Date().toISOString()
};

const manifestPath = path.join(outDir, 'manifest.json');
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

console.log(`[build-ota-bundle] Packaged ${files.length} files -> ${zipPath} (${(zipBuffer.length / 1024 / 1024).toFixed(2)} MB)`);
console.log(`[build-ota-bundle] SHA-256: ${sha256}`);
console.log(`[build-ota-bundle] Manifest -> ${manifestPath}`);
