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

variable "legacy_gcp_lb_ip" {
  description = "Current GCP Global External Load Balancer IP used during Phase 1 DNS migration."
  type        = string
  default     = ""

  validation {
    condition     = var.cutover_to_pages || length(var.legacy_gcp_lb_ip) > 0
    error_message = "legacy_gcp_lb_ip must be set in terraform.tfvars while cutover_to_pages is false."
  }
}

variable "cutover_to_pages" {
  description = "Migration phase flag. false = Phase 1 (DNS points to legacy GCP LB for zero-downtime NS cutover). true = Phase 2 (DNS points to Cloudflare Pages + www 301 redirect)."
  type        = bool
  default     = false
}
