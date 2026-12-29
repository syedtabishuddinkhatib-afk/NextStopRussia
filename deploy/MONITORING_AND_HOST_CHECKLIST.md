# Host Resource Monitoring & Target Hardware Verification Guide

> **Important Distinction:** GitHub Actions runs on a multi-core Ubuntu runner with far more host RAM and disk I/O than a `1 GiB` AWS `t3.micro`. GitHub Actions verifies **Docker image integrity, migrations, container caps, functionality, persistence, and backup encryption** — it does **not** prove production readiness on actual `t3.micro` hardware.

---

## 1. Automated Zero-Cost Monitoring Scripts

Both scripts require zero paid monitoring agents or cloud services:

- **`deploy/health-monitor.sh`** — checks memory, swap, CPU load, root disk %, Docker container state/`RestartCount`/`OOMKilled`, PostgreSQL health/connections/size, and direct `app` HTTP status + latency.
- **`deploy/check-disk.sh`** — focused disk warning + `docker system df`.

### Recommended Crontab (Ubuntu VPS)
```cron
# Every 15 minutes: full host & stack health check
*/15 * * * * cd /home/ubuntu/nextstoprussia && ./deploy/health-monitor.sh >> /var/log/nsr-health.log 2>&1

# Every 6 hours: disk check
0 */6 * * * cd /home/ubuntu/nextstoprussia && ./deploy/check-disk.sh >> /var/log/nsr-disk.log 2>&1

# Daily off-peak encrypted backup (pull to Windows afterward!)
0 3 * * * cd /home/ubuntu/nextstoprussia && ./deploy/backup.sh ./backups >> /var/log/nsr-backup.log 2>&1
```

Configure thresholds via environment variables: `DISK_WARN_PCT=75`, `MEM_AVAIL_MIN_MB=80`, `SWAP_WARN_PCT=50`, `MAX_RESTARTS=0`.

---

## 2. Metrics & Warning Thresholds to Watch on Target Hardware

| Metric | Command | Healthy Target | Action When Breached |
| :--- | :--- | :--- | :--- |
| Memory available | `free -m` | `> 150 MiB` idle, `> 80 MiB` under load | Review `docker stats`, reduce concurrent admin uploads |
| Swap usage | `swapon --show; free -m` | `< 20%` steady state (`< 400 MiB`) | Sustained `> 50%` means 1 GiB RAM is undersized — plan vertical upgrade |
| CPU load & credits | `uptime` / `/proc/loadavg` | `1m load < 1.5` | Heavy Sharp uploads / bots drain `t3.micro` burst credits; throttle or upgrade |
| Root disk | `df -h /` | `< 75%` used (`> 6 GB` free) | Pull backups off-server, review `KEEP_BACKUPS`, delete unused media |
| Container restarts & OOM | `docker inspect` / `health-monitor.sh` | `RestartCount=0`, `OOMKilled=false` | Inspect `docker compose logs app postgres` immediately |
| PostgreSQL health | `pg_isready` + `pg_stat_activity` | Healthy, `< 15 / 25` active connections | Check for slow queries or leaked connections |
| App response time | `curl -w "%{time_total}\n"` | `< 0.5s` cached/simple, `< 2.0s` SSR DB pages | Check CPU credit balance, swap thrashing, and DB indexes |

---

## 3. GitHub Runner Results vs Actual EC2 `t3.micro` Measurements

| Aspect | GitHub Actions Runner (`ubuntu-latest`) | Actual AWS EC2 `t3.micro` (ap-south-1) |
| :--- | :--- | :--- |
| Host RAM | Multi-GB (much higher than `1 GiB`) | `~960 MiB` usable + `2 GB` swap |
| CPU | Full dedicated runner vCPUs (no burst credits) | 2 burstable vCPUs with CPU credit balance |
| Disk I/O | Fast ephemeral SSD | `25 GB gp3` baseline IOPS/throughput |
| Container limits | Enforced (`420m`/`192m`/`64m`, total `676 MiB`) | Enforced (`420m`/`192m`/`64m`, total `676 MiB`) |
| Purpose | CI validation of build, migrations, APIs, backups | **Final mandatory production-readiness gate** |

Before launching live customer traffic on any `1 GiB` VPS, run real browsing, Admin login, a 1600×1200 photo upload, enquiry submissions, `deploy/backup.sh`, and `deploy/health-monitor.sh` **directly on that target VM** and record actual `free -m`, `swapon --show`, `docker stats`, and response latencies.
