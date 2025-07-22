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

function checkFileExists(filePath) {
  return fs.existsSync(filePath);
}

function getFileSize(filePath) {
  if (!fs.existsSync(filePath)) return 0;
  return fs.statSync(filePath).size;
}

function listDirectory(dirPath, maxDepth = 2, currentDepth = 0) {
  if (!fs.existsSync(dirPath) || currentDepth >= maxDepth) return [];
  
  const items = [];
  try {
    const entries = fs.readdirSync(dirPath);
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        items.push(`${'  '.repeat(currentDepth)}📁 ${entry}/`);
        items.push(...listDirectory(fullPath, maxDepth, currentDepth + 1));
      } else {
        const size = (stat.size / 1024).toFixed(1);
        items.push(`${'  '.repeat(currentDepth)}📄 ${entry} (${size}KB)`);
      }
    }
  } catch (error) {
    items.push(`${'  '.repeat(currentDepth)}❌ Error reading directory: ${error.message}`);
  }
  return items;
}

function main() {
  log('🔍 Tauri Localhost Plugin 诊断工具', 'cyan');
  log('=' * 50, 'cyan');
  
  // 1. 检查基本文件结构
  log('\n📋 1. 检查项目结构...', 'yellow');
  
  const criticalFiles = [
    'src-tauri/src/lib.rs',
    'src-tauri/Cargo.toml',
    'src-tauri/tauri.conf.json',
    'dist/index.html',
    'package.json'
  ];
  
  for (const file of criticalFiles) {
    const exists = checkFileExists(file);
    const size = exists ? getFileSize(file) : 0;
    log(`  ${exists ? '✅' : '❌'} ${file} ${exists ? `(${(size/1024).toFixed(1)}KB)` : '(不存在)'}`, exists ? 'green' : 'red');
  }
  
  // 2. 检查dist目录内容
  log('\n📁 2. 检查dist目录内容...', 'yellow');
  if (checkFileExists('dist')) {
    const distItems = listDirectory('dist', 2);
    if (distItems.length > 0) {
      log('  dist目录内容:', 'green');
      distItems.slice(0, 20).forEach(item => log(`    ${item}`));
      if (distItems.length > 20) {
        log(`    ... 还有 ${distItems.length - 20} 个项目`, 'cyan');
      }
    } else {
      log('  ❌ dist目录为空', 'red');
    }
  } else {
    log('  ❌ dist目录不存在', 'red');
  }
  
  // 3. 检查Cargo.toml中的依赖
  log('\n📦 3. 检查Rust依赖...', 'yellow');
  if (checkFileExists('src-tauri/Cargo.toml')) {
    try {
      const cargoContent = fs.readFileSync('src-tauri/Cargo.toml', 'utf8');
      const hasLocalhost = cargoContent.includes('tauri-plugin-localhost');
      const hasLog = cargoContent.includes('tauri-plugin-log');
      
      log(`  ${hasLocalhost ? '✅' : '❌'} tauri-plugin-localhost`, hasLocalhost ? 'green' : 'red');
      log(`  ${hasLog ? '✅' : '❌'} tauri-plugin-log`, hasLog ? 'green' : 'red');
      
      // 提取版本信息
      const localhostMatch = cargoContent.match(/tauri-plugin-localhost\s*=\s*{[^}]*}/);
      if (localhostMatch) {
        log(`    配置: ${localhostMatch[0]}`, 'cyan');
      }
    } catch (error) {
      log(`  ❌ 读取Cargo.toml失败: ${error.message}`, 'red');
    }
  }
  
  // 4. 检查lib.rs配置
  log('\n🦀 4. 检查Rust代码配置...', 'yellow');
  if (checkFileExists('src-tauri/src/lib.rs')) {
    try {
      const libContent = fs.readFileSync('src-tauri/src/lib.rs', 'utf8');
      const hasPlugin = libContent.includes('tauri_plugin_localhost');
      const hasPort = libContent.includes('3200');
      const hasBuilder = libContent.includes('.plugin(tauri_plugin_localhost::Builder::new');
      
      log(`  ${hasPlugin ? '✅' : '❌'} 导入localhost插件`, hasPlugin ? 'green' : 'red');
      log(`  ${hasPort ? '✅' : '❌'} 配置端口3200`, hasPort ? 'green' : 'red');
      log(`  ${hasBuilder ? '✅' : '❌'} 正确初始化插件`, hasBuilder ? 'green' : 'red');
      
      // 检查URL配置
      const urlMatch = libContent.match(/let url = format!\("([^"]+)"/);
      if (urlMatch) {
        log(`    URL模板: ${urlMatch[1]}`, 'cyan');
      }
    } catch (error) {
      log(`  ❌ 读取lib.rs失败: ${error.message}`, 'red');
    }
  }
  
  // 5. 检查tauri.conf.json配置
  log('\n⚙️  5. 检查Tauri配置...', 'yellow');
  if (checkFileExists('src-tauri/tauri.conf.json')) {
    try {
      const configContent = fs.readFileSync('src-tauri/tauri.conf.json', 'utf8');
      const config = JSON.parse(configContent);
      
      log(`  ✅ frontendDist: ${config.build?.frontendDist || '未设置'}`, 'green');
      log(`  ✅ devUrl: ${config.build?.devUrl || '未设置'}`, 'green');
      log(`  ✅ beforeBuildCommand: ${config.build?.beforeBuildCommand || '未设置'}`, 'green');
      
      // 检查安全配置
      if (config.app?.security?.csp === null) {
        log(`  ✅ CSP已禁用 (适合localhost插件)`, 'green');
      } else {
        log(`  ⚠️  CSP配置: ${config.app?.security?.csp}`, 'yellow');
      }
    } catch (error) {
      log(`  ❌ 解析tauri.conf.json失败: ${error.message}`, 'red');
    }
  }
  
  // 6. 检查最近的APK
  log('\n📱 6. 检查最近构建的APK...', 'yellow');
  const apkPaths = [
    'src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk',
    'src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release-unsigned.apk'
  ];
  
  for (const apkPath of apkPaths) {
    if (checkFileExists(apkPath)) {
      const size = getFileSize(apkPath);
      const stat = fs.statSync(apkPath);
      log(`  ✅ ${path.basename(apkPath)} (${(size/1024/1024).toFixed(1)}MB, ${stat.mtime.toLocaleString()})`, 'green');
    } else {
      log(`  ❌ ${path.basename(apkPath)} (不存在)`, 'red');
    }
  }
  
  // 7. 建议和解决方案
  log('\n💡 7. 建议和解决方案...', 'yellow');
  
  if (!checkFileExists('dist/index.html')) {
    log('  🔧 运行前端构建: npm run build:android', 'cyan');
  }
  
  log('  🔧 尝试以下解决方案:', 'cyan');
  log('    1. 清理并重新构建: npm run build:android:arm64:debug', 'cyan');
  log('    2. 检查插件版本兼容性', 'cyan');
  log('    3. 查看APK日志: adb logcat | grep -i "localhost\\|tauri\\|webview"', 'cyan');
  log('    4. 测试简单HTML页面', 'cyan');
  
  log('\n✨ 诊断完成!', 'green');
}

if (require.main === module) {
  main();
}

module.exports = { main };
