#!/usr/bin/env node

/**
 * 条件类型检查脚本
 * 根据环境变量决定是否执行类型检查
 */

const { execSync } = require('child_process');

// 检查环境变量
const skipTypecheck = process.env.SKIP_TYPECHECK === 'true' || process.env.SKIP_TYPECHECK === '1';

if (skipTypecheck) {
  console.log('⚠️  跳过类型检查 (SKIP_TYPECHECK=true)');
  process.exit(0);
} else {
  console.log('🔍 执行类型检查...');
  try {
    execSync('vue-tsc --noEmit --skipLibCheck', { stdio: 'inherit' });
    console.log('✅ 类型检查通过');
  } catch (error) {
    console.error('❌ 类型检查失败');
    process.exit(1);
  }
}
