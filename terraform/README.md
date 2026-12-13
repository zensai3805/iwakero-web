# Terraform for iwakero-web (Cloudflare DNS + Cloudflare Pages)

## Versions & Security Pinning
- Terraform CLI: `= 1.17.3` (2026-12-02 release, SHA256-verified binary, no auto-upgrade)
- Provider: `cloudflare/cloudflare = 5.30.0` (locked in `.terraform.lock.hcl`)
- Remote State: Cloudflare R2 (`backend "s3"`, no HCP Terraform)

## Required Environment Variables
```bash
export CLOUDFLARE_API_TOKEN="<terraform-cloudflare-api-token>"
export AWS_ACCESS_KEY_ID="<r2-access-key-id>"
export AWS_SECRET_ACCESS_KEY="<r2-secret-access-key>"
```

## Setup
1. Copy templates (both files are gitignored):
   ```bash
   cp terraform/backend.hcl.example terraform/backend.hcl
   cp terraform/terraform.tfvars.example terraform/terraform.tfvars
   ```
2. Edit `terraform/backend.hcl` and `terraform/terraform.tfvars` with your Cloudflare Account ID and R2 bucket name.
3. Initialize (do NOT use `-upgrade`):
   ```bash
   terraform -chdir=terraform init -backend-config=backend.hcl
   ```
4. Review plan before applying:
   ```bash
   terraform -chdir=terraform plan
   ```

## Managed Resources
- Cloudflare Zone (`iwakero.com`) and Free-tier TLS/performance settings (`strict`, `always_use_https`, TLS 1.2/1.3, HTTP/3, Brotli, Early Hints, 0-RTT, HSTS)
- DNS records (`iwakero.com` and `www.iwakero.com` proxied CNAME to Cloudflare Pages)
- Cloudflare Pages project (`iwakero-web`) and custom domain (`iwakero.com`)
- Zone Single Redirect (`www.iwakero.com` -> `https://iwakero.com`, 301)
- Account Bulk Redirects (`iwakero-web.pages.dev` -> `https://iwakero.com`, 301; PR previews kept active)
- Cloudflare Zero Trust Access (`iwakero.com/admin` restricted to `admin_allowed_email`)

## GitHub Actions Least-Privilege Secrets
- **Repository secrets** (used on PR `plan`):
  - `TF_CLOUDFLARE_PLAN_TOKEN` (Read-only Cloudflare token for `plan`)
  - `CLOUDFLARE_ACCOUNT_ID`, `TF_ADMIN_ALLOWED_EMAIL`, `TF_R2_BUCKET`, `TF_R2_ACCESS_KEY_ID`, `TF_R2_SECRET_ACCESS_KEY`
- **`production` Environment secrets** (protected by Required Reviewers; used on `apply` only):
  - `TF_CLOUDFLARE_APPLY_TOKEN` (Write-capable Cloudflare token for `apply`)
