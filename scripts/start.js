#!/usr/bin/env node
/*
 * Unified project starter
 * Usage:
 *   node scripts/start.js [web|desktop|android]
 *   pnpm start [web|desktop|android]
 */

const { execSync } = require('child_process');
const readline = require('readline');

const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m'
};

function log(msg, color = 'reset') {
  console.log(`${colors[color]}${msg}${colors.reset}`);
}

function run(cmd, env = {}) {
  log(`> ${cmd}`, 'cyan');
  execSync(cmd, { stdio: 'inherit', env: { ...process.env, ...env } });
}

function startWeb() {
  log('Starting Web (Vite) dev server on 0.0.0.0:3200 ...', 'green');
  run('pnpm dev');
}

function startDesktop() {
  log('Starting Tauri desktop dev ...', 'green');
  run('pnpm tauri dev');
}

function startAndroid() {
  log('Starting Android (Capacitor) dev ...', 'green');
  // Best-effort ADB reverse for device access to localhost:3200
  try {
    execSync('adb --version', { stdio: 'ignore' });
    const devices = execSync('adb devices', { encoding: 'utf8' });
    if (/\n\S+\t(device|offline)/.test(devices)) {
      log('ADB detected. Ensuring reverse tcp:3200 -> host 3200 ...', 'yellow');
      try {
        execSync('adb reverse tcp:3200 tcp:3200', { stdio: 'ignore' });
        log('ADB reverse set: device can access http://localhost:3200', 'green');
      } catch (e) {
        log('Failed to set adb reverse (non-fatal). You may need to run it manually.', 'red');
      }
    } else {
      log('No Android device/emulator found. Start one before running.', 'yellow');
    }
  } catch (_) {
    log('ADB not found in PATH. Skipping port reverse.', 'yellow');
  }

  // Start Vite dev server for Android env in background (HMR on :3200)
  log('Starting Vite dev server (android env) on 0.0.0.0:3200 ...', 'yellow');
  const { spawn } = require('child_process');
  const vite = spawn(/^win/.test(process.platform) ? 'pnpm.cmd' : 'pnpm', ['dev:android'], {
    stdio: 'inherit',
    env: { ...process.env, VITE_SERVICE_ENV: 'android' },
    detached: true
  });
  // 使变量被显式使用，并允许子进程在主进程退出后继续运行
  if (typeof vite.unref === 'function') vite.unref();

  // Give Vite a moment to boot, then launch Capacitor run with live reload against localhost
  const CAP_URL = 'http://localhost:3200';
  log(`Launching Capacitor app with server: ${CAP_URL}`, 'yellow');
  run('pnpm cap run android -l --external', { CAP_SERVER_URL: CAP_URL, VITE_SERVICE_ENV: 'android' });

  // keep vite running; do not kill child
}

async function main() {
  const choice = (process.argv[2] || '').toLowerCase();
  if (['web', 'desktop', 'android'].includes(choice)) {
    return { web: startWeb, desktop: startDesktop, android: startAndroid }[choice]();
  }

  log('Select a target to start:', 'yellow');
  log('  1) Web (Vite dev server)', 'reset');
  log('  2) Desktop (Tauri dev)', 'reset');
  log('  3) Android (Capacitor dev)', 'reset');

  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question('Enter choice [1-3]: ', answer => {
      rl.close();
      switch (String(answer).trim()) {
        case '1':
          startWeb();
          break;
        case '2':
          startDesktop();
          break;
        case '3':
          startAndroid();
          break;
        default:
          log('Invalid choice. Run with: pnpm start [web|desktop|android]', 'red');
          process.exit(1);
      }
      resolve();
    });
  });
}

if (require.main === module) {
  main().catch(err => {
    log(String(err?.stack || err), 'red');
    process.exit(1);
  });
}
