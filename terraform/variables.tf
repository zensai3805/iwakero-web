variable "cloudflare_account_id" {
  description = "Cloudflare Account ID."
  type        = string
}

variable "zone_name" {
  description = "Apex domain name managed in Cloudflare DNS."
  type        = string
  default     = "iwakero.com"
}

variable "pages_project_name" {
  description = "Cloudflare Pages project name (serves <name>.pages.dev)."
  type        = string
  default     = "iwakero-web"
}

variable "pages_production_branch" {
  description = "Production branch name for Cloudflare Pages."
  type        = string
  default     = "master"
}

variable "admin_allowed_email" {
  description = "Email address allowed to access https://<zone_name>/admin via Cloudflare Access."
  type        = string
  sensitive   = true
}
