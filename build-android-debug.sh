#!/usr/bin/env bash
set -euo pipefail

# Ensure commands在仓库根目录执行。脚本兼容位于根目录或 scripts/ 下两种位置。
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ -f "$SCRIPT_DIR/package.json" ]; then
  PROJECT_ROOT="$SCRIPT_DIR"
else
  PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
fi
cd "$PROJECT_ROOT"

if ! command -v pnpm >/dev/null 2>&1; then
  echo "pnpm 未找到，请先安装 pnpm。" >&2
  exit 1
fi

echo "执行 pnpm install，同步依赖..."
pnpm install

echo "构建 Android 前端资源..."
pnpm run build:android:debug

echo "同步前端资源到 Android 工程..."
pnpm run android:cap:sync

echo "开始 Gradle Debug 打包..."
pnpm run android:gradle:debug

APK_PATH="$PROJECT_ROOT/android/app/build/outputs/apk/debug/app-debug.apk"

if [ -f "$APK_PATH" ]; then
  echo "Debug APK 构建完成：$APK_PATH"
else
  echo "未找到 Debug APK，请检查构建日志。" >&2
  exit 1
fi
