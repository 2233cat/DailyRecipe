# CookCook

面向年轻用户的私人化烹饪方案，当前进入 M0 工程基础阶段。

## 环境

- Node.js 22 或更高版本
- pnpm 10 或更高版本

## 开发

```bash
pnpm install
pnpm dev
```

本地入口：`http://127.0.0.1:5173`

## 验证

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm format:check
```

## 工程结构

```text
apps/web                  React + Vite 用户端
packages/domain           领域模型和示例数据
packages/recipe-card      React 食谱卡组件
packages/ui               设计 Token 和全局样式
design                    早期视觉设计稿
src/components            旧 Web Component 原型
```

项目范围、架构与进度安排见 `agent.md`，重要变更记录见 `history.md`。
