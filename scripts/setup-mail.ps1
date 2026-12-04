$ErrorActionPreference = 'Stop'
$projectDir = Split-Path -Parent $PSScriptRoot
$configPath = Join-Path $projectDir '.env'
$secureCode = Read-Host '请输入 QQ 邮箱的 SMTP 授权码（输入隐藏，不是 QQ 密码）' -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureCode)
try {
  $smtpCode = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  if ($smtpCode -notmatch '^[a-zA-Z0-9]+$') { throw '授权码只能包含字母和数字，请重新核对。' }
  $configLines = if (Test-Path -LiteralPath $configPath) { @(Get-Content -LiteralPath $configPath) } else { @() }
  foreach ($defaultLine in @('SMTP_USER=1813600380@qq.com','SUBSCRIPTION_TO=1813600380@qq.com','SITE_URL=')) {
    $keyPrefix = $defaultLine.Split('=')[0] + '='
    if (-not ($configLines | Where-Object { $_.StartsWith($keyPrefix) })) { $configLines += $defaultLine }
  }
  $configLines = @($configLines | Where-Object { $_ -notmatch '^SMTP_PASS=' }) + ('SMTP_PASS=' + $smtpCode)
  [IO.File]::WriteAllLines($configPath, $configLines, [Text.UTF8Encoding]::new($false))
  Write-Host '授权码已保存到本机 .env。请重启本地服务，或在 Vercel 环境变量中单独配置。'
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
  $smtpCode = $null
  $configLines = $null
}
