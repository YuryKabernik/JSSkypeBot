# do-not-deny-yourself-anything

A Node.js bot built with Microsoft Bot Framework and Restify that responds to selected messages and membership changes, provides an iteration-management dialog, and schedules proactive messages.

## Documentation

- [Application behavior and configuration](docs/application.md)
- [Node 26 migration and Playwright test plan](docs/node-26-migration.md)

The Node 26 migration is **planned, not complete**.
The lockfile contains dependencies requiring Node 20 or newer, while the Azure templates still specify Node 10.14.1.
Validate the target runtime and deployment configuration as part of the migration.

## Run locally

With Node.js and npm installed, run:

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

`npm run lint` runs ESLint.
`npm test` is currently a deliberately failing placeholder; the Playwright test suite and CI described in the migration plan have not yet been implemented.

## Deployment and further reading

The repository includes Azure deployment templates, but their Node version and hosting compatibility must be updated and verified before a Node 26 deployment.
See the [Azure Bot Service deployment guidance](https://aka.ms/azuredeployment) for general deployment information.

- [Bot Framework documentation](https://learn.microsoft.com/azure/bot-service/)
- [Bot Framework dialogs](https://learn.microsoft.com/azure/bot-service/bot-builder-concept-dialog?view=azure-bot-service-4.0)
- [Bot Framework prompts](https://learn.microsoft.com/azure/bot-service/bot-builder-prompts?view=azure-bot-service-4.0)
- [Restify](https://www.npmjs.com/package/restify)
- [dotenv](https://www.npmjs.com/package/dotenv)
