resource "cloudflare_zone" "main" {
  account = {
    id = var.cloudflare_account_id
  }
  name = var.zone_name
  type = "full"
}

resource "cloudflare_zone_setting" "ssl" {
  zone_id    = cloudflare_zone.main.id
  setting_id = "ssl"
  value      = "strict"
}

resource "cloudflare_zone_setting" "always_use_https" {
  zone_id    = cloudflare_zone.main.id
  setting_id = "always_use_https"
  value      = "on"
}

resource "cloudflare_zone_setting" "min_tls_version" {
  zone_id    = cloudflare_zone.main.id
  setting_id = "min_tls_version"
  value      = "1.2"
}

resource "cloudflare_zone_setting" "tls_1_3" {
  zone_id    = cloudflare_zone.main.id
  setting_id = "tls_1_3"
  value      = "on"
}

resource "cloudflare_zone_setting" "http3" {
  zone_id    = cloudflare_zone.main.id
  setting_id = "http3"
  value      = "on"
}

resource "cloudflare_zone_setting" "brotli" {
  zone_id    = cloudflare_zone.main.id
  setting_id = "brotli"
  value      = "on"
}

resource "cloudflare_zone_setting" "early_hints" {
  zone_id    = cloudflare_zone.main.id
  setting_id = "early_hints"
  value      = "on"
}

resource "cloudflare_zone_setting" "zero_rtt" {
  zone_id    = cloudflare_zone.main.id
  setting_id = "0rtt"
  value      = "on"
}

resource "cloudflare_zone_setting" "security_header" {
  zone_id    = cloudflare_zone.main.id
  setting_id = "security_header"
  value = {
    strict_transport_security = {
      enabled            = true
      max_age            = 15552000
      include_subdomains = true
      preload            = false
      nosniff            = true
    }
  }
}
