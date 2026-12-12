# Apex record (iwakero.com):
# - Phase 1 (cutover_to_pages = false): A record -> legacy GCP LB IP (DNS only)
# - Phase 2 (cutover_to_pages = true) : CNAME -> Cloudflare Pages subdomain (Proxied, CNAME Flattening)
resource "cloudflare_dns_record" "apex" {
  zone_id = cloudflare_zone.main.id
  name    = var.zone_name
  type    = var.cutover_to_pages ? "CNAME" : "A"
  content = var.cutover_to_pages ? cloudflare_pages_project.site.subdomain : var.legacy_gcp_lb_ip
  ttl     = var.cutover_to_pages ? 1 : 60
  proxied = var.cutover_to_pages
  comment = var.cutover_to_pages ? "Managed by Terraform: Cloudflare Pages apex" : "Managed by Terraform: Phase 1 legacy GCP LB"
}

# www record (www.iwakero.com):
# - Phase 1 (cutover_to_pages = false): CNAME -> iwakero.com (DNS only, matches Cloud DNS)
# - Phase 2 (cutover_to_pages = true) : CNAME -> Cloudflare Pages subdomain (Proxied; redirected to apex via 301 Redirect Rule)
resource "cloudflare_dns_record" "www" {
  zone_id = cloudflare_zone.main.id
  name    = "www.${var.zone_name}"
  type    = "CNAME"
  content = var.cutover_to_pages ? cloudflare_pages_project.site.subdomain : var.zone_name
  ttl     = var.cutover_to_pages ? 1 : 300
  proxied = var.cutover_to_pages
  comment = var.cutover_to_pages ? "Managed by Terraform: 301 redirect to apex" : "Managed by Terraform: Phase 1 legacy CNAME"
}
