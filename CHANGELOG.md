# Changelog

## v1.3.8

This entry summarizes the v1.3.8 source release. Publish a GitHub Release after verifying the deployment on the target Cloudflare account.

### Highlights

- Isolated built-in plugin packages with package-local manifests, assets, locales, tests, and resource fragments.
- Generated plugin catalogs and Wrangler configuration from the actual package set.
- Added Plugin Jobs queue handling, retryable claimed jobs, and cleanup for unavailable modules.
- Reworked deployment configuration around `resources.json`, `wrangler.resources.json`, and generated configuration.
- Added Workers logs and Traces observability declarations.
- Added the QUOTA_KV core binding and clearer deployment/upgrade/rollback guidance.
- Refreshed the Web UI with the ink-teal identity, elevation indicator, role-aware plugin states, and mobile navigation.
- Added tiered test commands and plugin package mapping.

### Verification

- Backend, frontend, type, i18n, migration-index, Worker dry-run, plugin, and source/build-artifact checks passed during release preparation.
- Real cloud deployment and manual browser acceptance must still be verified for each operator's account and resources.

## v1.3.9

This entry summarizes the v1.3.9 source release.

### Highlights

- Reworked the Web UI with the Paper Dispatch design system: token-driven theming, refreshed dark mode, and accessibility improvements.
- Kept the gotify-compatible API surface unchanged; no migrations were introduced in this release.

## v1.3.10

This entry summarizes the v1.3.10 source release.

### Highlights

- Added the gotify-compatible `/mcp` endpoint (Model Context Protocol, streamable HTTP in stateless JSON mode) exposing a single `send_message` tool that creates messages through the same pipeline as `POST /message`.
- Application-token-only access matching gotify's `RequireApplicationToken` semantics; enabled by default, mounted at the root path only.

## Unreleased

- Improve the Core/minimal deployment path.
- Add a public demo or reproducible preview environment.
- Expand the Gotify client compatibility matrix.