#!/usr/bin/env bash
# ==============================================================================
# Portable VPS Bootstrap Script (Ubuntu 22.04 / 24.04 — AWS EC2, GCP, Azure, Hostinger)
# Run manually on the VPS AFTER reviewing. Creates ZERO cloud resources.
# ==============================================================================
set -euo pipefail

echo "[1/4] Updating system packages..."
sudo apt-get update -y
sudo apt-get install -y ca-certificates curl gnupg ufw

echo "[2/4] Ensuring 2 GB swapfile exists (essential for 1 GiB RAM Free Tier VMs)..."
if ! swapon --show | grep -q '/swapfile'; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
  echo "Swapfile enabled."
else
  echo "Swapfile already active."
fi

echo "[3/4] Installing Docker Engine & Docker Compose plugin..."
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

echo "[4/4] Configuring UFW firewall (SSH 22, HTTP 80, HTTPS 443 only)..."
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

echo "Done! Log out and back in so docker group membership applies, then run:"
echo "  cp .env.production.example .env && chmod 600 .env && nano .env"
echo "  ./deploy/deploy-on-ec2.sh deploy/artifacts/nextstoprussia-app-TAG.tar.gz"
echo "  docker compose exec app node /app/prisma/seed.cjs   # First-time setup only"
