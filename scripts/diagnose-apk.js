#!/usr/bin/env node

/**
 * APK诊断脚本
 * 用于诊断APK安装问题
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const APK_OUTPUT_DIR = path.join(PROJECT_ROOT, 'src-tauri/gen/android/app/build/outputs/apk/universal/release');
const SIGNED_APK = path.join(APK_OUTPUT_DIR, 'app-universal-release-signed.apk');
const UNSIGNED_APK = path.join(APK_OUTPUT_DIR, 'app-universal-release-unsigned.apk');

// 查找Android SDK路径
function findAndroidSdkPath() {
  const possiblePaths = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk'),
    path.join(process.env.USERPROFILE || '', 'AppData', 'Local', 'Android', 'Sdk'),
    'C:\\Android\\Sdk',
    'C:\\Users\\' + (process.env.USERNAME || '') + '\\AppData\\Local\\Android\\Sdk'
  ].filter(Boolean);

  for (const sdkPath of possiblePaths) {
    if (fs.existsSync(sdkPath)) {
      const zipalignPath = path.join(sdkPath, 'build-tools');
      if (fs.existsSync(zipalignPath)) {
        const buildToolsVersions = fs.readdirSync(zipalignPath)
          .filter(dir => fs.statSync(path.join(zipalignPath, dir)).isDirectory())
          .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
        
        if (buildToolsVersions.length > 0) {
          const latestVersion = buildToolsVersions[0];
          const versionPath = path.join(zipalignPath, latestVersion);
          const zipalignExe = path.join(versionPath, 'zipalign.exe');
          const aaptExe = path.join(versionPath, 'aapt.exe');
          const apksignerBat = path.join(versionPath, 'apksigner.bat');
          if (fs.existsSync(zipalignExe)) {
            return {
              sdkPath,
              zipalignPath: zipalignExe,
              aaptPath: aaptExe,
              apksignerPath: apksignerBat,
              buildToolsVersion: latestVersion
            };
          }
        }
      }
    }
  }
  return null;
}

function checkApkFile(apkPath, name) {
  console.log(`\n📱 检查${name}APK: ${path.basename(apkPath)}`);
  
  if (!fs.existsSync(apkPath)) {
    console.log('❌ APK文件不存在');
    return false;
  }

  const stats = fs.statSync(apkPath);
  console.log(`📏 文件大小: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
  console.log(`📅 修改时间: ${stats.mtime.toLocaleString()}`);

  return true;
}

function diagnoseApk() {
  console.log('🔍 开始APK诊断...\n');

  // 检查Android SDK
  const androidSdk = findAndroidSdkPath();
  if (!androidSdk) {
    console.log('❌ 未找到Android SDK');
    console.log('💡 请安装Android SDK并设置ANDROID_HOME环境变量');
  } else {
    console.log('✅ Android SDK路径:', androidSdk.sdkPath);
    console.log('✅ Build Tools版本:', androidSdk.buildToolsVersion);
    console.log('✅ zipalign工具:', fs.existsSync(androidSdk.zipalignPath) ? '存在' : '不存在');
    console.log('✅ aapt工具:', fs.existsSync(androidSdk.aaptPath) ? '存在' : '不存在');
    console.log('✅ apksigner工具:', fs.existsSync(androidSdk.apksignerPath) ? '存在' : '不存在');
  }

  // 检查APK文件
  const hasUnsigned = checkApkFile(UNSIGNED_APK, '未签名');
  const hasSigned = checkApkFile(SIGNED_APK, '已签名');

  if (!hasUnsigned && !hasSigned) {
    console.log('\n❌ 没有找到任何APK文件');
    console.log('💡 请先运行构建命令生成APK');
    return;
  }

  // 选择要诊断的APK
  const targetApk = hasSigned ? SIGNED_APK : UNSIGNED_APK;
  const apkType = hasSigned ? '已签名' : '未签名';

  console.log(`\n🔍 诊断${apkType}APK: ${path.basename(targetApk)}`);

  // 验证签名
  if (hasSigned) {
    console.log('\n🔐 验证APK签名...');
    try {
      execSync(`jarsigner -verify -verbose "${targetApk}"`, {
        stdio: 'pipe',
        cwd: PROJECT_ROOT
      });
      console.log('✅ APK签名有效');
    } catch (error) {
      console.log('❌ APK签名验证失败');
      console.log('错误:', error.message);
    }
  }

  // 检查APK对齐
  if (androidSdk && fs.existsSync(androidSdk.zipalignPath)) {
    console.log('\n🔧 检查APK对齐...');
    try {
      execSync(`"${androidSdk.zipalignPath}" -c -v 4 "${targetApk}"`, {
        stdio: 'pipe',
        cwd: PROJECT_ROOT
      });
      console.log('✅ APK对齐正确');
    } catch (error) {
      console.log('❌ APK对齐不正确');
      console.log('💡 这可能导致安装失败');
    }
  }

  // 获取APK信息
  if (androidSdk && fs.existsSync(androidSdk.aaptPath)) {
    console.log('\n📋 APK基本信息...');
    try {
      const apkInfo = execSync(`"${androidSdk.aaptPath}" dump badging "${targetApk}"`, {
        encoding: 'utf8',
        cwd: PROJECT_ROOT
      });
      
      const packageMatch = apkInfo.match(/package: name='([^']+)'/);
      const versionCodeMatch = apkInfo.match(/versionCode='([^']+)'/);
      const versionNameMatch = apkInfo.match(/versionName='([^']+)'/);
      const minSdkMatch = apkInfo.match(/sdkVersion:'([^']+)'/);
      const targetSdkMatch = apkInfo.match(/targetSdkVersion:'([^']+)'/);

      if (packageMatch) console.log('📦 包名:', packageMatch[1]);
      if (versionCodeMatch) console.log('🔢 版本代码:', versionCodeMatch[1]);
      if (versionNameMatch) console.log('📝 版本名称:', versionNameMatch[1]);
      if (minSdkMatch) console.log('📱 最低SDK版本:', minSdkMatch[1]);
      if (targetSdkMatch) console.log('🎯 目标SDK版本:', targetSdkMatch[1]);

    } catch (error) {
      console.log('❌ 无法获取APK信息');
      console.log('错误:', error.message);
    }
  }

  // 提供修复建议
  console.log('\n💡 修复建议:');
  console.log('1. 确保目标设备支持ARM64架构');
  console.log('2. 确保目标设备Android版本 >= 7.0 (API 24)');
  console.log('3. 检查设备是否允许安装未知来源的应用');
  console.log('4. 尝试重新构建和签名APK');
  
  if (!hasSigned) {
    console.log('5. 建议对APK进行签名: npm run build:android:signed');
  }

  console.log('\n🎉 诊断完成!');
}

// 运行诊断
diagnoseApk();
