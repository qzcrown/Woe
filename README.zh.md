# Woe

> 面向 Cloudflare Workers 的 Gotify 兼容通知服务：无需 VPS、无需 Docker，即可部署自己的消息 API、WebSocket 和 Web UI。

**[English](README.md) | 简体中文**

[![License](https://img.shields.io/github/license/qzcrown/Woe)](LICENSE) [![GitHub stars](https://img.shields.io/github/stars/qzcrown/Woe)](https://github.com/qzcrown/Woe/stargazers) [![Latest commit](https://img.shields.io/github/last-commit/qzcrown/Woe)](https://github.com/qzcrown/Woe/commits/main)

## 为什么选择 Woe？

Woe 适合已经使用 Cloudflare、希望拥有私有通知服务、又不想维护 VPS 的开发者和小团队。

- **Cloudflare 原生**：Worker、D1、R2、Durable Objects 和 Queues 组成完整服务。
- **Gotify 兼容**：保留消息 API、Application Token、Client Token 和 WebSocket 使用方式。
- **不仅是 API**：提供多用户 Web UI、应用/客户端管理、媒体存储和可扩展插件系统。
- **适合自动化**：可接入脚本、CI/CD、监控、家庭实验室和 Webhook 工作流。

## 功能

- REST 消息 API 和实时 WebSocket 推送
- 用户、应用、客户端和 Token 管理
- Vue Web UI，支持中文和英文
- R2 图片/媒体存储
- 插件系统与异步 Plugin Jobs
- Webhooker 和 Displayer 内置插件
- D1 数据库、Drizzle ORM、迁移和升级流程
- Workers 日志与 Traces 可观测性

## 快速开始

当前版本面向熟悉 Cloudflare 资源配置的用户。首次部署需要 Node.js ≥22.12、Cloudflare 账号、D1、R2、KV、Images、Durable Objects，以及启用插件时所需的 Queue 和密钥。

```bash
git clone https://github.com/qzcrown/Woe.git
cd Woe
npm ci
npm --prefix frontend ci
npx wrangler login
cp resources.json wrangler.resources.json
# 按 DEPLOY.md 填写 D1、R2、KV 和 Worker 名称
npm run build:frontend
npm run deploy
```

部署完成后打开 `/setup`，使用引导凭据创建独立的日常管理员。引导账号只用于初始化，不能作为日常登录账号。

完整步骤见 [中文部署指南](DEPLOY.md) 或 [English deployment guide](DEPLOY.en.md)。

## 第一个测试消息

创建 Application Token 后，可以使用以下请求验证 API：

```bash
curl -X POST https://<your-domain>/api/v1/message \
  -H 'X-Gotify-Key: <application-token>' \
  -H 'Content-Type: application/json' \
  -d '{"title":"Hello from Woe","message":"It works","priority":5}'
```

成功创建消息不等于 Webhook 已送达。使用任务接口和下游接收端确认最终状态，详见部署指南。

## 兼容性

Woe 的目标是兼容 Gotify 的常用服务端 API。建议在生产部署前阅读 [兼容性说明](docs/COMPATIBILITY.md)，并使用你的实际客户端验证 Token、消息优先级、WebSocket 和附件行为。

## 资源与文档

- [部署与升级](DEPLOY.md)
- [English deployment and upgrade guide](DEPLOY.en.md)
- [Gotify compatibility notes](docs/COMPATIBILITY.md)
- [贡献指南](CONTRIBUTING.md)
- [安全问题报告](SECURITY.md)
- [变更记录](CHANGELOG.md)

## 当前限制

- Woe 依赖 Cloudflare 资源，费用和配额取决于你的 Cloudflare 账户、套餐和用量。
- 当前默认部署路径包含较多资源，适合有 Cloudflare 运维经验的用户；更轻量的 Core 部署路径是后续优化方向。
- Woe 不提供官方托管服务，生产环境请自行负责备份、密钥和域名。

## 许可证

[GPL-3.0-only](LICENSE)