# Android 开发与构建（Capacitor）

本目录原先包含 Tauri-Android 构建脚本，现已改为 Capacitor 流程；旧脚本已移除。

## 🚀 开发（热更新）
```bash
pnpm start:android
# 脚本会：
# 1) 启动 Vite(0.0.0.0:3200)
# 2) 执行 adb reverse tcp:3200 tcp:3200（若可用）
# 3) 通过 Capacitor 运行到设备
```

## 🏗️ 构建 APK
```bash
# 1) 构建前端产物
pnpm build:android

# 2) 同步到原生工程
pnpm android:cap:sync

# 3) 使用 Gradle 生成 APK
pnpm android:gradle:debug    # 调试包
pnpm android:gradle:release  # 发布包

# 4) 安装到设备
pnpm android:install:debug
pnpm android:install:release
```

## 🔐 签名（Release）
建议使用 Android Studio 或 CI 签名。如需手工签名，请参考 Android SDK `apksigner` 文档。

## 🛠️ 故障排除
- 未连接到开发服务器：确认 Vite 在 0.0.0.0:3200，且已执行 `adb reverse tcp:3200 tcp:3200` 或设备可访问宿主IP。
- CORS：Android 已使用 `CapacitorHttp` 原生请求绕过浏览器 CORS。

## 📚 相关
- 顶层 `ANDROID_BUILD_GUIDE.md` 已标注：Tauri-Android 流程废弃；请使用上述 Capacitor 流程。

