# Contributing to Woe

Thank you for helping improve Woe.

## Before opening an issue

- Search existing issues and closed pull requests.
- Reproduce the problem on the latest tagged source when possible.
- Remove tokens, secrets, private URLs, and message content from logs.
- For compatibility reports, include the client/version and sanitized request/response.

## Development

```bash
npm ci
npm --prefix frontend ci
npm run test:plugins
npm run test:i18n
npm run test:frontend
npm run build:frontend
npm run wrangler -- deploy --dry-run
```

Use the smallest relevant test command during iteration, then run the full checks before opening a pull request.

## Pull requests

- Explain the user problem and the observable behavior that changes.
- Keep unrelated refactors out of the same pull request.
- Add or update tests for behavior changes.
- Update README or deployment documentation when setup or compatibility changes.
- Never commit secrets, real resource IDs, production URLs, or real webhook credentials.

## Good first contributions

- Improve deployment troubleshooting.
- Add a client compatibility example.
- Add a small integration test.
- Improve English/Chinese documentation.
- Create a plugin example or template.

Please keep discussions respectful and focused on making Woe easier to deploy and use.