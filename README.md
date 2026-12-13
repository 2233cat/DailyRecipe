# DailyRecipe

面向年轻用户的私人化烹饪方案，M2 至 M4 已完成，M5 分享与 Android、M6 上线加固已实现；Android Debug APK 已构建通过，生产签名和真机验证需要设备与密钥。

产品以 Capacitor Android 为主，移动端需要原生相机、相册、系统分享、外部应用与推送；Web/PWA 作为电脑端预览、桌面入口和轻量降级方案，不替代真机验收。

移动端核心功能与网页版保持一致，采用全局黑白简约、参考 Apple 应用层级和触控规范的紧凑悬浮底栏体验，导航为首页、冰箱、菜谱、菜单、我的；顶部导航已移除，界面固定中文，登录和账户入口合并到“我的”。菜单图钉区可以根据已选菜谱与冰箱库存生成采购清单，并复制文本/JSON 或通过系统分享交给盒马、Shizuku Agent 等外部应用。

“我的”页支持邮箱默认用户名、17px 圆形头像上传、用户名编辑、口味偏好、忌口和减脂优先设置。忌口会排除包含相应食材的推荐，口味和减脂偏好会调整随机推荐及冰箱推荐排序。

主页添加图钉后不再展示独立图钉区，只同步更新底部菜单图标的红色数量徽标。菜单页顶部第一行展示已选菜名，每项带“×”可直接移出菜单；第二行右侧提供“购买食材”和“分享”。主体直接纵向展示完整食谱卡，两个操作都使用黑白简约的底部 Sheet。食谱卡背面使用单一隐形滚动容器，内容超出高度时鼠标滚轮按约一屏上下翻页，触屏连续上下滑动，触屏滑动不会误触翻面。分享图将所选卡片按等宽 `3:2` 纵向零间距拼接成一个整体，整叠翻面，并导出正面、反面两张 PNG。

冰箱按肉、菜、饮品、谷物、熟食、调料分区展示库存。食材使用方形卡片网格，每行最多三张并自动换行，320px 小屏回退为两列；卡片显示分类视觉、名称、剩余量和醒目的临期天数。点击剩余量可按 `全部 / 1/2 / 1/3 / 1/4` 记录使用比例，用完后可删除或加入续购购物清单。录入入口使用底部 Sheet，支持电子订单截图/小票/食材照片识别和手动录入，Android 临期提醒通过系统通知发送。

## 环境

- Node.js 22 或更高版本
- pnpm 10 或更高版本

## 开发

```bash
pnpm install
pnpm exec supabase start
cp apps/web/.env.example apps/web/.env
pnpm dev
```

本地入口：`http://127.0.0.1:5173`，冰箱库存入口：`http://127.0.0.1:5173/pantry`，拍照入库：`http://127.0.0.1:5173/pantry/import`，提醒设置：`http://127.0.0.1:5173/settings`。

开发视觉识别 Edge Function：

```powershell
$env:API_KEY = "你的 DeepSeek API Key"
$env:DEEPSEEK_MODEL = "deepseek-flash"
pnpm supabase:functions
```

`pnpm supabase:functions` 会直接读取 OS 环境变量 `API_KEY`，生成临时 env 文件后传给本地 Supabase Edge Runtime，进程退出时自动清理。也兼容 `DEEPSEEK_API_KEY` 和 `DEEPSEEK_KEY`。真实密钥不能写入 `VITE_` 环境变量。

启动独立提醒调度进程：

```bash
pnpm scheduler
```

可通过 `SUPABASE_URL` 和 `REMINDER_INTERVAL_MS` 调整调度地址和周期。

## 菜谱 CSV 导入

项目提供可重复执行的菜谱 CSV 导入器，将原始数据的名称、食材、用量、做法、图片、分类和标签分别写入菜谱、翻译、食材与步骤表。先执行 dry-run 检查数据：

```bash
pnpm import:recipes -- --csv "path/to/caipu_1.csv" --dry-run
```

确认后执行实际导入：

```bash
pnpm exec supabase start
pnpm import:recipes -- --csv "path/to/caipu_1.csv"
```

本地导入默认连接 `http://127.0.0.1:54321` 并使用本地服务角色密钥。导入远程环境时必须设置 `SUPABASE_URL` 和 `SUPABASE_SERVICE_ROLE_KEY`，服务角色密钥不能写入任何 `VITE_` 变量。当前 `b95dc-main` 数据标记为 `unverified-user-provided-dataset`，正式发布前仍需完成内容来源与授权审核。

已导入的 `recipe_translations` 内容可以重复清洗。命令默认只做 dry-run：

```bash
pnpm clean:translations
pnpm clean:translations -- --apply
```

清洗重点是中文 `title` 和 `step_lines`：移除试用品牌、营销文案、备选菜名、成品图旁白、个人评价和多余语气词，同时保留食材、用量、温度、时长、操作与安全提示。远程数据库继续使用 `SUPABASE_URL` 和 `SUPABASE_SERVICE_ROLE_KEY`；更新通过仅授予 `service_role` 的 RPC 批量执行。

步骤重组必须先输出上下文审查文件，确认后再写库：

```bash
pnpm clean:translations -- --review-changes --organize-steps --output "./recipe-step-review.json"
pnpm clean:translations -- --apply --organize-steps --sync-raw-steps
```

审查文件包含每条候选的原始步骤、清洗后步骤、命中的图片/形容词上下文以及备菜、烹饪、调味、装盘阶段。复杂、跨阶段、步骤超过 10 条或存在阶段回退的食谱只清洗文本，不自动重排；清洗后没有有效步骤的记录不会写库。`--sync-raw-steps` 会通过分批服务端 RPC 将清洗结果同步到 `recipe_steps.instruction`。

组件在存在有效中文 `step_lines` 时只使用完整清洗数组，不再逐条回退混入原始 `instruction`；只有翻译步骤缺失时才使用原始步骤。

公开菜谱通过匿名 RLS 策略读取，不需要登录。主页卡组每次请求 `20` 条，滑到窗口末尾时预取下一页并保留最近 `60` 条；`/recipes` 每次请求 `24` 条，使用无限滚动和固定行高虚拟列表。搜索与菜名、食材、标签、菜系、种类、时长、难度筛选均在服务端执行，搜索输入防抖 `250ms`。

数据集图片源站证书与 HTTPS 域名不匹配，项目通过 `recipe-image` Edge Function 代理 `*.douguo.net` 图片，并限制重定向、内容类型和最大体积。本地需要单独启动函数服务：

```bash
pnpm exec supabase functions serve recipe-image --no-verify-jwt
```

在 `http://localhost` 或 `http://127.0.0.1` 的本地开发页面中，Web 端会优先使用源站 HTTP 图片，避免函数服务未启动时出现空白卡面；HTTPS 和生产环境仍通过 `recipe-image` 代理加载。

## 小红书食谱录入

菜谱页右上角“添加”入口支持粘贴小红书或 `xhslink.com` 笔记链接。`import-xiaohongshu-recipe` Edge Function 会读取公开笔记内容，通过 DeepSeek 提取菜名、食材和步骤，并原子写入当前用户的私人食谱；原始链接与署名会保留，不会自动公开。

本地使用前需要启动 Supabase Edge Functions：

```bash
pnpm supabase:functions
```

## Android Debug Release

日常手机验收通过 GitHub Prerelease 下载 Debug APK，不要求持续 USB 联机。推送 `android-v*-debug.*` 标签后，`.github/workflows/release-android.yml` 会构建、签名并上传 `cookcook-debug-*.apk`。

首次配置需要在 GitHub Actions Secrets 中保存固定测试签名：

- `ANDROID_DEBUG_KEYSTORE_BASE64`
- `ANDROID_DEBUG_KEYSTORE_PASSWORD`
- `ANDROID_DEBUG_KEY_ALIAS`
- `ANDROID_DEBUG_KEY_PASSWORD`

测试 keystore 必须离线备份且不能提交仓库。Release 工作流使用时间戳生成递增 `versionCode`，保证后续 Debug APK 可以覆盖安装旧版本。

生成测试 keystore 示例（放在仓库外并离线备份）：

```powershell
keytool -genkeypair -v `
  -keystore "$env:USERPROFILE\.android\cookcook-debug.keystore" `
  -alias cookcook-debug `
  -keyalg RSA -keysize 2048 -validity 10000 `
  -dname "CN=CookCook Debug, OU=Development, O=CookCook, C=CN"

[Convert]::ToBase64String(
  [IO.File]::ReadAllBytes("$env:USERPROFILE\.android\cookcook-debug.keystore")
) | Set-Clipboard
```

把剪贴板内容保存为 `ANDROID_DEBUG_KEYSTORE_BASE64`，其余密码和 alias 分别保存到对应 Secrets。

发布示例：

```bash
git tag android-v0.1.0-debug.1
git push origin android-v0.1.0-debug.1
```

## 手机微信登录

Android App 通过微信 OpenSDK 直接唤起已安装的微信完成授权。Edge Function `wechat-oauth` 只负责生成签名 state、交换微信 code 并签发 Supabase 登录凭据，`WECHAT_APP_SECRET` 不得写入客户端。

需要把 Android 包名 `com.cookcook.app` 和实际签名证书登记到微信开放平台移动应用。开发环境使用 Debug 签名时，也必须登记对应的 Debug 签名；正式包需要登记 release keystore 的签名摘要。

本地启动微信登录函数：

```powershell
$env:WECHAT_APP_ID = "你的移动应用 AppID"
$env:WECHAT_APP_SECRET = "你的移动应用 AppSecret"
$env:WECHAT_STATE_SECRET = "至少 32 位的随机字符串"
pnpm supabase:functions
```

网页预览不会显示二维码。点击“微信登录”会提示仅在安装了 CookCook 和微信的手机 App 中可用。

未配置 Supabase 时 Web 仍可展示本地示例卡；登录后会从 Supabase 读取公开菜谱并持久化收藏，也可以根据已确认的冰箱库存食材抽牌推荐。种子数据包含五道中英文示例菜谱，迁移、种子数据和对象存储说明见 `supabase/README.md`。

## 验证

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm test:integration
pnpm build
pnpm format:check
```

## 工程结构

```text
apps/web                  React + Vite 用户端
packages/domain           领域模型、Schema、规则和示例数据
packages/recipe-card      React 食谱卡组件
packages/ui               设计 Token 和全局样式
supabase                  数据库迁移、RLS、种子数据和存储策略
design                    早期视觉设计稿
src/components            旧 Web Component 原型
```

项目范围、架构与进度安排见 `agent.md`，重要变更记录见 `history.md`。
