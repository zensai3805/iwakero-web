# Protect https://iwakero.com/admin with Cloudflare Zero Trust Access.
# Login methods (e.g. One-time PIN, Google) enabled in Zero Trust Settings are automatically offered.
resource "cloudflare_zero_trust_access_policy" "admin_allow_owner" {
  account_id = var.cloudflare_account_id
  name       = "iwakero-admin-allow-owner"
  decision   = "allow"

  include = [
    {
      email = {
        email = var.admin_allowed_email
      }
    }
  ]
}

resource "cloudflare_zero_trust_access_application" "admin" {
  account_id       = var.cloudflare_account_id
  name             = "iwakero.com Admin"
  domain           = "${var.zone_name}/admin"
  type             = "self_hosted"
  session_duration = "24h"

  policies = [
    {
      id         = cloudflare_zero_trust_access_policy.admin_allow_owner.id
      precedence = 1
    }
  ]
}
