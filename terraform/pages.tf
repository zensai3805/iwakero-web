# Direct Upload Cloudflare Pages project (deployed from GitHub Actions via Wrangler).
resource "cloudflare_pages_project" "site" {
  account_id        = var.cloudflare_account_id
  name              = var.pages_project_name
  production_branch = var.pages_production_branch
}

# Attach apex custom domain in Phase 2 after Cloudflare Zone is Active.
# www.<zone_name> is redirected to https://<zone_name> at the Cloudflare edge via redirects.tf.
resource "cloudflare_pages_domain" "apex" {
  count = var.cutover_to_pages ? 1 : 0

  account_id   = var.cloudflare_account_id
  project_name = cloudflare_pages_project.site.name
  name         = var.zone_name
}
