# GitHub Actions Docker Validation — Complete Guide

## What this does

The workflow `.github/workflows/docker-validation.yml` runs on a free GitHub Ubuntu runner.
It builds your production Docker image, starts the full stack (PostgreSQL + Next.js + Caddy),
runs health checks, functional tests, backup encryption tests, and captures resource metrics.
**It never connects to your production database and never deploys to AWS.**

---

## Part 1 — Repository Safety Audit

Before pushing, verify these are excluded from git:

```
# Check nothing sensitive is tracked
git status --short
git ls-files | grep -E '\.env$|\.env\.|\.db$|storage/|backups'
```

The `.gitignore` already excludes:
- `.env` and all `.env.*` variants (keeps `.env.example` and `.env.production.example`)
- `*.db`, `*.db-journal` (SQLite dev database)
- `storage/` (uploaded customer files)
- `backups*/`, `deploy/artifacts/` (encrypted backup files)
- `*.tar`, `*.tar.gz`, `*.gcm`, `*.enc` (archives and encrypted files)
- `node_modules/`, `.next/` (build artefacts)

If `git ls-files` lists any of the above, remove them:

```bash
git rm --cached path/to/sensitive-file
git commit -m "Remove accidentally tracked sensitive file"
```

**Keep the repository private** — GitHub Settings → General → Danger Zone → Change visibility → Private.

---

## Part 2 — Push to a Private GitHub Repository

### Step 1 — Create the repository on GitHub

1. Go to [https://github.com/new](https://github.com/new)
2. Name it (e.g. `nextstoprussia`)
3. Set visibility to **Private**
4. Do **not** add a README or .gitignore (you already have them)
5. Click **Create repository**

### Step 2 — Set the remote on your local machine

Open PowerShell in your project folder:

```powershell
cd C:\Users\Administrator\.gemini\antigravity\scratch\nextstoprussia

# If this is a fresh git init:
git init
git add .
git commit -m "Initial commit"

# Point to your new private GitHub repo (replace YOUR_USERNAME):
git remote add origin https://github.com/YOUR_USERNAME/nextstoprussia.git

# Or if remote already exists:
git remote set-url origin https://github.com/YOUR_USERNAME/nextstoprussia.git
```

### Step 3 — Push

```powershell
git push -u origin main
# If your branch is named master:
git push -u origin master
```

GitHub will ask for your username and password.
Use a **Personal Access Token** (PAT) as the password — not your GitHub account password.

**To create a PAT:**
GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token
Scope: check **repo** (full control of private repositories)
Copy the token — you will not see it again.

---

## Part 3 — Trigger the Workflow Manually

1. Go to your repository on GitHub
2. Click the **Actions** tab
3. Click **Docker Stack Validation** in the left sidebar
4. Click **Run workflow** (top right of the workflow list)
5. Leave `skip_functional_tests` as `false` for a full run
6. Click the green **Run workflow** button

The workflow will appear in the list. Click it to watch live logs.

**Automatic trigger:**
The workflow also runs automatically whenever you push a commit that changes:
`Dockerfile`, `docker-compose.yml`, `Caddyfile`, `.dockerignore`, `deploy/**`,
`prisma/schema.postgresql.prisma`, or the workflow file itself.

---

## Part 4 — Reading the Results

### Passed run

All steps show a green tick. Download the **docker-validation-report** artifact from the
run summary page — it contains container memory stats, image size, build duration,
and a comparison note about AWS t3.micro headroom.

### Failed run

Red steps show which check failed. The run uploads **container-logs** as an artifact
(available for 7 days). Download it and open `all-services.log` to read the full output.

---

## Part 5 — Troubleshooting

### "POSTGRES_PASSWORD is required" error

The CI `.env` is written by the workflow step "Write CI .env file".
If you see this, check that step ran without error. The variable must not be empty.

### App never becomes healthy (Step 11 times out)

Check the **container-logs** artifact, specifically `app.log`.
Common causes:
- Prisma `db push` failed — usually a schema syntax error.
  Check `prisma/schema.postgresql.prisma` for recent changes.
- Next.js build cache issue — the Dockerfile uses `--max-old-space-size=1024` to prevent OOM.
  If the GitHub runner runs out of memory during build, this will appear in `app.log`.

### "Tampered backup was accepted" failure

This means the AES-256-GCM authentication in `deploy/crypto-backup.mjs` did not reject
a modified file. This should never happen with the current code. If it does, do not use
backup encryption until the issue is investigated.

### Caddy returns 502 or 504

The app container is not ready when Caddy first tries to proxy it.
The workflow waits up to 6 minutes for the app health check; if the app is still starting
after 6 minutes, check `app.log` for OOM kills or Node.js startup errors.

### "git push" asks for a password but PAT is not accepted

GitHub no longer accepts account passwords for HTTPS. Use a Personal Access Token.
See Part 2, Step 2 above for how to create one.

### Workflow does not appear under Actions tab

The workflow file must be on the **default branch** (usually `main` or `master`) for
the manual trigger to appear. Push the `.github/` folder to the default branch first.

---

## Part 6 — Cost

This workflow uses only **free GitHub-hosted Ubuntu runners**.
GitHub Free provides **2,000 minutes per month** of Actions time for private repositories.
A full run takes roughly 15–25 minutes depending on build cache.
No paid marketplace actions, no external registries, no AWS spend.

---

## Part 7 — What is NOT tested here

| Item | Why not tested in CI | Where to test |
|---|---|---|
| Let's Encrypt TLS | Needs a real domain and public IP | Your VPS after DNS is pointed |
| Production database data | Never connect CI to production | Your VPS only |
| Email delivery (SMTP) | SMTP disabled in CI | Your VPS with real SMTP credentials |
| AWS t3.micro RAM pressure | CI runner has ~7 GiB RAM | Your VPS with `deploy/validate-docker-stack.sh` |
| Actual file uploads (UI) | Requires browser session | Manual test on your VPS |
