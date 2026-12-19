# do-not-deny-yourself-anything

A Node.js bot built with Microsoft Bot Framework and Restify that responds to selected messages and membership changes, provides an iteration-management dialog, and schedules proactive messages.

## Documentation

- [Application behavior and configuration](docs/application.md)
- [Node 26 migration status and release checklist](docs/node-26-migration.md)

Node 26 development and CI configuration is in place, but the migration is **not release-ready**.
The Azure templates still specify Node 10.14.1; SQL integration, Azure hosting, and staging remain unverified.

## Run locally

Install Node.js 26.13.1 (see `.nvmrc`) and npm 11.20.0, then run:

```sh
npm ci
npm start
```

The bot listens on port `3978` by default.
Configuration is read from the environment and optionally from `src/local.env`; see the application documentation for variables, database requirements, and endpoints.
The SQL schema and stored procedures are not included in this repository, so database-backed behavior requires a separately provisioned database.

For manual bot interaction, connect [Bot Framework Emulator](https://github.com/microsoft/botframework-emulator) to `http://localhost:3978/api/messages` using the appropriate configuration.
Use nonproduction credentials and data for testing.

## Development

`npm run lint` runs ESLint and `npm test` runs the Playwright characterization suite.
`npm run format` applies Prettier with the project's existing four-space, single-quote, semicolon, no-trailing-comma, and 120-column conventions; `npm run format:check` checks the same files in CI.
Prettier normalizes template interpolations to `${value}` because it cannot preserve the legacy `${ value }` spacing.
ESLint checks the source using the aligned formatting rules and existing StandardJS rules.
Deployment templates and editor settings listed in `.prettierignore` remain untouched.
The included dev container installs dependencies and the Prettier VS Code extension using the pinned Node and npm versions.
The tests use isolated fakes, an in-memory SQLite fixture for iteration dialogs, and the Bot Framework test adapter; they do not require a browser, SQL Server, or real bot credentials.
SQLite uses a test-only repository and does not validate the production SQL Server stored procedures.
Tests are grouped by workflow under `tests/workflows/`; reusable Playwright fixtures and mocks are in `tests/fixtures/` and `tests/mocks/`.
Run a workflow with, for example, `npx playwright test tests/workflows/dialog`.
See the migration status for coverage gaps and existing failures.

## Deployment and further reading

The legacy Azure deployment templates and IIS/iisnode hosting have not been validated for Node 26 and must not be used for a Node 26 release as-is.
See the [Azure Bot Service deployment guidance](https://aka.ms/azuredeployment) for general deployment information.

- [Bot Framework documentation](https://learn.microsoft.com/azure/bot-service/)
- [Bot Framework dialogs](https://learn.microsoft.com/azure/bot-service/bot-builder-concept-dialog?view=azure-bot-service-4.0)
- [Bot Framework prompts](https://learn.microsoft.com/azure/bot-service/bot-builder-prompts?view=azure-bot-service-4.0)
- [Restify](https://www.npmjs.com/package/restify)
- [dotenv](https://www.npmjs.com/package/dotenv)
