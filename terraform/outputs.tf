output "zone_id" {
  description = "Cloudflare Zone ID for iwakero.com."
  value       = cloudflare_zone.main.id
}

output "zone_status" {
  description = "Cloudflare Zone status."
  value       = cloudflare_zone.main.status
}

output "name_servers" {
  description = "Cloudflare authoritative nameservers."
  value       = cloudflare_zone.main.name_servers
}

output "pages_project_name" {
  description = "Cloudflare Pages project name."
  value       = cloudflare_pages_project.site.name
}

output "pages_subdomain" {
  description = "Default Cloudflare Pages subdomain."
  value       = cloudflare_pages_project.site.subdomain
}
