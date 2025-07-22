#!/usr/bin/env node

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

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

// 获取本机IP地址
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      // 跳过内部地址和IPv6地址
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '192.168.1.100'; // 默认IP
}

// 安装APK到远程设备
function installToRemoteDevice(apkPath, deviceAddress) {
  log(`正在安装APK到远程设备 ${deviceAddress}...`, 'yellow');
  
  try {
    // 连接到远程设备
    execCommand(`adb connect ${deviceAddress}`);
    
    // 安装APK
    execCommand(`adb -s ${deviceAddress} install -r "${apkPath}"`);
    
    log('APK安装成功！', 'green');
    
    // 启动应用
    log('正在启动应用...', 'yellow');
    execCommand(`adb -s ${deviceAddress} shell am start -n com.hyky.hvcabinet/com.hyky.hvcabinet.MainActivity`);
    
  } catch (error) {
    log(`安装失败: ${error.message}`, 'red');
    log('请检查设备连接和ADB配置', 'yellow');
  }
}

function main() {
  const args = process.argv.slice(2);
  const isDebug = args.includes('--debug');
  const deviceAddress = args.find(arg => arg.startsWith('--device='))?.split('=')[1] || 'localhost:6010';
  const devHost = args.find(arg => arg.startsWith('--host='))?.split('=')[1] || getLocalIP();
  
  log('开始构建远程调试版本的Android APK...', 'green');
  log(`设备地址: ${deviceAddress}`, 'cyan');
  log(`开发机器IP: ${devHost}`, 'cyan');
  
  // 设置环境变量
  process.env.TAURI_REMOTE_DEBUG = '1';
  process.env.TAURI_DEV_HOST = devHost;
  
  // 步骤 1: 构建前端资源
  log('步骤 1: 构建前端资源...', 'yellow');
  execCommand('npm run build:android');
  
  // 步骤 2: 构建 Android APK
  log('步骤 2: 构建 Android APK...', 'yellow');
  const buildCommand = isDebug 
    ? 'npx tauri android build --target aarch64 --debug'
    : 'npx tauri android build --target aarch64';
  
  execCommand(buildCommand, {
    env: {
      ...process.env,
      TAURI_REMOTE_DEBUG: '1',
      TAURI_DEV_HOST: devHost
    }
  });
  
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
  
  // 步骤 4: 自动安装到远程设备
  if (args.includes('--install')) {
    installToRemoteDevice(apkFile, deviceAddress);
  } else {
    log('', 'reset');
    log('要安装到远程设备，请运行:', 'yellow');
    log(`node scripts/build-android-remote-debug.js --install --device=${deviceAddress} --host=${devHost}`, 'cyan');
    log('', 'reset');
    log('或者手动安装:', 'yellow');
    log(`adb connect ${deviceAddress}`, 'cyan');
    log(`adb -s ${deviceAddress} install -r "${apkFile}"`, 'cyan');
  }
  
  log('', 'reset');
  log('重要提示:', 'yellow');
  log(`1. 确保开发机器的端口3200可以被远程设备访问`, 'cyan');
  log(`2. 在开发机器上运行: npm run dev`, 'cyan');
  log(`3. 应用将连接到: http://${devHost}:3200`, 'cyan');
}

if (require.main === module) {
  main();
}

module.exports = { main, getLocalIP, installToRemoteDevice };
