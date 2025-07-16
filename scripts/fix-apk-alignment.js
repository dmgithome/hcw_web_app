#!/usr/bin/env node

/**
 * APK对齐修复脚本
 * 修复已签名APK的对齐问题
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const APK_OUTPUT_DIR = path.join(PROJECT_ROOT, 'src-tauri/gen/android/app/build/outputs/apk/universal/release');
const SIGNED_APK = path.join(APK_OUTPUT_DIR, 'app-universal-release-signed.apk');
const FIXED_APK = path.join(APK_OUTPUT_DIR, 'app-universal-release-fixed.apk');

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
          const zipalignExe = path.join(zipalignPath, latestVersion, 'zipalign.exe');
          if (fs.existsSync(zipalignExe)) {
            return {
              sdkPath,
              zipalignPath: zipalignExe,
              buildToolsVersion: latestVersion
            };
          }
        }
      }
    }
  }
  return null;
}

function fixApkAlignment() {
  console.log('🔧 开始修复APK对齐问题...\n');

  // 查找Android SDK
  const androidSdk = findAndroidSdkPath();
  if (!androidSdk) {
    console.error('❌ 错误: 未找到Android SDK');
    console.error('💡 请确保已安装Android SDK并设置ANDROID_HOME环境变量');
    return false;
  }

  console.log('✅ 找到Android SDK:', androidSdk.sdkPath);
  console.log('✅ 找到zipalign工具:', androidSdk.zipalignPath);

  // 检查已签名的APK是否存在
  if (!fs.existsSync(SIGNED_APK)) {
    console.error('❌ 错误: 未找到已签名的APK文件');
    console.error('APK路径: ' + SIGNED_APK);
    console.log('💡 请先运行构建命令生成APK');
    return false;
  }

  // 检查当前APK对齐状态
  console.log('🔍 检查当前APK对齐状态...');
  try {
    execSync(`"${androidSdk.zipalignPath}" -c -v 4 "${SIGNED_APK}"`, {
      stdio: 'pipe',
      cwd: PROJECT_ROOT
    });
    console.log('✅ APK已正确对齐，无需修复');
    return true;
  } catch (error) {
    console.log('❌ APK对齐不正确，开始修复...');
  }

  try {
    // 使用zipalign修复APK
    console.log('🔧 正在重新对齐APK...');
    const zipalignCommand = `"${androidSdk.zipalignPath}" -f -v 4 "${SIGNED_APK}" "${FIXED_APK}"`;
    
    execSync(zipalignCommand, {
      stdio: 'inherit',
      cwd: PROJECT_ROOT
    });

    // 验证修复后的APK对齐
    console.log('🔍 验证修复后的APK对齐...');
    execSync(`"${androidSdk.zipalignPath}" -c -v 4 "${FIXED_APK}"`, {
      stdio: 'pipe',
      cwd: PROJECT_ROOT
    });

    // 替换原始APK
    console.log('📦 替换原始APK...');
    if (fs.existsSync(SIGNED_APK)) {
      fs.unlinkSync(SIGNED_APK);
    }
    fs.renameSync(FIXED_APK, SIGNED_APK);

    console.log('✅ APK对齐修复完成');
    console.log('📦 修复后的APK文件位置: ' + SIGNED_APK);

    // 验证签名是否仍然有效
    console.log('🔍 验证APK签名...');
    try {
      execSync(`jarsigner -verify -verbose "${SIGNED_APK}"`, {
        stdio: 'pipe',
        cwd: PROJECT_ROOT
      });
      console.log('✅ APK签名仍然有效');
    } catch (verifyError) {
      console.log('⚠️  警告: APK签名可能已失效');
      console.log('💡 建议重新签名APK');
    }

    return true;

  } catch (error) {
    console.error('❌ APK对齐修复失败:', error.message);
    
    // 清理临时文件
    if (fs.existsSync(FIXED_APK)) {
      fs.unlinkSync(FIXED_APK);
    }
    
    return false;
  }
}

function main() {
  const success = fixApkAlignment();
  
  if (success) {
    console.log('\n🎉 APK修复完成!');
    console.log('💡 建议运行诊断验证: pnpm run diagnose-apk');
  } else {
    console.log('\n❌ APK修复失败');
    console.log('💡 建议重新构建APK: pnpm run build:android:signed-auto');
    process.exit(1);
  }
}

// 运行修复
main();
