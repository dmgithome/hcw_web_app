# APK安装问题解决方案

## 问题描述
运行 `build:android:signed-auto` 构建的APK在安装时提示"解析软件包出现问题"。

## 问题根源 ✅ 已解决
经过深入分析发现，问题的根本原因有两个：
1. **APK对齐不正确** - Android系统要求APK文件中的资源必须按4字节边界对齐
2. **签名工具问题** - 原始脚本使用的 `jarsigner` 在某些情况下可能导致签名失败

## 解决方案 (推荐顺序)
1. **使用apksigner构建** (推荐): `pnpm run build:android:apksigner:auto`
2. **立即修复现有APK**: `pnpm run fix-apk`
3. **重新构建APK**: `pnpm run build:android:signed-auto` (已修复构建脚本)
4. **多架构兼容性**: `pnpm run build:android:universal:signed-auto`

## 修复后的诊断结果
通过 `pnpm run diagnose-apk` 诊断确认：
- ✅ APK签名有效
- ✅ APK对齐正确 (已修复)
- ✅ 包信息正确 (com.hyky.hvcabinet, API 24-34)

## 可能的原因和解决方案

### 1. 设备架构不兼容
**问题**: 当前APK只支持ARM64架构，某些设备可能不支持。

**解决方案**:
```bash
# 构建支持多架构的APK
pnpm run build:android  # 构建所有架构
```

或修改 `gradle.properties` 支持更多架构：
```properties
# 支持多架构
abiList=arm64-v8a,armeabi-v7a,x86,x86_64
archList=arm64,arm,x86,x86_64
targetList=aarch64,armv7,i686,x86_64
```

### 2. Android版本兼容性
**问题**: 目标设备Android版本低于API 24 (Android 7.0)。

**解决方案**:
修改 `src-tauri/gen/android/app/build.gradle.kts`:
```kotlin
android {
    defaultConfig {
        minSdk = 21  // 降低最低版本要求到Android 5.0
        targetSdk = 34
    }
}
```

### 3. 设备安全设置
**问题**: 设备未允许安装未知来源的应用。

**解决方案**:
1. 进入设备"设置" > "安全"
2. 启用"未知来源"或"允许安装未知应用"
3. 对于Android 8.0+，需要为具体的安装来源（如文件管理器）授权

### 4. APK文件损坏
**问题**: 传输过程中APK文件可能损坏。

**解决方案**:
```bash
# 重新构建APK
pnpm run build:android:signed-auto

# 验证APK完整性
pnpm run diagnose-apk
```

### 5. 设备存储空间不足
**问题**: 设备存储空间不足以安装应用。

**解决方案**:
- 清理设备存储空间
- APK大小约16MB，确保有足够空间

### 6. 包名冲突
**问题**: 设备上已安装相同包名但不同签名的应用。

**解决方案**:
```bash
# 卸载旧版本应用
adb uninstall com.hyky.hvcabinet

# 或者修改包名
# 在 src-tauri/tauri.conf.json 中修改 identifier
```

### 7. 权限问题
**问题**: APK中的权限声明可能导致安装失败。

**解决方案**:
检查 `src-tauri/gen/android/app/src/main/AndroidManifest.xml` 中的权限声明，移除不必要的权限。

## 推荐的调试步骤

### 步骤1: 使用ADB安装
```bash
# 通过ADB安装可以看到详细错误信息
adb install src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release-signed.apk
```

### 步骤2: 检查设备日志
```bash
# 查看安装过程中的系统日志
adb logcat | grep -i "package"
```

### 步骤3: 尝试不同的构建配置
```bash
# 尝试构建debug版本
npx tauri android build --debug

# 尝试构建未签名版本
pnpm run build:android:fast
```

### 步骤4: 验证设备兼容性
```bash
# 检查设备架构
adb shell getprop ro.product.cpu.abi

# 检查Android版本
adb shell getprop ro.build.version.sdk
```

## 改进的构建脚本

已更新 `scripts/build-android-arm64.js` 包含以下改进：
1. 自动查找Android SDK路径
2. 改进的APK对齐流程
3. 更好的错误处理
4. 详细的验证步骤

## 快速修复命令

```bash
# 推荐方案：使用apksigner重新构建
pnpm run build:android:apksigner:auto

# 或者修复现有APK
# 1. 立即修复现有APK对齐问题
pnpm run fix-apk

# 2. 诊断验证修复结果
pnpm run diagnose-apk

# 3. 通过ADB安装测试
adb install src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release-signed.apk

# 4. 其他构建选项
pnpm run build:android:signed-auto  # ARM64专用 (jarsigner)
pnpm run build:android:universal:signed-auto  # 多架构兼容 (jarsigner)
```

## 新增的工具脚本

1. **APK诊断工具**: `pnpm run diagnose-apk`
   - 检查APK签名、对齐、基本信息
   - 验证Android SDK环境
   - 提供详细的修复建议

2. **APK对齐修复工具**: `pnpm run fix-apk`
   - 自动修复APK对齐问题
   - 保持签名有效性
   - 验证修复结果

3. **多架构构建工具**: `pnpm run build:android:universal:signed-auto`
   - 支持ARM64、ARM32、x86、x86_64架构
   - 提高设备兼容性
   - 自动签名和对齐

4. **apksigner构建工具**: `pnpm run build:android:apksigner:auto` (推荐)
   - 使用现代的apksigner工具
   - 支持APK Signature Scheme v2/v3
   - 自动处理对齐和签名
   - 与手动签名命令完全一致

## 联系支持

如果以上解决方案都无效，请提供：
1. 目标设备的详细信息（型号、Android版本、架构）
2. ADB安装时的完整错误信息
3. `pnpm run diagnose-apk` 的输出结果
