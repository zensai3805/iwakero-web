moved {
  from = cloudflare_ruleset.www_to_apex_redirect[0]
  to   = cloudflare_ruleset.www_to_apex_redirect
}

# 301 redirect from www.iwakero.com to https://iwakero.com preserving path and query string.
resource "cloudflare_ruleset" "www_to_apex_redirect" {
  zone_id     = cloudflare_zone.main.id
  name        = "www-to-apex-redirect"
  description = "Redirect www.${var.zone_name} to https://${var.zone_name} (301)"
  kind        = "zone"
  phase       = "http_request_dynamic_redirect"

  rules = [
    {
      ref         = "redirect_www_to_apex"
      description = "301 redirect www.${var.zone_name} to https://${var.zone_name}"
      enabled     = true
      expression  = "(http.host eq \"www.${var.zone_name}\")"
      action      = "redirect"

      action_parameters = {
        from_value = {
          status_code           = 301
          preserve_query_string = true
          target_url = {
            expression = "concat(\"https://${var.zone_name}\", http.request.uri.path)"
          }
        }
      }
    }
  ]
}

# Account-level Bulk Redirects: redirect direct access to <project>.pages.dev to https://iwakero.com (301).
# include_subdomains = false keeps PR preview URLs (<branch>.iwakero-web.pages.dev) accessible.
resource "cloudflare_list" "pages_redirects" {
  account_id  = var.cloudflare_account_id
  name        = "iwakero_pages_redirects"
  kind        = "redirect"
  description = "Redirect ${var.pages_project_name}.pages.dev to https://${var.zone_name}"
}

resource "cloudflare_list_item" "pages_dev_to_apex" {
  account_id = var.cloudflare_account_id
  list_id    = cloudflare_list.pages_redirects.id
  comment    = "301 redirect ${var.pages_project_name}.pages.dev to https://${var.zone_name}"

  redirect = {
    source_url            = "${cloudflare_pages_project.site.subdomain}/"
    target_url            = "https://${var.zone_name}/"
    status_code           = 301
    preserve_query_string = true
    subpath_matching      = true
    preserve_path_suffix  = true
    include_subdomains    = false
  }
}

resource "cloudflare_ruleset" "bulk_redirects" {
  account_id  = var.cloudflare_account_id
  name        = "iwakero-bulk-redirects"
  description = "Apply Bulk Redirects list for Pages default domain"
  kind        = "root"
  phase       = "http_request_redirect"

  rules = [
    {
      ref         = "pages_dev_to_apex"
      description = "Redirect ${var.pages_project_name}.pages.dev to https://${var.zone_name}"
      enabled     = true
      expression  = format("http.request.full_uri in $%s", cloudflare_list.pages_redirects.name)
      action      = "redirect"

      action_parameters = {
        from_list = {
          name = cloudflare_list.pages_redirects.name
          key  = "http.request.full_uri"
        }
      }
    }
  ]
}
