# Supabase 本地开发

M1 的数据迁移位于 `migrations/`，基础食材、保质期规则和五道双语示例菜谱位于 `seed.sql`。

```bash
pnpm dlx supabase start
pnpm dlx supabase db reset
```

应用只使用公开的 Supabase URL 和 anon key，不能把 service role key 写入 Web 环境变量。对象存储桶 `pantry-imports` 为私有桶，文件路径必须以用户 ID 开头，例如：

```text
<user-id>/<session-id>/overall.jpg
```

## 批量菜谱导入

使用项目根目录导入器读取 `caipu_1.csv`。导入器使用稳定 UUID 和批量 upsert，可重复执行而不会重复创建记录；每次替换对应菜谱的食材与步骤。

```bash
pnpm import:recipes -- --csv "path/to/caipu_1.csv" --dry-run
pnpm import:recipes -- --csv "path/to/caipu_1.csv"
```

脚本支持 `--limit <数量>` 和 `--batch-size <数量>`。缺少名称、食材或步骤的记录会被跳过并在最终统计中报告。原始 `b95dc-main` 数据的授权状态未经核实，导入记录标记为 `unverified-user-provided-dataset`，生产发布前必须完成来源审查。

## 匿名公开读取与分页

`202611130001_public_recipe_catalog.sql` 为公开菜谱及翻译、食材、步骤增加匿名只读策略，并提供 `search_recipe_catalog` RPC：

- 游标基于唯一菜谱编号，默认每页 `20` 条，最大 `50` 条。
- 搜索覆盖标题、描述、食材名称和标签。
- 菜系、菜品类型、难度和最长耗时在数据库端过滤。
- 函数使用 `SECURITY DEFINER` 和固定 `search_path`，但内部强制限制为公开、已发布且无 owner 的菜谱。
- 为标题、描述和食材名称添加 `pg_trgm` GIN 索引。

菜谱图片由 `recipe-image` Edge Function 代理。函数只允许 `*.douguo.net`，限制最多三次重定向、`image/*` 内容类型和 `10MB` 最大体积。

`202611130002_clean_recipe_titles.sql` 定义统一的菜名清洗函数，移除常见营销前缀、创作者前缀、括号说明、冒号前修饰、话题标签和宣传后缀，并更新现有中文菜谱标题。后续 CSV 导入器使用相同规则。

`202611140001_profile_personalization.sql` 为 `profiles` 增加 `avatar_url`、`taste_preferences`、`dietary_restrictions` 和 `fat_loss_mode`，并将默认用户名调整为完整邮箱。

## 手机微信登录

`wechat-oauth` 支持 `mobile_start` 和 `mobile_complete` 两个动作：

1. `mobile_start` 返回公开 AppID 和带过期时间的 HMAC state。
2. Android `WechatAuthPlugin` 使用微信 OpenSDK 唤起授权。
3. `WXEntryActivity` 接收授权 code 和 state。
4. `mobile_complete` 校验 state、交换微信 access token，并返回 Supabase magic-link token hash。
5. 客户端调用 `verifyOtp` 建立登录会话。

`WECHAT_APP_SECRET` 只配置在 Supabase Edge Function 环境中。微信开放平台需要登记包名 `com.cookcook.app` 与构建签名的摘要。
