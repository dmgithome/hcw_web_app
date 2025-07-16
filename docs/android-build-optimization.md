# Android 构建优化指南

本文档说明如何通过只编译 ARM64 架构来提高 Android 构建速度。

## 背景

默认情况下，Tauri Android 构建会编译所有支持的架构：
- `arm64-v8a` (64位ARM，现代设备)
- `armeabi-v7a` (32位ARM，旧设备)
- `x86` (32位x86，模拟器)
- `x86_64` (64位x86，模拟器)

编译所有架构会显著增加构建时间。对于开发和测试，通常只需要 `arm64-v8a` 架构。

## 快速构建方法

### 方法1：使用快速构建脚本（推荐）

```bash
pnpm run build:android:fast
```

这个脚本会：
1. 自动配置 gradle.properties 为 ARM64 专用
2. 构建前端应用
3. 只编译 ARM64 架构的 APK

#### 快速构建并签名
```bash
pnpm run build:android:signed
```

这个命令会构建APK并提示您进行签名。

#### 自动签名（跳过确认）
```bash
pnpm run build:android:signed-auto
```

这个命令会自动构建并签名APK，跳过签名确认提示。

#### 单独签名APK
```bash
pnpm run sign-apk                    # 签名默认APK
node scripts/sign-apk.js my-app.apk # 签名指定APK
```

签名功能特性：
- 自动创建密钥库（如果不存在）
- 使用jarsigner进行签名
- 使用zipalign优化APK
- 验证签名有效性

### 方法2：手动配置

1. 编辑 `src-tauri/gen/android/gradle.properties`，添加：
```properties
# 只编译arm64-v8a架构以提高编译速度
abiList=arm64-v8a
archList=arm64
targetList=aarch64
```

2. 运行构建：
```bash
pnpm run build:android:arm64
npx tauri android build --target aarch64
```

### 方法3：临时指定架构

使用 Gradle 属性临时指定：
```bash
npx tauri android build --target aarch64 -- -PabiList=arm64-v8a
```

## 构建时间对比

- **全架构构建**: ~8-15分钟
- **ARM64专用构建**: ~3-6分钟

具体时间取决于硬件配置和项目复杂度。

## APK签名

### 为什么需要签名

APK签名是Android应用发布的必要步骤：
- **安全性**: 确保APK未被篡改
- **身份验证**: 证明应用来源
- **更新机制**: 只有相同签名的APK才能更新应用
- **应用商店要求**: Google Play等应用商店要求签名

### 签名流程

1. **首次使用**: 脚本会自动创建密钥库文件
2. **输入信息**: 按提示输入密钥库密码和证书信息
3. **自动签名**: 使用jarsigner对APK进行签名
4. **优化APK**: 使用zipalign优化APK性能
5. **验证签名**: 确保签名有效

### 密钥库管理

- **位置**: `hv-cabinet-release.keystore`
- **别名**: `hvcabinet`
- **有效期**: 10000天（约27年）
- **算法**: RSA 2048位

⚠️ **重要提示**: 请妥善保管密钥库文件和密码，丢失后无法恢复！建议备份到安全位置。

### 环境要求

签名功能需要以下环境：
- Java SDK (JDK 8或更高版本)
- 配置JAVA_HOME环境变量
- jarsigner和keytool命令可用
- zipalign工具（Android SDK Build Tools）

## 注意事项

1. **设备兼容性**: ARM64专用构建只能在支持64位ARM的设备上运行
2. **发布版本**: 正式发布时建议构建全架构版本以确保最大兼容性
3. **模拟器测试**: 如需在x86模拟器上测试，需要包含x86架构

## 恢复全架构构建

如需恢复全架构构建，删除或注释 `gradle.properties` 中的以下行：
```properties
# abiList=arm64-v8a
# archList=arm64
# targetList=aarch64
```

然后运行：
```bash
npx tauri android build
```

## 相关文件

- `scripts/build-android-arm64.js` - ARM64快速构建和签名脚本
- `scripts/sign-apk.js` - 独立APK签名脚本
- `src-tauri/gen/android/gradle.properties` - Gradle配置文件
- `src-tauri/gen/android/buildSrc/src/main/java/com/hyky/hvcabinet/kotlin/RustPlugin.kt` - 架构配置逻辑
- `hv-cabinet-release.keystore` - 发布密钥库文件（自动生成）

## 故障排除

### 构建失败
1. 确保已运行 `npx tauri android init`
2. 检查 Android SDK 和 NDK 是否正确安装
3. 清理构建缓存：`npx tauri android build --clean`

### 设备不兼容
如果APK无法在某些设备上运行，可能是因为设备不支持ARM64架构。请使用全架构构建。

### 签名失败
1. **Java环境**: 确保已安装Java SDK并配置JAVA_HOME
2. **密钥库密码**: 检查密钥库密码是否正确
3. **权限问题**: 确保有权限读写密钥库文件
4. **zipalign失败**: 确保Android SDK Build Tools已安装

### 签名验证失败
1. **密钥库损坏**: 重新创建密钥库
2. **APK损坏**: 重新构建APK
3. **工具版本**: 更新Java SDK和Android SDK
