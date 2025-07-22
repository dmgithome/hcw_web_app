#!/usr/bin/env node

const { execSync } = require('child_process');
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

function main() {
  const localIP = getLocalIP();
  
  log('启动远程调试开发服务器...', 'green');
  log(`本机IP地址: ${localIP}`, 'cyan');
  log(`开发服务器将在以下地址启动:`, 'yellow');
  log(`  - 本地访问: http://localhost:3200`, 'cyan');
  log(`  - 远程访问: http://${localIP}:3200`, 'cyan');
  log('', 'reset');
  log('确保防火墙允许端口3200的入站连接！', 'yellow');
  log('', 'reset');
  
  // 启动开发服务器
  try {
    execSync('npm run dev', { 
      stdio: 'inherit',
      env: {
        ...process.env,
        VITE_HOST: '0.0.0.0' // 允许外部访问
      }
    });
  } catch (error) {
    log(`启动失败: ${error.message}`, 'red');
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main, getLocalIP };
