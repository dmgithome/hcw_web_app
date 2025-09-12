/**
 * 验证开关门模拟功能的脚本
 * 检查代码是否正确实现了所需功能
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 验证开关门模拟功能...\n');

// 检查首页文件是否存在
const homeFilePath = path.join(__dirname, '../src/views/home/index.vue');
if (!fs.existsSync(homeFilePath)) {
  console.error('❌ 首页文件不存在:', homeFilePath);
  process.exit(1);
}

// 检查系统设置文件是否存在
const settingFilePath = path.join(__dirname, '../src/views/system/setting/index.vue');
if (!fs.existsSync(settingFilePath)) {
  console.error('❌ 系统设置文件不存在:', settingFilePath);
  process.exit(1);
}

// 读取文件内容
const homeFileContent = fs.readFileSync(homeFilePath, 'utf8');
const settingFileContent = fs.readFileSync(settingFilePath, 'utf8');

// 检查关键功能是否已实现
const checks = [
  {
    name: '模拟按钮HTML结构',
    pattern: /handleSimulateDoorStatus.*class="simulate-door-small"/s,
    description: '检查是否添加了模拟开关门按钮'
  },
  {
    name: '模拟功能函数',
    pattern: /const handleSimulateDoorStatus = async \(\) => {/,
    description: '检查是否实现了handleSimulateDoorStatus函数'
  },
  {
    name: '登录状态检查',
    pattern: /if \(!headerRef\.value\?\.isLoggedIn\)/,
    description: '检查是否有登录状态验证'
  },
  {
    name: '设备在线检查',
    pattern: /onlineDevices\.length === 0/,
    description: '检查是否有设备在线状态验证'
  },
  {
    name: 'MQTT消息发送',
    pattern: /mqttStore\.client\?\.publish\(openTopic, openPayload\)/,
    description: '检查是否实现了MQTT消息发送'
  },
  {
    name: '开门消息payload',
    pattern: /Status: 'opened'/,
    description: '检查是否构造了开门消息payload'
  },
  {
    name: '关门消息payload',
    pattern: /Status: 'closed'/,
    description: '检查是否构造了关门消息payload'
  },
  {
    name: '延时发送关门消息',
    pattern: /setTimeout\(\(\) => {[\s\S]*?closePayload\.Timestamp[\s\S]*?}, 1000\)/,
    description: '检查是否实现了1秒延时发送关门消息'
  },
  {
    name: 'MQTT主题格式',
    pattern: /zk_cabinet\/door_status\/\$\{readerId\}/,
    description: '检查MQTT主题格式是否正确'
  },
  {
    name: '时间戳格式',
    pattern: /dayjs\(\)\.format\('YYYY-MM-DD HH:mm:ss'\)/,
    description: '检查时间戳格式是否正确'
  },
  {
    name: '模拟按钮样式',
    pattern: /\.simulate-door/,
    description: '检查是否添加了模拟按钮的CSS样式'
  },
  {
    name: '小尺寸模拟按钮样式',
    pattern: /\.simulate-door-small/,
    description: '检查是否添加了小尺寸模拟按钮的CSS样式'
  },
  {
    name: '系统设置控制显示',
    pattern: /systemStore\.systemSettings\?\.homepageSimulateDoorButton/,
    description: '检查是否通过系统设置控制模拟按钮显示'
  },
  {
    name: '按钮位置调整',
    pattern: /flex flex-col gap-2/,
    description: '检查是否调整了按钮容器的间距'
  }
];

// 系统设置页面检查项
const settingChecks = [
  {
    name: '系统设置表单项',
    pattern: /首页开关门模拟按钮/,
    description: '检查是否在系统设置中添加了控制开关'
  },
  {
    name: '表单数据字段',
    pattern: /homepageSimulateDoorButton/,
    description: '检查是否添加了对应的数据字段'
  },
  {
    name: '数据加载处理',
    pattern: /response\.data!\.homepageSimulateDoorButton/,
    description: '检查是否在数据加载时处理新字段'
  },
  {
    name: '数据保存处理',
    pattern: /formData\.value\.homepageSimulateDoorButton/,
    description: '检查是否在数据保存时处理新字段'
  }
];

let passedChecks = 0;
const totalChecks = checks.length + settingChecks.length;

console.log('📋 首页功能检查结果:\n');

checks.forEach((check, index) => {
  const passed = check.pattern.test(homeFileContent);
  const status = passed ? '✅' : '❌';
  const number = (index + 1).toString().padStart(2, '0');

  console.log(`${status} ${number}. ${check.name}`);
  console.log(`    ${check.description}`);

  if (passed) {
    passedChecks++;
  } else {
    console.log(`    ⚠️  未找到匹配的代码模式`);
  }
  console.log('');
});

console.log('📋 系统设置页面检查结果:\n');

settingChecks.forEach((check, index) => {
  const passed = check.pattern.test(settingFileContent);
  const status = passed ? '✅' : '❌';
  const number = (checks.length + index + 1).toString().padStart(2, '0');

  console.log(`${status} ${number}. ${check.name}`);
  console.log(`    ${check.description}`);

  if (passed) {
    passedChecks++;
  } else {
    console.log(`    ⚠️  未找到匹配的代码模式`);
  }
  console.log('');
});

// 输出总结
console.log('📊 检查总结:');
console.log(`✅ 通过: ${passedChecks}/${totalChecks}`);
console.log(`❌ 失败: ${totalChecks - passedChecks}/${totalChecks}`);
console.log(`📈 完成度: ${Math.round((passedChecks / totalChecks) * 100)}%\n`);

if (passedChecks === totalChecks) {
  console.log('🎉 所有功能检查通过！开关门模拟功能已正确实现。');
} else {
  console.log('⚠️  部分功能检查未通过，请检查代码实现。');
}

// 检查文档是否存在
const docFilePath = path.join(__dirname, '../docs/door-simulation-feature.md');
if (fs.existsSync(docFilePath)) {
  console.log('📚 功能文档已创建: docs/door-simulation-feature.md');
} else {
  console.log('📚 功能文档未找到');
}

// 检查测试文件是否存在
const testFilePath = path.join(__dirname, '../src/test/door-simulation.test.ts');
if (fs.existsSync(testFilePath)) {
  console.log('🧪 测试文件已创建: src/test/door-simulation.test.ts');
} else {
  console.log('🧪 测试文件未找到');
}

console.log('\n🚀 验证完成！');
