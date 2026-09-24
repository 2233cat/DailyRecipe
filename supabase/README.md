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
