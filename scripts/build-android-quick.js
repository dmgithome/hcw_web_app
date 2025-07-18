#!/usr/bin/env node

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function execCommand(command, options = {}) {
  log(`执行命令: ${command}`, 'cyan');
  try {
    const result = execSync(command, { 
      stdio: 'inherit', 
      encoding: 'utf8',
      ...options 
    });
    return result;
  } catch (error) {
    log(`命令执行失败: ${error.message}`, 'red');
    process.exit(1);
  }
}

function main() {
  const args = process.argv.slice(2);
  const isDebug = args.includes('--debug');
  
  log('开始快速构建 Android ARM64 APK...', 'green');
  
  // 步骤 1: 构建前端资源
  log('步骤 1: 构建前端资源...', 'yellow');
  execCommand('npm run build:android');
  
  // 步骤 2: 构建 Android APK
  log('步骤 2: 构建 Android APK...', 'yellow');
  const buildCommand = isDebug 
    ? 'npx tauri android build --target aarch64 --debug'
    : 'npx tauri android build --target aarch64';
  
  execCommand(buildCommand);
  
  // 步骤 3: 检查 APK 文件是否存在
  const apkDir = 'src-tauri/gen/android/app/build/outputs/apk';
  const releaseDir = isDebug ? `${apkDir}/universal/debug` : `${apkDir}/universal/release`;
  const apkFile = isDebug
    ? `${releaseDir}/app-universal-debug.apk`
    : `${releaseDir}/app-universal-release-unsigned.apk`;
  
  if (!fs.existsSync(apkFile)) {
    log(`APK 文件不存在: ${apkFile}`, 'red');
    process.exit(1);
  }
  
  log('构建完成!', 'green');
  log(`APK 位置: ${apkFile}`, 'cyan');
  
  log('', 'reset');
  log('要签名 APK，请运行:', 'yellow');
  if (isDebug) {
    log('npm run sign-apk:debug', 'cyan');
  } else {
    log('npm run sign-apk', 'cyan');
  }
  log('', 'reset');
  log('或者使用自动签名构建:', 'yellow');
  if (isDebug) {
    log('npm run build:android:arm64:debug:full --sign', 'cyan');
  } else {
    log('npm run build:android:arm64:signed', 'cyan');
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };
