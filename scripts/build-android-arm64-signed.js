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
  const autoSign = args.includes('--sign');
  
  log('开始构建 Android ARM64 APK...', 'green');
  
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
  const unsignedApk = isDebug
    ? `${releaseDir}/app-universal-debug.apk`
    : `${releaseDir}/app-universal-release-unsigned.apk`;
  
  if (!fs.existsSync(unsignedApk)) {
    log(`APK 文件不存在: ${unsignedApk}`, 'red');
    process.exit(1);
  }
  
  log(`APK 构建成功: ${unsignedApk}`, 'green');
  
  // 步骤 4: 签名 APK
  if (autoSign) {
    log('步骤 4: 签名 APK...', 'yellow');

    const keystorePath = 'hv-cabinet-release.keystore';
    if (!fs.existsSync(keystorePath)) {
      log(`密钥库文件不存在: ${keystorePath}`, 'red');
      log('请确保密钥库文件在项目根目录下', 'yellow');
      log('或者使用单独的 sign-apk 命令进行签名', 'yellow');
      return;
    }

    const signedApk = isDebug
      ? `${releaseDir}/app-universal-debug-signed.apk`
      : `${releaseDir}/app-universal-release-signed.apk`;
    const signCommand = `D:\\Android\\sdk\\build-tools\\35.0.0\\apksigner.bat sign --ks ${keystorePath} --out ${signedApk} ${unsignedApk}`;

    log('注意: 签名过程需要输入密钥库密码', 'yellow');
    try {
      execCommand(signCommand);

      if (fs.existsSync(signedApk)) {
        log(`APK 签名成功: ${signedApk}`, 'green');
      } else {
        log('APK 签名失败', 'red');
      }
    } catch (error) {
      log('签名过程中出现错误，可能是密钥库密码不正确', 'red');
      log('请使用 npm run sign-apk 命令手动签名', 'yellow');
    }
  }
  
  log('构建完成!', 'green');
  
  if (isDebug) {
    log(`调试 APK 位置: ${unsignedApk}`, 'cyan');
  } else if (autoSign) {
    log(`已签名 APK 位置: ${releaseDir}/app-universal-release-signed.apk`, 'cyan');
  } else {
    log(`未签名 APK 位置: ${unsignedApk}`, 'cyan');
    log('使用 --sign 参数可自动签名 APK', 'yellow');
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };
