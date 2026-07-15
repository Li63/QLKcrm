param([Parameter(Mandatory=$true)][string]$DatabaseUrl, [Parameter(Mandatory=$true)][string]$BackupPath)
if (-not (Test-Path -LiteralPath $BackupPath)) { throw "Backup file not found: $BackupPath" }
pg_restore --clean --if-exists --no-owner --dbname=$DatabaseUrl $BackupPath
Write-Output "Restore completed from: $BackupPath"
