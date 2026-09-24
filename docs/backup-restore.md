# Backup and Restore Drill

## Backup

```powershell
docker exec supabase_db_cookcook pg_dump -U postgres -d postgres -Fc -f /tmp/cookcook.dump
docker cp supabase_db_cookcook:/tmp/cookcook.dump .\artifacts\cookcook.dump
```

## Restore into a disposable database

```powershell
docker cp .\artifacts\cookcook.dump supabase_db_cookcook:/tmp/cookcook.dump
docker exec supabase_db_cookcook createdb -U postgres cookcook_restore
docker exec supabase_db_cookcook pg_restore -U postgres -d cookcook_restore /tmp/cookcook.dump
```

Verify users, recipes, pantry lots, reminder jobs and notifications. Delete the disposable database after the drill.
