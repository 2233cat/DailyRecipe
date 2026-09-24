param(
  [string]$Key
)

$secureKey = $null
if (-not $Key) {
  $secureKey = Read-Host "请输入 DeepSeek API_KEY（输入不会回显）" -AsSecureString
  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
  try {
    $Key = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  } finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
  }
}

if ([string]::IsNullOrWhiteSpace($Key)) {
  throw "API_KEY 不能为空。"
}

[Environment]::SetEnvironmentVariable("API_KEY", $Key, "User")
$env:API_KEY = $Key
Write-Host "API_KEY 已保存到 Windows 用户环境变量。"