# Git 提交优化指南

本文档说明如何跳过耗时的类型检查，实现快速git提交。

## 问题背景

项目使用了`simple-git-hooks`，每次git commit时都会自动执行：
1. **类型检查** (`vue-tsc --noEmit --skipLibCheck`) - 耗时较长
2. **代码格式检查** (`lint-staged`) - 相对较快
3. **提交信息验证** (`git-commit-verify`) - 很快

在开发过程中，频繁的类型检查会显著影响提交速度。

## 解决方案

### 🚀 方法1：快速提交脚本（推荐）

使用专门的快速提交脚本，完全跳过git hooks：

```bash
# 交互式快速提交
pnpm run commit:fast

# 直接指定提交信息
pnpm run commit:fast "修复Android构建问题"

# 或者直接使用脚本
node scripts/quick-commit.js "添加新功能"
```

**特点：**
- ✅ 完全跳过类型检查
- ✅ 跳过所有git hooks
- ✅ 支持交互式输入
- ✅ 支持命令行参数
- ⚠️ 跳过代码质量检查

### 🔧 方法2：临时跳过git hooks

使用git的`--no-verify`参数：

```bash
git add .
git commit --no-verify -m "你的提交信息"
```

**特点：**
- ✅ 简单直接
- ✅ 跳过所有检查
- ⚠️ 需要手动添加文件

### 🎛️ 方法3：环境变量控制

使用环境变量临时跳过类型检查：

```bash
# Windows (PowerShell)
$env:SKIP_TYPECHECK="true"; git commit -m "提交信息"

# Windows (CMD)
set SKIP_TYPECHECK=true && git commit -m "提交信息"

# Linux/Mac
SKIP_TYPECHECK=true git commit -m "提交信息"
```

**特点：**
- ✅ 保留其他检查
- ✅ 只跳过类型检查
- ✅ 灵活控制

### 🔄 方法4：永久移除类型检查

已经从git hooks中移除了类型检查，现在commit时只会执行：
- 代码格式检查 (`lint-staged`)
- 提交信息验证 (`git-commit-verify`)

## 使用建议

### 开发阶段
```bash
# 快速提交（跳过所有检查）
pnpm run commit:fast "WIP: 开发中的功能"

# 或使用环境变量（保留格式检查）
SKIP_TYPECHECK=true git commit -m "修复小问题"
```

### 提交前检查
```bash
# 手动运行类型检查
pnpm typecheck

# 手动运行代码格式检查
pnpm lint

# 完整的提交流程
pnpm run commit
```

### 发布前
```bash
# 运行完整检查
pnpm typecheck
pnpm lint
pnpm build

# 然后提交
pnpm run commit
```

## 配置说明

### Git Hooks 配置

当前的git hooks配置（`package.json`）：
```json
{
  "simple-git-hooks": {
    "commit-msg": "pnpm soy git-commit-verify",
    "pre-commit": "pnpm soy lint-staged"
  }
}
```

**已移除的检查：**
- ~~`pnpm typecheck`~~ - 类型检查已移除

### 快速提交脚本

位置：`scripts/quick-commit.js`

功能：
- 自动添加所有更改 (`git add .`)
- 跳过所有git hooks (`--no-verify`)
- 支持交互式和命令行输入
- 提供友好的用户界面

### 条件类型检查脚本

位置：`scripts/conditional-typecheck.js`

环境变量：
- `SKIP_TYPECHECK=true` - 跳过类型检查
- `SKIP_TYPECHECK=false` 或未设置 - 执行类型检查

## 性能对比

### 提交时间对比
- **完整检查**: ~30-60秒（包含类型检查）
- **跳过类型检查**: ~5-10秒（只有格式检查）
- **快速提交**: ~1-3秒（跳过所有检查）

### 建议使用场景

| 场景 | 推荐方法 | 原因 |
|------|----------|------|
| 开发调试 | 快速提交 | 最快速度 |
| 功能完成 | 环境变量控制 | 保留格式检查 |
| 代码审查前 | 完整检查 | 确保代码质量 |
| 发布前 | 完整检查 | 最高质量标准 |

## 故障排除

### 快速提交失败
1. 检查是否有未保存的文件
2. 确保git仓库状态正常
3. 检查提交信息格式

### 类型检查错误
1. 运行 `pnpm typecheck` 查看具体错误
2. 修复类型错误后再提交
3. 或使用快速提交临时跳过

### Git Hooks 不生效
1. 运行 `pnpm soy init-simple-git-hooks` 重新初始化
2. 检查 `.git/hooks/` 目录下的文件权限
3. 确保hooks文件是可执行的

## 相关文件

- `scripts/quick-commit.js` - 快速提交脚本
- `scripts/conditional-typecheck.js` - 条件类型检查脚本
- `.git/hooks/pre-commit` - Git pre-commit hook
- `.git/hooks/commit-msg` - Git commit-msg hook
- `package.json` - Git hooks配置和npm脚本
