# Android APK 构建与签名指南

> 注意（2025-10-21）：本项目 Android 端已采用 Capacitor 构建与运行流。本文档记录的“使用 Tauri 打包 Android”的流程已废弃，仅供历史参考。请改用下面的 Capacitor 构建命令：
>
> 1) 构建前端：`pnpm build:android`
>
> 2) 同步到原生：`pnpm android:cap:sync`
>
> 3) 生成 APK（Debug/Release）：`pnpm android:gradle:debug` / `pnpm android:gradle:release`
>
> 4) 安装到设备：`pnpm android:install:debug` / `pnpm android:install:release`
>
> 开发调试：`pnpm start:android`（Vite 开发服务器 + Capacitor 运行，热更新）

本文档提供了将此Vue项目打包并签名成可发布的Android APK的完整步骤。

---

## 性能建议（工控机/一体机）

- 尽量安装 **Release** 包：Debug 包通常会明显更慢（未开启充分优化、日志更多）。
- Android 构建模式（`--mode android` / `VITE_SERVICE_ENV=android`）默认关闭页面切换动画，并对“系统设置”页做折叠懒加载以减少卡顿。
- 首页菜单卡片采用“即时反馈 + 抽屉先显示骨架 + 下一帧挂载业务组件”的两阶段策略，降低点击后主线程阻塞。
- Android 端页面切换与登录模块切换使用 `android-fade-fast`（仅透明度，约 120ms），避免生硬硬切且不引入重动画掉帧。
- 首页模块组件改为异步加载，并在空闲时预热高频模块（取用/归还/系统设置），降低首次进入等待感。
- 若仍卡顿：优先升级设备上的 **Android System WebView/Chrome** 版本（Capacitor 运行性能高度依赖系统 WebView）。

## 首次设置（仅需执行一次）

在开始之前，请确保您已完成以下一次性设置。

### 1. 创建发布密钥库 (Keystore)

密钥库是您应用的数字签名，**至关重要**。请仅创建一次，并安全地备份此文件及其密码。未来所有应用更新都必须使用同一个密钥库。

在项目根目录打开命令行，执行以下命令：

```bash
keytool -genkey -v -keystore hv-cabinet-release.keystore -alias hvcabinet -keyalg RSA -keysize 2048 -validity 10000
```

根据提示设置并记住您的密码。执行此命令后，根目录会生成 `hv-cabinet-release.keystore` 文件。

### 2. Tauri Android 项目初始化

如果您更改了 `src-tauri/tauri.conf.json` 中的 `identifier`，或者您是首次为项目配置Android目标，则需要运行初始化命令。

```bash
npx tauri android init
```

---

## 日常构建与签名流程

每次需要发布新版APK时，请遵循以下步骤。

### 第1步：构建未签名的APK

此命令会编译您的Vue应用，并将其打包成一个未签名的APK。

在项目根目录打开命令行，执行：

```bash
npx tauri android build --target aarch64
```

命令成功后，您会得到一个未签名的APK文件，位于：
`src-tauri\gen\android\app\build\outputs\apk\universal\release\app-universal-release-unsigned.apk`

### 第2步：为APK签名

使用您之前创建的 `hv-cabinet-release.keystore` 文件和 `apksigner` 工具来签名上一步生成的APK。

在项目根目录打开命令行，执行以下命令（已包含您提供的路径）：

```bash
D:\Android\sdk\build-tools\35.0.0\apksigner.bat sign --ks hv-cabinet-release.keystore --out src-tauri\gen\android\app\build\outputs\apk\universal\release\app-universal-release-signed.apk src-tauri\gen\android\app\build\outputs\apk\universal\release\app-universal-release-unsigned.apk
```

执行此命令时，系统会提示您输入之前为密钥库设置的密码。

### 第3步：完成

恭喜！最终可用于安装和发布的APK文件已经生成，它位于：
`src-tauri\gen\android\app\build\outputs\apk\universal\release\app-universal-release-signed.apk`

---

## (可选) 验证签名

如果您想确认APK是否已成功签名，可以执行以下命令：

```bash
D:\Android\sdk\build-tools\35.0.0\apksigner.bat verify src-tauri\gen\android\app\build\outputs\apk\universal\release\app-universal-release-signed.apk
```

如果签名有效，该命令不会返回任何内容。如果签名无效，则会打印错误信息.
