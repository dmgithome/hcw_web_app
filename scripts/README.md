# Android 构建和签名脚本

本目录包含用于Android应用构建和签名的自动化脚本。

## 🚀 快速开始

### 构建未签名APK
```bash
pnpm run build:android:fast
```

### 构建并签名APK
```bash
pnpm run build:android:signed
```

### 自动构建并签名（跳过确认）
```bash
pnpm run build:android:signed-auto
```

### 单独签名已有APK
```bash
pnpm run sign-apk
```

## 📁 脚本文件

### build-android-arm64.js
ARM64快速构建和签名脚本，主要功能：
- 配置gradle.properties为ARM64专用
- 构建前端应用
- 编译ARM64架构APK
- 可选的APK签名功能

**命令行参数:**
- `--sign` / `-s`: 构建后自动签名
- `--yes` / `-y`: 跳过签名确认提示

### sign-apk.js
独立APK签名脚本，主要功能：
- 自动创建密钥库（首次使用）
- 使用jarsigner签名APK
- 使用zipalign优化APK
- 验证签名有效性

**用法:**
```bash
node scripts/sign-apk.js [APK文件路径]
node scripts/sign-apk.js --help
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
