import fs from 'node:fs';
import path from 'node:path';
import dayjs from 'dayjs';

function resolveAppVersion(): string {
  const fromEnv = process.env.OTA_VERSION || process.env.VITE_APP_VERSION;
  if (fromEnv && fromEnv.trim()) {
    return fromEnv.trim();
  }
  try {
    const pkgPath = path.resolve(process.cwd(), 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')) as { version?: string };
    return pkg.version || '0.0.0';
  } catch {
    return '0.0.0';
  }
}

/** 项目构建时间 */
const PROJECT_BUILD_TIME = JSON.stringify(dayjs().format('YYYY-MM-DD HH:mm:ss'));

/** 项目应用版本号（优先读取构建期 OTA_VERSION，默认 package.json version） */
const PROJECT_APP_VERSION = JSON.stringify(resolveAppVersion());

export const viteDefine = {
  PROJECT_BUILD_TIME,
  PROJECT_APP_VERSION,
  UPDATE_PUBLIC_KEY: JSON.stringify(process.env.UPDATE_PUBLIC_KEY?.trim() || '')
};
