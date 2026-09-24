param(
  [string]$Database = "cookcook",
  [string]$Output = "$PSScriptRoot\..\artifacts\cookcook.dump"
)

$container = "supabase_db_$Database"
$outputPath = [IO.Path]::GetFullPath($Output)
[IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($outputPath)) | Out-Null

docker exec $container pg_dump -U postgres -d postgres -Fc -f /tmp/cookcook.dump
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed" }
docker cp "${container}:/tmp/cookcook.dump" $outputPath
if ($LASTEXITCODE -ne 0) { throw "docker cp failed" }

Write-Host "Backup written to $outputPath"