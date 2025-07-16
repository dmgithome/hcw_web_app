#!/usr/bin/env node

/**
 * 快速提交脚本 - 跳过类型检查
 * 用于快速提交代码而不进行耗时的类型检查
 */

const { execSync } = require('child_process');
const readline = require('readline');

// 创建 readline 接口用于用户输入
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// 提示用户输入的函数
function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
}

// 显示帮助信息
function showHelp() {
  console.log(`
🚀 快速提交工具

用法:
  node scripts/quick-commit.js [提交信息]
  pnpm run commit:fast [提交信息]

示例:
  node scripts/quick-commit.js "修复Android构建问题"
  pnpm run commit:fast "添加新功能"
  pnpm run commit:fast                    # 交互式输入提交信息

功能:
  - 跳过类型检查 (typecheck)
  - 跳过所有git hooks
  - 快速提交代码
  - 支持交互式输入提交信息

注意:
  - 此工具跳过了代码质量检查
  - 建议在正式提交前运行完整的检查
  - 使用 'pnpm run commit' 进行完整的提交流程
  `);
}

async function main() {
  const args = process.argv.slice(2);
  
  // 检查是否需要显示帮助
  if (args.includes('--help') || args.includes('-h')) {
    showHelp();
    rl.close();
    return;
  }

  try {
    let commitMessage = args.join(' ');

    // 如果没有提供提交信息，则交互式输入
    if (!commitMessage) {
      commitMessage = await askQuestion('📝 请输入提交信息: ');
      
      if (!commitMessage.trim()) {
        console.log('❌ 提交信息不能为空');
        rl.close();
        return;
      }
    }

    console.log('🚀 开始快速提交...');
    console.log('📝 提交信息:', commitMessage);
    console.log('⚠️  跳过类型检查和git hooks\n');

    // 添加所有更改
    console.log('📦 添加文件更改...');
    execSync('git add .', { stdio: 'inherit' });

    // 使用 --no-verify 跳过所有git hooks
    console.log('💾 提交更改...');
    const commitCommand = `git commit --no-verify -m "${commitMessage}"`;
    execSync(commitCommand, { stdio: 'inherit' });

    console.log('\n✅ 快速提交完成!');
    console.log('💡 提示: 建议在推送前运行 "pnpm typecheck" 检查类型');

  } catch (error) {
    console.error('❌ 提交失败:', error.message);
    process.exit(1);
  } finally {
    rl.close();
  }
}

main().catch(console.error);
