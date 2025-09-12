/**
 * localStorage版本开关门模拟按钮功能测试脚本
 * 验证localStorage的读取、保存和同步功能
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 测试localStorage版本开关门模拟按钮功能...\n');

// 检查文件路径
const settingPagePath = path.join(__dirname, '../src/views/system/setting/index.vue');
const homePagePath = path.join(__dirname, '../src/views/home/index.vue');

// 检查文件是否存在
const files = [
  { path: settingPagePath, name: '系统设置页面' },
  { path: homePagePath, name: '首页文件' }
];

let allFilesExist = true;
files.forEach(file => {
  if (!fs.existsSync(file.path)) {
    console.error(`❌ ${file.name}不存在: ${file.path}`);
    allFilesExist = false;
  } else {
    console.log(`✅ ${file.name}存在`);
  }
});

if (!allFilesExist) {
  console.error('\n❌ 部分文件不存在，无法继续测试');
  process.exit(1);
}

console.log('\n📋 检查localStorage实现...\n');

// 读取文件内容
const settingPageContent = fs.readFileSync(settingPagePath, 'utf8');
const homePageContent = fs.readFileSync(homePagePath, 'utf8');

// 检查项目
const checks = [
  {
    name: '设置页面表单初始化使用localStorage',
    test: () => {
      const pattern = /homepageSimulateDoorButton.*JSON\.parse\(localStorage\.getItem\('homepageSimulateDoorButton'\)/;
      return pattern.test(settingPageContent);
    },
    file: 'setting/index.vue',
    description: '检查表单数据初始化是否从localStorage读取'
  },
  {
    name: '设置页面数据加载使用localStorage',
    test: () => {
      const pattern = /homepageSimulateDoorButton.*JSON\.parse\(localStorage\.getItem\('homepageSimulateDoorButton'\)/g;
      const matches = settingPageContent.match(pattern);
      return matches && matches.length >= 2;
    },
    file: 'setting/index.vue',
    description: '检查数据加载时是否从localStorage读取'
  },
  {
    name: '设置页面保存到localStorage',
    test: () => {
      const pattern =
        /localStorage\.setItem\('homepageSimulateDoorButton'.*formData\.value\.homepageSimulateDoorButton/;
      return pattern.test(settingPageContent);
    },
    file: 'setting/index.vue',
    description: '检查是否将设置保存到localStorage'
  },
  {
    name: '设置页面从请求中移除字段',
    test: () => {
      const pattern = /const \{ homepageSimulateDoorButton.*\} = requestData/;
      return pattern.test(settingPageContent);
    },
    file: 'setting/index.vue',
    description: '检查是否从后端请求中移除localStorage字段'
  },
  {
    name: '首页使用localStorage状态',
    test: () => {
      const pattern = /isSimulateDoorButtonVisible.*JSON\.parse\(localStorage\.getItem\('homepageSimulateDoorButton'\)/;
      return pattern.test(homePageContent);
    },
    file: 'home/index.vue',
    description: '检查首页是否从localStorage读取显示状态'
  },
  {
    name: '首页监听localStorage变化',
    test: () => {
      const pattern = /handleStorageChange[\s\S]*homepageSimulateDoorButton/;
      return pattern.test(homePageContent);
    },
    file: 'home/index.vue',
    description: '检查是否监听localStorage变化事件'
  },
  {
    name: '首页条件渲染使用localStorage状态',
    test: () => {
      const pattern = /v-if=".*isSimulateDoorButtonVisible"/;
      return pattern.test(homePageContent);
    },
    file: 'home/index.vue',
    description: '检查模拟按钮是否使用localStorage状态进行条件渲染'
  },
  {
    name: '首页添加storage事件监听器',
    test: () => {
      const pattern = /addEventListener\('storage'.*handleStorageChange/;
      return pattern.test(homePageContent);
    },
    file: 'home/index.vue',
    description: '检查是否在onMounted中添加storage事件监听器'
  },
  {
    name: '首页移除storage事件监听器',
    test: () => {
      const pattern = /removeEventListener\('storage'.*handleStorageChange/;
      return pattern.test(homePageContent);
    },
    file: 'home/index.vue',
    description: '检查是否在onBeforeUnmount中移除storage事件监听器'
  },
  {
    name: '设置页面包含调试日志',
    test: () => {
      const pattern = /localStorage保存/;
      return pattern.test(settingPageContent);
    },
    file: 'setting/index.vue',
    description: '检查是否包含localStorage保存的调试日志'
  }
];

let passedChecks = 0;
const totalChecks = checks.length;

checks.forEach((check, index) => {
  const passed = check.test();
  const status = passed ? '✅' : '❌';
  const number = (index + 1).toString().padStart(2, '0');

  console.log(`${status} ${number}. ${check.name}`);
  console.log(`    文件: ${check.file}`);
  console.log(`    说明: ${check.description}`);

  if (passed) {
    passedChecks++;
  } else {
    console.log(`    ⚠️  检查失败`);
  }
  console.log('');
});

console.log('📊 检查总结:');
console.log(`✅ 通过: ${passedChecks}/${totalChecks}`);
console.log(`❌ 失败: ${totalChecks - passedChecks}/${totalChecks}`);
console.log(`📈 完成度: ${Math.round((passedChecks / totalChecks) * 100)}%\n`);

if (passedChecks === totalChecks) {
  console.log('🎉 所有检查通过！localStorage版本功能已正确实现。');
  console.log('\n📝 使用步骤:');
  console.log('1. 启动项目: npm run dev');
  console.log('2. 进入系统设置页面');
  console.log('3. 找到"首页开关门模拟按钮"选项');
  console.log('4. 选择"显示"');
  console.log('5. 点击"保存"按钮（设置立即保存到localStorage）');
  console.log('6. 返回首页查看模拟按钮（无需刷新）');

  console.log('\n🔧 localStorage调试命令:');
  console.log('// 在浏览器控制台执行');
  console.log('// 显示模拟按钮');
  console.log('localStorage.setItem("homepageSimulateDoorButton", "true")');
  console.log('');
  console.log('// 隐藏模拟按钮');
  console.log('localStorage.setItem("homepageSimulateDoorButton", "false")');
  console.log('');
  console.log('// 查看当前设置');
  console.log('console.log(localStorage.getItem("homepageSimulateDoorButton"))');

  console.log('\n✨ 主要优势:');
  console.log('- ⚡ 设置立即生效，无网络延迟');
  console.log('- 🔄 多标签页自动同步');
  console.log('- 💾 浏览器关闭后设置保持');
  console.log('- 🚫 无需后端API支持');
  console.log('- 📱 离线状态下正常工作');
} else {
  console.log('⚠️  部分检查未通过，请检查代码实现。');

  console.log('\n🔍 可能的问题:');
  console.log('- localStorage读取/保存逻辑不正确');
  console.log('- 事件监听器设置有误');
  console.log('- 条件渲染逻辑错误');
  console.log('- 调试日志缺失');
}

console.log('\n🚀 测试完成！');
