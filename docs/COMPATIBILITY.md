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

### Not yet claimed as compatible

The following Gotify v3 features require separate verification or are outside Woe's current compatibility claim:

- OIDC configuration and external-client PKCE authorization
- `GOTIFY_LOCALAUTH_ENABLED` behavior
- Elevated-session requirements for security-sensitive administration
- Gotify's token lifecycle behavior, including returning tokens only at creation/rotation time
- Relative `paging.next` links in paginated message responses
- Gotify v3 client-token security actions, such as token refresh/regeneration
- Gotify-specific administration UI, theme/settings pages, and plugin-management endpoints

These differences do not block the normal producer workflow, but they should be documented before presenting Woe as a complete Gotify v3 server replacement.

## Current Gotify development baseline

The latest official Gotify server release checked for this compatibility review is [v3.1.1](https://github.com/gotify/server/releases/tag/v3.1.1), published on 2026-09-15. The release is primarily security, authentication, administration UI, and dependency maintenance:

- user creation now requires an elevated session;
- theme selection and password changes moved to separate settings;
- password changes are disabled when local authentication is disabled;
- a Let's Encrypt failure crash was fixed.

Gotify v3.0 introduced additional compatibility-sensitive changes, including environment-based configuration, elevated client-token operations, relative pagination links, and stricter token lifecycle behavior. Consult the official [REST specification](https://github.com/gotify/server/blob/master/docs/spec.json) when adding or validating endpoints.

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

1. **P0:** Add an automated compatibility matrix for message creation, priorities, extras, WebSocket delivery, pagination, token lifecycle, and representative clients.
2. **P1:** Add explicit API contract tests for Gotify v3 pagination and token/security semantics.
3. **P1:** Keep OIDC and elevated-session administration as separate feature decisions. Do not copy Gotify's administration UI or deployment model unless Woe has a concrete user need.
4. **P2:** Re-check the official Gotify release notes, REST specification, and security advisories on each Gotify release and update this document when a change affects Woe's claimed API surface.

## Known integration boundary

Woe's Webhooker is an asynchronous plugin, not a generic manual redelivery endpoint. A successful message request or queue submission does not prove that an external receiver accepted the request. Inspect the job status and the downstream system.

Duplicate outbound delivery is possible. Receivers should be idempotent when duplicate events would be harmful.

## Reporting a compatibility problem

Include the client name/version, Woe version, request path, sanitized request/response, and whether the failure occurs on a clean deployment. Never include tokens, secrets, or private message content. See [SECURITY.md](../SECURITY.md) for security-sensitive reports.