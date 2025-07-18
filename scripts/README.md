# Android 构建和签名脚本

本目录包含用于Android应用构建和签名的自动化脚本。

## 🚀 快速开始

### 快速构建 ARM64 APK (推荐)
```bash
npm run build:android:arm64:quick
```

### 构建 Debug 版本
```bash
npm run build:android:arm64:quick:debug
```

### 构建并自动签名APK
```bash
# Release 版本签名
npm run build:android:arm64:signed

# Debug 版本签名
npm run build:android:arm64:debug:signed
```

### 单独签名已有APK
```bash
# 签名 Release 版本
npm run sign-apk

# 签名 Debug 版本
npm run sign-apk:debug
```

### 直接使用 Tauri 命令
```bash
# 仅构建 APK (不包含前端资源构建)
npm run build:android:arm64

# 构建 debug 版本
npm run build:android:arm64:debug
```

## 📁 脚本文件

### build-android-quick.js
快速构建脚本，主要功能：
- 构建前端应用 (npm run build:android)
- 编译 ARM64 架构 APK
- 支持 debug 和 release 模式
- 提供构建结果和签名指导

**命令行参数:**
- `--debug`: 构建 debug 版本

### build-android-arm64-signed.js
完整构建和签名脚本，主要功能：
- 构建前端应用
- 编译 ARM64 架构 APK
- 可选的自动签名功能
- 错误处理和用户提示

**命令行参数:**
- `--sign`: 构建后自动签名
- `--debug`: 构建 debug 版本

### 签名命令
使用 Android SDK build-tools 35.0.0 版本的 apksigner：
```bash
D:\Android\sdk\build-tools\35.0.0\apksigner.bat sign --ks hv-cabinet-release.keystore --out [输出文件] [输入文件]
```

## 🔐 签名配置

### 密钥库信息
- **文件名**: `hv-cabinet-release.keystore`
- **别名**: `hvcabinet`
- **算法**: RSA 2048位
- **有效期**: 10000天

### 环境要求
- Java SDK (JDK 8+)
- Android SDK Build Tools
- 配置JAVA_HOME环境变量

## ⚡ 性能优化

### 构建时间对比
- **全架构构建**: ~8-15分钟
- **ARM64专用构建**: ~3-6分钟
- **速度提升**: 约50-60%

### 优化原理
只编译arm64-v8a架构，跳过其他架构：
- armeabi-v7a (32位ARM)
- x86 (32位x86)
- x86_64 (64位x86)

## 📱 设备兼容性

### ARM64专用构建
- ✅ 现代Android设备（2014年后）
- ✅ 大部分真机测试
- ❌ 旧设备（32位ARM）
- ❌ x86模拟器

### 发布建议
- **开发测试**: 使用ARM64专用构建
- **正式发布**: 使用全架构构建

## 🛠️ 故障排除

### 构建失败
1. 运行 `npx tauri android init`
2. 检查Android SDK/NDK安装
3. 清理缓存: `npx tauri android build --clean`

### 签名失败
1. 检查Java环境和JAVA_HOME
2. 验证密钥库密码
3. 确保文件权限正确

### 设备不兼容
使用全架构构建：
```bash
npx tauri android build
```

## 📚 相关文档

详细文档请参考:
- `docs/android-build-optimization.md` - Android构建优化
- `docs/git-commit-optimization.md` - Git提交优化
