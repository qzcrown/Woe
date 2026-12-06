# Gotify compatibility notes

Woe is designed to be a Gotify-compatible server implementation, but compatibility should be evaluated by behavior rather than by the label alone.

## Compatibility scope

Woe currently targets the **Gotify producer/client message path**, rather than being a drop-in implementation of every Gotify v3 administration endpoint or UI feature.

### Covered behavior

- Application and client token authentication
- `Bearer` and `X-Gotify-Key` request headers
- Message creation through the Gotify-compatible API
- Safe integer message priorities, including values above the Web UI's four display groups
- Client WebSocket streaming
- Multi-user/application/client management through Woe's API and Web UI
- Markdown, extras, Unicode, and long message payloads, subject to the verification checklist below
- Relative `paging.next` links for message pagination

### Not yet claimed as compatible

The following Gotify v3 features require separate verification or are outside Woe's current compatibility claim:

- OIDC configuration and external-client PKCE authorization
- `GOTIFY_LOCALAUTH_ENABLED` behavior
- Gotify's complete administration-session elevation model
- Gotify v3 client-token security actions and lifecycle semantics
- Gotify-specific administration UI, theme/settings pages, and plugin-management endpoints

These differences do not block the normal producer workflow, but they should be documented before presenting Woe as a complete Gotify v3 server replacement.

## Woe token visibility and lifecycle

Woe intentionally supports two token generations:

- **Enhanced tokens** (`gtfya.*` / `gtfyc.*`): the private credential is encrypted at rest. The public form is retained for identification and may be returned by the detail API. The private form is returned only when the token is created or rotated, and the UI masks it until the user explicitly reveals it.
- **Legacy tokens** (`A...` / `C...` and older stored values): plaintext compatibility is retained, so the existing legacy value continues to be returned in the protected detail view. This is deliberate backward compatibility, not the recommended format for new users.

For applications, list responses omit the token. For clients, list/detail responses use an empty token value. Detail responses are marked `private, no-store`. Application token rotation invalidates the previous token and returns the new enhanced private form once.

This behavior is already covered by Woe's token visibility, token route, enhanced-token, and rotation tests. It is **not identical to Gotify v3's complete token-management contract**, so external client verification remains useful.

## Current Gotify development baseline

The latest official Gotify server release checked for this compatibility review is [v3.1.1](https://github.com/gotify/server/releases/tag/v3.1.1), published on 2026-09-15. The release is primarily security, authentication, administration UI, and dependency maintenance:

- user creation now requires an elevated session;
- theme selection and password changes moved to separate settings;
- password changes are disabled when local authentication is disabled;
- a Let's Encrypt failure crash was fixed.

Gotify v3.0 introduced additional compatibility-sensitive changes, including environment-based configuration, elevated client-token operations, relative pagination links, and stricter token lifecycle behavior. Consult the official [REST specification](https://github.com/gotify/server/blob/master/docs/spec.json) when adding or validating endpoints.

## Automated compatibility coverage

A real Gotify Android/CLI installation is not required for the server-side portion of P0. Woe already has deterministic tests for:

- application and client token authentication and visibility;
- enhanced versus legacy token forms;
- token creation and rotation;
- elevated client operations;
- message pagination and relative `paging.next`;
- priority handling and message response contracts.

The remaining external-client portion should run in CI or a disposable test deployment. It should exercise Gotify Android/CLI, Uptime Kuma, Home Assistant, curl, WebSocket delivery, extras, and attachments against a deployed Woe instance. If no client environment is available, mark those rows **unverified**, rather than claiming failure or full compatibility.

### Deployed smoke test

The manual GitHub Actions workflow [gotify-compatibility.yml](../.github/workflows/gotify-compatibility.yml) covers the deployable API portion without requiring a real Gotify installation. It verifies:

- `/api/v1/health` and `/api/v1/version`;
- message creation with `X-Gotify-Key`, priority 5, and extras;
- message creation with `Authorization: Bearer`;
- invalid-token rejection;
- client-token pagination and relative `paging.next` when a client token is configured.

Configure these repository secrets before running it from **Actions → Gotify compatibility smoke test → Run workflow**:

- `WOE_BASE_URL`: deployed Woe URL, without a trailing slash;
- `WOE_APP_TOKEN`: test application token;
- `WOE_CLIENT_TOKEN`: optional test client token for pagination checks.

The workflow also checks `.version` from `/api/v1/version` when the release gate supplies the target version, so a staging deployment of a different version cannot silently pass. It does not claim to replace Android/CLI/Uptime Kuma/Home Assistant testing, and it does not publish secrets in logs.

For release preparation, use the manual [release-gate.yml](../.github/workflows/release-gate.yml) workflow. It runs the reusable smoke test first and reports a passing gate; publish the GitHub Release manually only after the gate succeeds and the logs have been reviewed. The gate does not automatically publish releases.

## Test checklist

Before using Woe as a production replacement, verify:

1. The client can authenticate with its application or client token.
2. A message with `priority: 0`, `priority: 5`, and a higher safe integer is accepted.
3. The client receives the same message ID through WebSocket.
4. Markdown, extras, Unicode, and long messages survive unchanged.
5. Your client handles the Woe response status and error body.
6. Attachments or R2-backed media work for your actual client.
7. Paginated message responses use the shape and `paging.next` semantics expected by the client.
8. Token creation, display, and rotation behavior is explicitly tested rather than assumed.
9. Run the same checks with representative clients such as Gotify Android, Gotify CLI, Uptime Kuma, and Home Assistant.

## Recommended follow-up

1. **P0:** Keep the deterministic server-side contract suite in CI and run the deployed smoke-test workflow against a disposable or staging Woe instance.
2. **P1:** Keep the existing enhanced-token behavior and add explicit contract assertions for one-time private-form exposure, old-token invalidation, and security-sensitive elevation.
3. **P1:** Treat OIDC and Gotify administration/session behavior as separate feature decisions. Do not copy Gotify's administration UI or deployment model unless Woe has a concrete user need.
4. **P2:** Re-check the official Gotify release notes, REST specification, and security advisories on each Gotify release and update this document when a change affects Woe's claimed API surface.

## Known integration boundary

Woe's Webhooker is an asynchronous plugin, not a generic manual redelivery endpoint. A successful message request or queue submission does not prove that an external receiver accepted the request. Inspect the job status and the downstream system.

Duplicate outbound delivery is possible. Receivers should be idempotent when duplicate events would be harmful.

## Reporting a compatibility problem

Include the client name/version, Woe version, request path, sanitized request/response, and whether the failure occurs on a clean deployment. Never include tokens, secrets, or private message content. See [SECURITY.md](../SECURITY.md) for security-sensitive reports.