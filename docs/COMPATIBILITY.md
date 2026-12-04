# Gotify compatibility notes

Woe is designed to be a Gotify-compatible server implementation, but compatibility should be evaluated by behavior rather than by the label alone.

## Covered behavior

- Application and client token authentication
- `Bearer` and `X-Gotify-Key` request headers
- Message creation through the Gotify-compatible API
- Safe integer message priorities, including values above the Web UI's four display groups
- Client WebSocket streaming
- Multi-user/application/client management through Woe's API and Web UI

## Test checklist

Before using Woe as a production replacement, verify:

1. The client can authenticate with its application or client token.
2. A message with `priority: 0`, `priority: 5`, and a higher safe integer is accepted.
3. The client receives the same message ID through WebSocket.
4. Markdown, extras, Unicode, and long messages survive unchanged.
5. Your client handles the Woe response status and error body.
6. Attachments or R2-backed media work for your actual client.

## Known integration boundary

Woe's Webhooker is an asynchronous plugin, not a generic manual redelivery endpoint. A successful message request or queue submission does not prove that an external receiver accepted the request. Inspect the job status and the downstream system.

Duplicate outbound delivery is possible. Receivers should be idempotent when duplicate events would be harmful.

## Reporting a compatibility problem

Include the client name/version, Woe version, request path, sanitized request/response, and whether the failure occurs on a clean deployment. Never include tokens, secrets, or private message content. See [SECURITY.md](../SECURITY.md) for security-sensitive reports.