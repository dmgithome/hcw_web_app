#!/usr/bin/env node

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function main() {
  log('', 'reset');
  log('🚀 Android 构建命令', 'bold');
  log('='.repeat(50), 'cyan');
  log('', 'reset');
  
  log('📱 快速构建 (推荐)', 'green');
  log('  npm run build:android:arm64:quick', 'cyan');
  log('  npm run build:android:arm64:quick:debug', 'cyan');
  log('', 'reset');
  
  log('🔧 完整构建流程', 'yellow');
  log('  npm run build:android:arm64:full', 'cyan');
  log('  npm run build:android:arm64:signed', 'cyan');
  log('  npm run build:android:arm64:debug:full', 'cyan');
  log('  npm run build:android:arm64:debug:signed', 'cyan');
  log('', 'reset');

  log('🔐 签名相关', 'magenta');
  log('  npm run sign-apk', 'cyan');
  log('  npm run sign-apk:debug', 'cyan');
  log('', 'reset');
  
  log('⚡ 直接 Tauri 命令', 'blue');
  log('  npm run build:android:arm64', 'cyan');
  log('  npm run build:android:arm64:debug', 'cyan');
  log('', 'reset');
  
  log('📍 APK 输出位置:', 'yellow');
  log('  Release: src-tauri/gen/android/app/build/outputs/apk/universal/release/', 'cyan');
  log('  Debug:   src-tauri/gen/android/app/build/outputs/apk/universal/debug/', 'cyan');
  log('', 'reset');
  
  log('💡 使用建议:', 'green');
  log('  1. 开发测试: npm run build:android:arm64:quick', 'reset');
  log('  2. 调试签名: npm run build:android:arm64:debug:signed', 'reset');
  log('  3. 发布签名: npm run build:android:arm64:signed', 'reset');
  log('  4. 手动签名: npm run sign-apk 或 npm run sign-apk:debug', 'reset');
  log('', 'reset');
}

if (require.main === module) {
  main();
}

module.exports = { main };
