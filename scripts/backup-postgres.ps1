param([Parameter(Mandatory=$true)][string]$DatabaseUrl, [string]$OutputPath = "backups/crm-$(Get-Date -Format yyyyMMdd-HHmmss).dump")
$directory = Split-Path -Parent $OutputPath
if ($directory) { New-Item -ItemType Directory -Force -Path $directory | Out-Null }
pg_dump --format=custom --no-owner --file=$OutputPath $DatabaseUrl
Write-Output "Backup created: $OutputPath"
