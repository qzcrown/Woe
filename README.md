# Woe

> A Gotify-compatible notification service for Cloudflare Workers. Deploy your own notification API, WebSocket stream, and Web UI without running a VPS or Docker.

**English | [简体中文](README.zh.md)**

[![License](https://img.shields.io/github/license/qzcrown/Woe)](LICENSE) [![GitHub stars](https://img.shields.io/github/stars/qzcrown/Woe)](https://github.com/qzcrown/Woe/stargazers) [![Latest commit](https://img.shields.io/github/last-commit/qzcrown/Woe)](https://github.com/qzcrown/Woe/commits/main)

## Why Woe?

Woe is for developers and small teams already using Cloudflare who want a private notification service without maintaining a VPS.

- **Cloudflare-native**: built around Workers, D1, R2, Durable Objects, and Queues.
- **Gotify-compatible**: keeps the familiar message API, application tokens, client tokens, and WebSocket flow.
- **More than an API**: includes a multi-user Web UI, application/client management, media storage, and plugins.
- **Automation-friendly**: connect scripts, CI/CD, monitoring, homelab tools, and webhook workflows.

## Features

- REST message API and real-time WebSocket delivery
- User, application, client, and token management
- Vue Web UI with English and Chinese localization
- R2 image/media storage
- Plugin system and asynchronous Plugin Jobs
- Built-in Webhooker and Displayer plugins
- D1, Drizzle ORM, migrations, and upgrade guidance
- Workers logs and Traces observability

## Quick start

The current deployment path targets users comfortable with Cloudflare resources. You need Node.js ≥22.12, a Cloudflare account, D1, R2, KV, Images, Durable Objects, and the Queue/secrets required by enabled plugins.

```bash
git clone https://github.com/qzcrown/Woe.git
cd Woe
npm ci
npm --prefix frontend ci
npx wrangler login
cp resources.json wrangler.resources.json
# Fill D1, R2, KV, and Worker values as described in DEPLOY.en.md
npm run build:frontend
npm run deploy
```

After deployment, open `/setup` and create an independent everyday administrator with the bootstrap credentials. Bootstrap credentials are for initialization only and cannot be used as the normal login.

Read the [English deployment guide](DEPLOY.en.md) or [中文部署指南](DEPLOY.md) for the full procedure.

## Send your first test message

After creating an Application Token, verify the API with:

```bash
curl -X POST https://<your-domain>/api/v1/message \
  -H 'X-Gotify-Key: <application-token>' \
  -H 'Content-Type: application/json' \
  -d '{"title":"Hello from Woe","message":"It works","priority":5}'
```

A successful message request does not prove Webhook delivery. Check the job endpoint and the downstream receiver for final status.

## Compatibility

Woe targets compatibility with the commonly used Gotify server APIs. Read the [compatibility notes](docs/COMPATIBILITY.md) before production deployment and test your actual client for tokens, priorities, WebSocket delivery, and attachments.

## Documentation

- [Deployment and upgrades](DEPLOY.en.md)
- [中文部署指南](DEPLOY.md)
- [Gotify compatibility notes](docs/COMPATIBILITY.md)
- [Contributing](CONTRIBUTING.md)
- [Security reporting](SECURITY.md)
- [Changelog](CHANGELOG.md)

## Current limitations

- Woe depends on Cloudflare resources; cost and quotas depend on your account, plan, and usage.
- The current default deployment path uses several resources and is aimed at users with Cloudflare operations experience. A lighter Core deployment path is a future improvement.
- Woe is not a hosted service. You are responsible for backups, secrets, and your production domain.

## License

[GPL-3.0-only](LICENSE)