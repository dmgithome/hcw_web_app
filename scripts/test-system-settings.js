/**
 * 系统设置功能测试脚本
 * 用于验证homepageSimulateDoorButton字段的保存和加载是否正常
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 测试系统设置功能...\n');

// 检查类型定义文件
const apiTypesPath = path.join(__dirname, '../src/typings/api.d.ts');
const systemStorePath = path.join(__dirname, '../src/store/modules/system/index.ts');
const settingPagePath = path.join(__dirname, '../src/views/system/setting/index.vue');
const homePagePath = path.join(__dirname, '../src/views/home/index.vue');

// 检查文件是否存在
const files = [
  { path: apiTypesPath, name: 'API类型定义文件' },
  { path: systemStorePath, name: '系统Store文件' },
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

console.log('\n📋 检查类型定义和实现...\n');

// 读取文件内容
const apiTypesContent = fs.readFileSync(apiTypesPath, 'utf8');
const systemStoreContent = fs.readFileSync(systemStorePath, 'utf8');
const settingPageContent = fs.readFileSync(settingPagePath, 'utf8');
const homePageContent = fs.readFileSync(homePagePath, 'utf8');

// 检查项目
const checks = [
  {
    name: 'API类型定义包含homepageSimulateDoorButton',
    test: () => apiTypesContent.includes('homepageSimulateDoorButton: boolean'),
    file: 'api.d.ts'
  },
  {
    name: 'SystemStore类型定义包含homepageSimulateDoorButton',
    test: () => systemStoreContent.includes('homepageSimulateDoorButton: boolean'),
    file: 'system/index.ts'
  },
  {
    name: '设置页面表单数据包含homepageSimulateDoorButton',
    test: () =>
      settingPageContent.includes('homepageSimulateDoorButton:') && settingPageContent.includes('localStorage.getItem'),
    file: 'setting/index.vue'
  },
  {
    name: '设置页面UI包含模拟按钮控制项',
    test: () => settingPageContent.includes('首页开关门模拟按钮'),
    file: 'setting/index.vue'
  },
  {
    name: '设置页面数据加载处理homepageSimulateDoorButton',
    test: () => settingPageContent.includes('response.data!.homepageSimulateDoorButton'),
    file: 'setting/index.vue'
  },
  {
    name: '设置页面数据保存处理homepageSimulateDoorButton',
    test: () => settingPageContent.includes('formData.value.homepageSimulateDoorButton'),
    file: 'setting/index.vue'
  },
  {
    name: '首页使用localStorage控制模拟按钮显示',
    test: () =>
      homePageContent.includes('isSimulateDoorButtonVisible') && homePageContent.includes('localStorage.getItem'),
    file: 'home/index.vue'
  },
  {
    name: '首页模拟按钮条件渲染正确',
    test: () => {
      const pattern = /v-if="isCardVisible\(7\) && isSimulateDoorButtonVisible"/;
      return pattern.test(homePageContent);
    },
    file: 'home/index.vue'
  },
  {
    name: '首页使用localStorage读取显示状态',
    test: () => {
      const pattern = /isSimulateDoorButtonVisible.*localStorage\.getItem\('homepageSimulateDoorButton'\)/;
      return pattern.test(homePageContent);
    },
    file: 'home/index.vue'
  },
  {
    name: '设置页面使用localStorage保存',
    test: () => {
      const pattern = /localStorage\.setItem\('homepageSimulateDoorButton'/;
      return pattern.test(settingPageContent);
    },
    file: 'setting/index.vue'
  },
  {
    name: '设置页面初始化从localStorage读取',
    test: () => {
      const pattern = /homepageSimulateDoorButton.*localStorage\.getItem\('homepageSimulateDoorButton'\)/;
      return pattern.test(settingPageContent);
    },
    file: 'setting/index.vue'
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
  console.log('🎉 所有检查通过！系统设置功能应该正常工作。');
  console.log('\n📝 使用步骤:');
  console.log('1. 启动项目: npm run dev');
  console.log('2. 进入系统设置页面');
  console.log('3. 找到"首页开关门模拟按钮"选项');
  console.log('4. 选择"显示"');
  console.log('5. 点击"保存"按钮');
  console.log('6. 返回首页查看模拟按钮');

  console.log('\n🔧 如果仍然无法保存，可能的原因:');
  console.log('- 后端API不支持新字段');
  console.log('- 数据库表结构未更新');
  console.log('- 网络请求失败');
  console.log('- 浏览器缓存问题');
} else {
  console.log('⚠️  部分检查未通过，请检查代码实现。');
}

console.log('\n🚀 测试完成！');
