#!/usr/bin/env node

/**
 * Android ARM64 快速构建和签名脚本
 * 只编译 arm64-v8a 架构以提高构建速度，并支持自动签名
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const readline = require('readline');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const GRADLE_PROPERTIES_PATH = path.join(PROJECT_ROOT, 'src-tauri/gen/android/gradle.properties');
const KEYSTORE_PATH = path.join(PROJECT_ROOT, 'hv-cabinet-release.keystore');
const APK_OUTPUT_DIR = path.join(PROJECT_ROOT, 'src-tauri/gen/android/app/build/outputs/apk/universal/release');
const UNSIGNED_APK = path.join(APK_OUTPUT_DIR, 'app-universal-release-unsigned.apk');
const SIGNED_APK = path.join(APK_OUTPUT_DIR, 'app-universal-release-signed.apk');

// 解析命令行参数
const args = process.argv.slice(2);
const shouldSign = args.includes('--sign') || args.includes('-s');
const skipPrompt = args.includes('--yes') || args.includes('-y');

console.log('🚀 开始 Android ARM64 快速构建...\n');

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

// 检查 gradle.properties 文件是否存在
if (!fs.existsSync(GRADLE_PROPERTIES_PATH)) {
  console.error('❌ 错误: gradle.properties 文件不存在');
  console.error('请先运行 "npx tauri android init" 初始化 Android 项目');
  process.exit(1);
}

// 读取当前的 gradle.properties 内容
let gradleProperties = fs.readFileSync(GRADLE_PROPERTIES_PATH, 'utf8');

// 检查是否已经配置了 ARM64 专用设置
const hasArmConfig = gradleProperties.includes('abiList=arm64-v8a');

if (!hasArmConfig) {
  console.log('📝 配置 gradle.properties 为 ARM64 专用构建...');

  // 添加 ARM64 专用配置
  const armConfig = `
# ARM64 专用构建配置 (由 build-android-arm64.js 添加)
abiList=arm64-v8a
archList=arm64
targetList=aarch64
`;

  gradleProperties += armConfig;
  fs.writeFileSync(GRADLE_PROPERTIES_PATH, gradleProperties);
  console.log('✅ gradle.properties 配置完成\n');
} else {
  console.log('✅ gradle.properties 已配置为 ARM64 专用构建\n');
}

// 签名APK的函数
async function signApk() {
  console.log('\n🔐 开始APK签名流程...\n');

  // 检查密钥库文件是否存在
  if (!fs.existsSync(KEYSTORE_PATH)) {
    console.log('📋 未找到密钥库文件，开始创建新的密钥库...');
    await createKeystore();
  }

  // 检查未签名的APK是否存在
  if (!fs.existsSync(UNSIGNED_APK)) {
    console.error('❌ 错误: 未找到未签名的APK文件');
    console.error('APK路径: ' + UNSIGNED_APK);
    return;
  }

  try {
    // 获取密钥库密码
    const keystorePassword = await askQuestion('🔑 请输入密钥库密码: ');
    const keyAlias = 'hvcabinet';

    console.log('🔏 正在签名APK...');

    // 使用jarsigner签名APK
    const signCommand = `jarsigner -verbose -sigalg SHA256withRSA -digestalg SHA-256 -keystore "${KEYSTORE_PATH}" -storepass "${keystorePassword}" "${UNSIGNED_APK}" ${keyAlias}`;

    execSync(signCommand, {
      stdio: 'pipe',
      cwd: PROJECT_ROOT
    });

    // 使用zipalign优化APK
    console.log('🔧 正在优化APK...');
    const zipalignCommand = `zipalign -v 4 "${UNSIGNED_APK}" "${SIGNED_APK}"`;

    try {
      execSync(zipalignCommand, {
        stdio: 'pipe',
        cwd: PROJECT_ROOT
      });
      console.log('✅ APK签名和优化完成');
      console.log('📦 已签名的APK文件位置: ' + SIGNED_APK);
    } catch (zipalignError) {
      console.log('⚠️  zipalign优化失败，但签名成功');
      console.log('📦 已签名的APK文件位置: ' + UNSIGNED_APK);
    }

    // 验证签名
    console.log('🔍 验证APK签名...');
    const verifyCommand = `jarsigner -verify -verbose -certs "${fs.existsSync(SIGNED_APK) ? SIGNED_APK : UNSIGNED_APK}"`;

    try {
      execSync(verifyCommand, {
        stdio: 'pipe',
        cwd: PROJECT_ROOT
      });
      console.log('✅ APK签名验证成功');
    } catch (verifyError) {
      console.log('⚠️  APK签名验证失败');
    }

  } catch (error) {
    console.error('❌ APK签名失败:', error.message);
    console.log('💡 请确保已安装Java SDK并配置了环境变量');
    console.log('💡 请检查密钥库密码是否正确');
  }
}

// 创建新密钥库的函数
async function createKeystore() {
  console.log('🔐 创建新的发布密钥库...\n');
  console.log('⚠️  重要提示: 请妥善保管密钥库文件和密码，丢失后无法恢复！\n');

  try {
    const keystorePassword = await askQuestion('🔑 设置密钥库密码: ');
    const keyPassword = await askQuestion('🔑 设置密钥密码 (可与密钥库密码相同): ');
    const commonName = await askQuestion('📝 输入您的姓名: ');
    const organizationUnit = await askQuestion('📝 输入组织单位 (可选): ');
    const organization = await askQuestion('📝 输入组织名称 (可选): ');
    const city = await askQuestion('📝 输入城市 (可选): ');
    const state = await askQuestion('📝 输入省份 (可选): ');
    const country = await askQuestion('📝 输入国家代码 (如: CN): ');

    const dname = `CN=${commonName}${organizationUnit ? ', OU=' + organizationUnit : ''}${organization ? ', O=' + organization : ''}${city ? ', L=' + city : ''}${state ? ', ST=' + state : ''}${country ? ', C=' + country : ''}`;

    const keytoolCommand = `keytool -genkey -v -keystore "${KEYSTORE_PATH}" -alias hvcabinet -keyalg RSA -keysize 2048 -validity 10000 -storepass "${keystorePassword}" -keypass "${keyPassword}" -dname "${dname}"`;

    console.log('🔨 正在生成密钥库...');
    execSync(keytoolCommand, {
      stdio: 'pipe',
      cwd: PROJECT_ROOT
    });

    console.log('✅ 密钥库创建成功: ' + KEYSTORE_PATH);
    console.log('⚠️  请备份密钥库文件到安全位置！\n');

  } catch (error) {
    console.error('❌ 密钥库创建失败:', error.message);
    console.log('💡 请确保已安装Java SDK并配置了环境变量');
    throw error;
  }
}

async function main() {
  try {
    // 构建前端
    console.log('🔨 构建前端应用...');
    execSync('pnpm run build:android:arm64', {
      stdio: 'inherit',
      cwd: PROJECT_ROOT
    });
    console.log('✅ 前端构建完成\n');

    // 构建 Android APK (只针对 aarch64)
    console.log('📱 构建 Android APK (ARM64)...');
    execSync('npx tauri android build --target aarch64', {
      stdio: 'inherit',
      cwd: PROJECT_ROOT
    });
    console.log('✅ Android APK 构建完成\n');

    // 检查是否需要签名
    let needSign = shouldSign;
    if (!needSign && !skipPrompt) {
      const answer = await askQuestion('🔐 是否需要对APK进行签名? (y/N): ');
      needSign = answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes';
    }

    if (needSign) {
      await signApk();
    } else {
      console.log('📦 未签名的APK文件位置: ' + UNSIGNED_APK);
    }

    console.log('\n🎉 ARM64 快速构建成功完成!');

  } catch (error) {
    console.error('❌ 构建失败:', error.message);
    process.exit(1);
  } finally {
    rl.close();
  }
}

// 启动主函数
main();
