#!/usr/bin/env node

/**
 * Android APK 签名脚本
 * 用于对已构建的APK进行签名
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const readline = require('readline');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const KEYSTORE_PATH = path.join(PROJECT_ROOT, 'hv-cabinet-release.keystore');
const APK_OUTPUT_DIR = path.join(PROJECT_ROOT, 'src-tauri/gen/android/app/build/outputs/apk/universal/release');
const UNSIGNED_APK = path.join(APK_OUTPUT_DIR, 'app-universal-release-unsigned.apk');
const SIGNED_APK = path.join(APK_OUTPUT_DIR, 'app-universal-release-signed.apk');

// 解析命令行参数
const args = process.argv.slice(2);
const customApkPath = args.find(arg => arg.endsWith('.apk'));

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

    return keystorePassword;

  } catch (error) {
    console.error('❌ 密钥库创建失败:', error.message);
    console.log('💡 请确保已安装Java SDK并配置了环境变量');
    throw error;
  }
}

// 签名APK的主函数
async function signApk() {
  console.log('🔐 Android APK 签名工具\n');

  // 确定要签名的APK文件
  let apkPath = customApkPath || UNSIGNED_APK;
  
  if (!customApkPath) {
    if (!fs.existsSync(UNSIGNED_APK)) {
      console.error('❌ 错误: 未找到默认的未签名APK文件');
      console.error('APK路径: ' + UNSIGNED_APK);
      console.log('💡 请先构建APK或指定APK文件路径');
      return;
    }
  } else {
    if (!fs.existsSync(apkPath)) {
      console.error('❌ 错误: 指定的APK文件不存在');
      console.error('APK路径: ' + apkPath);
      return;
    }
  }

  console.log('📱 要签名的APK: ' + apkPath);

  // 检查密钥库文件是否存在
  let keystorePassword;
  if (!fs.existsSync(KEYSTORE_PATH)) {
    console.log('📋 未找到密钥库文件，开始创建新的密钥库...');
    keystorePassword = await createKeystore();
  } else {
    keystorePassword = await askQuestion('🔑 请输入密钥库密码: ');
  }

  try {
    const keyAlias = 'hvcabinet';
    const outputPath = customApkPath ? 
      apkPath.replace('.apk', '-signed.apk') : 
      SIGNED_APK;

    console.log('🔏 正在签名APK...');

    // 使用jarsigner签名APK
    const signCommand = `jarsigner -verbose -sigalg SHA256withRSA -digestalg SHA-256 -keystore "${KEYSTORE_PATH}" -storepass "${keystorePassword}" "${apkPath}" ${keyAlias}`;
    
    execSync(signCommand, { 
      stdio: 'pipe',
      cwd: PROJECT_ROOT 
    });

    // 使用zipalign优化APK
    console.log('🔧 正在优化APK...');
    const zipalignCommand = `zipalign -v 4 "${apkPath}" "${outputPath}"`;
    
    try {
      execSync(zipalignCommand, { 
        stdio: 'pipe',
        cwd: PROJECT_ROOT 
      });
      console.log('✅ APK签名和优化完成');
      console.log('📦 已签名的APK文件位置: ' + outputPath);
    } catch (zipalignError) {
      console.log('⚠️  zipalign优化失败，但签名成功');
      console.log('📦 已签名的APK文件位置: ' + apkPath);
    }

    // 验证签名
    console.log('🔍 验证APK签名...');
    const finalApk = fs.existsSync(outputPath) ? outputPath : apkPath;
    const verifyCommand = `jarsigner -verify -verbose -certs "${finalApk}"`;
    
    try {
      execSync(verifyCommand, { 
        stdio: 'pipe',
        cwd: PROJECT_ROOT 
      });
      console.log('✅ APK签名验证成功');
    } catch (verifyError) {
      console.log('⚠️  APK签名验证失败');
    }

    console.log('\n🎉 APK签名完成!');

  } catch (error) {
    console.error('❌ APK签名失败:', error.message);
    console.log('💡 请确保已安装Java SDK并配置了环境变量');
    console.log('💡 请检查密钥库密码是否正确');
  } finally {
    rl.close();
  }
}

// 显示帮助信息
function showHelp() {
  console.log(`
🔐 Android APK 签名工具

用法:
  node scripts/sign-apk.js [APK文件路径]

示例:
  node scripts/sign-apk.js                           # 签名默认APK
  node scripts/sign-apk.js my-app.apk               # 签名指定APK
  pnpm run sign-apk                                 # 使用npm脚本

功能:
  - 自动创建密钥库（如果不存在）
  - 使用jarsigner签名APK
  - 使用zipalign优化APK
  - 验证签名有效性

要求:
  - 已安装Java SDK
  - 配置了JAVA_HOME环境变量
  `);
}

// 主函数
async function main() {
  if (args.includes('--help') || args.includes('-h')) {
    showHelp();
    return;
  }

  await signApk();
}

main().catch(console.error);
