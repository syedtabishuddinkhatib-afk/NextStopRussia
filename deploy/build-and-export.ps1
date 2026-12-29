param(
  [string]$Tag = (Get-Date -Format "yyyyMMdd-HHmm"),
  [string]$ImageName = "nextstoprussia-app",
  [string]$OutDir = ".\deploy\artifacts"
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Write-Error "Docker Desktop / Docker Engine CLI is not installed on this Windows machine. Install Docker Desktop (or run this build in GitHub Actions / WSL2 Docker) before exporting."
  exit 1
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$fullTag = "${ImageName}:${Tag}"
$latestTag = "${ImageName}:latest"
$tarPath = Join-Path $OutDir "${ImageName}-${Tag}.tar"
$gzPath = "${tarPath}.gz"
$shaPath = "${gzPath}.sha256"

Write-Host "[1/4] Building production Docker image for linux/amd64: $fullTag"
docker build --platform linux/amd64 -t $fullTag -t $latestTag .

Write-Host "[2/4] Saving Docker image archive: $tarPath"
docker save -o $tarPath $fullTag $latestTag

Write-Host "[3/4] Compressing archive with gzip (via Python or tar if available)..."
if (Get-Command gzip -ErrorAction SilentlyContinue) {
  gzip -f $tarPath
} elseif (Get-Command python -ErrorAction SilentlyContinue) {
  python -c "import gzip, shutil, os; src=r'$tarPath'; dst=r'$gzPath'; s=open(src,'rb'); d=gzip.open(dst,'wb',compresslevel=6); shutil.copyfileobj(s,d); s.close(); d.close(); os.remove(src)"
} else {
  Write-Warning "gzip/python not found; leaving uncompressed .tar"
  $gzPath = $tarPath
}

Write-Host "[4/4] Computing SHA-256 checksum..."
$hash = (Get-FileHash -Algorithm SHA256 $gzPath).Hash.ToLower()
"$hash  $(Split-Path $gzPath -Leaf)" | Set-Content -Encoding ascii -NoNewline $shaPath

Write-Host "`nREADY TO TRANSFER (no paid container registry needed):"
Write-Host "  Archive : $gzPath"
Write-Host "  Checksum: $shaPath ($hash)"
Write-Host "`nExample transfer & deploy commands (replace USER and EC2_IP):"
Write-Host "  scp -i YOUR_KEY.pem `"$gzPath`" `"$shaPath`" ubuntu@YOUR_EC2_IP:~/nextstoprussia/deploy/artifacts/"
Write-Host "  ssh -i YOUR_KEY.pem ubuntu@YOUR_EC2_IP `"cd ~/nextstoprussia && ./deploy/deploy-on-ec2.sh deploy/artifacts/$(Split-Path $gzPath -Leaf)`""
