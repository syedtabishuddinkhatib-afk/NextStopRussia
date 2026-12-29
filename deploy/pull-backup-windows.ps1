param(
  [Parameter(Mandatory = $true)][string]$ServerHost,
  [Parameter(Mandatory = $true)][string]$KeyPath,
  [string]$RemoteUser = "ubuntu",
  [string]$RemoteBackupDir = "~/nextstoprussia/backups",
  [string]$LocalBackupDir = ".\backups-offsite"
)

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $LocalBackupDir | Out-Null

Write-Host "Downloading encrypted backups from ${RemoteUser}@${ServerHost}:${RemoteBackupDir} ..."
scp -i $KeyPath "${RemoteUser}@${ServerHost}:${RemoteBackupDir}/*" $LocalBackupDir

Write-Host "`nVerifying SHA-256 checksums locally..."
$manifests = Get-ChildItem -Path $LocalBackupDir -Filter "backup-*.sha256"
foreach ($m in $manifests) {
  Get-Content $m.FullName | ForEach-Object {
    if ($_ -match '^([a-f0-9]{64})\s+(.+)$') {
      $expected = $Matches[1].ToLower()
      $file = Join-Path $LocalBackupDir $Matches[2]
      if (Test-Path $file) {
        $actual = (Get-FileHash -Algorithm SHA256 $file).Hash.ToLower()
        if ($actual -eq $expected) {
          Write-Host "  OK: $($Matches[2])"
        } else {
          Write-Error "CHECKSUM MISMATCH: $($Matches[2])"
        }
      }
    }
  }
}

Write-Host "`nOff-server encrypted backups saved to: $LocalBackupDir"
Write-Host "Keep your BACKUP_PASSPHRASE separately in a password manager (never inside the same folder)."
