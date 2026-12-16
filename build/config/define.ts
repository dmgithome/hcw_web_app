import fs from 'node:fs';
import path from 'node:path';
import dayjs from 'dayjs';

function resolveAppVersion(): string {
  const pkgPath = path.resolve(process.cwd(), 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version?: string };
  const version = process.env.OTA_VERSION?.trim() || process.env.VITE_APP_VERSION?.trim() || pkg.version;
  if (!version || !/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Web 版本号应为三段数字，例如 0.10.6');
  return version;
}

/** 项目构建时间 */
const PROJECT_BUILD_TIME = JSON.stringify(dayjs().format('YYYY-MM-DD HH:mm:ss'));

/** 项目应用版本号（优先读取构建期 OTA_VERSION，默认 package.json version） */
const PROJECT_APP_VERSION = JSON.stringify(resolveAppVersion());

export const viteDefine = {
  PROJECT_BUILD_TIME,
  PROJECT_APP_VERSION,
  PROJECT_RELEASE_NOTES: JSON.stringify(process.env.OTA_NOTES?.trim() || ''),
  UPDATE_PUBLIC_KEY: JSON.stringify(process.env.UPDATE_PUBLIC_KEY?.trim() || '')
};
