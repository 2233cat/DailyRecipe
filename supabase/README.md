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
