output "zone_id" {
  description = "Cloudflare Zone ID for iwakero.com."
  value       = cloudflare_zone.main.id
}

output "zone_status" {
  description = "Cloudflare Zone status (pending until registrar NS is updated to Cloudflare)."
  value       = cloudflare_zone.main.status
}

output "name_servers" {
  description = "Cloudflare authoritative nameservers to configure at Squarespace Domains."
  value       = cloudflare_zone.main.name_servers
}

output "pages_project_name" {
  description = "Cloudflare Pages project name."
  value       = cloudflare_pages_project.site.name
}

output "pages_subdomain" {
  description = "Default Cloudflare Pages subdomain for pre-cutover verification."
  value       = cloudflare_pages_project.site.subdomain
}

output "cutover_phase" {
  description = "Current migration phase."
  value       = var.cutover_to_pages ? "phase2-cloudflare-pages" : "phase1-legacy-gcp-lb"
}
