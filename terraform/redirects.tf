# Phase 2: 301 redirect from www.iwakero.com to https://iwakero.com preserving path and query string.
resource "cloudflare_ruleset" "www_to_apex_redirect" {
  count = var.cutover_to_pages ? 1 : 0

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
