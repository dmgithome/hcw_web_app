#!/usr/bin/env node
/**
 * 在 `cap sync android` 后自动修补 Capacitor 生成的 Gradle 文件：
 * 1. 将 pnpm 内部带版本号的路径 (.pnpm/<pkg>@x.y.z/node_modules/...) 归一化为便携的 ../node_modules/...
 * 2. 注释不存在的 cordova.variables.gradle 引用，并将 Java 版本统一为 VERSION_17
 */
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const settingsGradlePath = path.join(rootDir, 'android', 'capacitor.settings.gradle');
const capBuildGradlePath = path.join(rootDir, 'android', 'app', 'capacitor.build.gradle');

function normalizePnpmPaths(content) {
  return content.replace(
    /\.\.\/node_modules\/\.pnpm\/[^/'"\\]+\/node_modules\//g,
    '../node_modules/'
  );
}

if (fs.existsSync(settingsGradlePath)) {
  const original = fs.readFileSync(settingsGradlePath, 'utf8');
  const updated = normalizePnpmPaths(original);
  if (updated !== original) {
    fs.writeFileSync(settingsGradlePath, updated, 'utf8');
    console.log('[patch-capacitor-android] Normalized pnpm paths in android/capacitor.settings.gradle');
  }
}

if (fs.existsSync(capBuildGradlePath)) {
  let content = fs.readFileSync(capBuildGradlePath, 'utf8');
  const before = content;

  content = content.replace(/JavaVersion\.VERSION_21/g, 'JavaVersion.VERSION_17');

  content = content.replace(
    /^(\s*)apply from:\s*["']\.\.\/capacitor-cordova-android-plugins\/cordova\.variables\.gradle["']\s*$/gm,
    '$1if (file("../capacitor-cordova-android-plugins/cordova.variables.gradle").exists()) {\n$1  apply from: "../capacitor-cordova-android-plugins/cordova.variables.gradle"\n$1}'
  );

  if (content !== before) {
    fs.writeFileSync(capBuildGradlePath, content, 'utf8');
    console.log('[patch-capacitor-android] Patched android/app/capacitor.build.gradle for Java 17 / no-cordova');
  }
}
