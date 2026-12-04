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

## Unreleased

- Improve the Core/minimal deployment path.
- Add a public demo or reproducible preview environment.
- Expand the Gotify client compatibility matrix.