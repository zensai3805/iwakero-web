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
2. Edit `terraform/backend.hcl` and `terraform/terraform.tfvars` with your Cloudflare Account ID.
3. Initialize (do NOT use `-upgrade`):
   ```bash
   terraform -chdir=terraform init -backend-config=backend.hcl
   ```
4. Review plan before applying:
   ```bash
   terraform -chdir=terraform plan
   ```

## Two-Phase Zero-Downtime Cutover
1. **Phase 1 (`cutover_to_pages = false`)**:
   - Creates Cloudflare Zone (`iwakero.com`), Cloudflare Pages project (`iwakero-web`), and DNS records pointing to the legacy GCP LB (`legacy_gcp_lb_ip`, DNS only).
   - Deploy a test build to `iwakero-web.pages.dev` and verify site rendering.
   - Update nameservers at Squarespace Domains to the `name_servers` output and wait until `zone_status` becomes `active`.
2. **Phase 2 (`cutover_to_pages = true`)**:
   - Set `cutover_to_pages = true` in `terraform/terraform.tfvars`, run `terraform plan`, and apply.
   - Switches `iwakero.com` and `www.iwakero.com` to Cloudflare Pages (Proxied), attaches `iwakero.com` as a Pages custom domain, and enables the 301 redirect from `www.iwakero.com` to `https://iwakero.com`.
