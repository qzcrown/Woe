# Security policy

## Reporting a vulnerability

Do not open a public issue for a suspected security vulnerability. Contact the maintainer privately through the contact method shown on the GitHub profile, and include:

- affected version or commit
- a short impact description
- reproducible steps or a minimal proof of concept
- logs with tokens, secrets, private URLs, and message content removed

Please allow reasonable time for investigation before public disclosure.

## Deployment security reminders

- Keep `DEFAULT_ADMIN_PASSWORD` and `PLUGIN_SECRET_MASTER_KEY` out of Git and logs.
- Retain the plugin master key and version across upgrades.
- Use HTTPS receiver URLs unless you have explicitly reviewed the private-network policy.
- Treat job snapshots, backups, and logs as potentially sensitive.
- Use strong, unique everyday administrator credentials after `/setup`.

Security guidance in this file is informational; review your Cloudflare account, bindings, access controls, and backup policy before production use.