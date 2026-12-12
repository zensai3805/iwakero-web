resource "cloudflare_dns_record" "apex" {
  zone_id = cloudflare_zone.main.id
  name    = var.zone_name
  type    = "CNAME"
  content = cloudflare_pages_project.site.subdomain
  ttl     = 1
  proxied = true
  comment = "Managed by Terraform: Cloudflare Pages apex"
}

resource "cloudflare_dns_record" "www" {
  zone_id = cloudflare_zone.main.id
  name    = "www.${var.zone_name}"
  type    = "CNAME"
  content = cloudflare_pages_project.site.subdomain
  ttl     = 1
  proxied = true
  comment = "Managed by Terraform: 301 redirect to apex"
}
