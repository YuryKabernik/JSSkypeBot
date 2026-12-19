# Application behavior

This document describes behavior visible in the current source; it does not imply that every path has been tested.
See the [migration status](node-26-migration.md) for characterization coverage and outstanding integration tests.

## Startup and configuration

`src/index.js` loads dotenv configuration and starts a Restify server.
`src/startup/startupApplication.js` registers dependencies, middleware, and routes, then begins restoring scheduled events after five seconds.

Configuration can be supplied through the process environment or a dotenv file.
The default dotenv file is `src/local.env`; `botConfig` selects another filename relative to `src`.
Do not commit credentials or connection strings.

| Variable                                     | Purpose                                                                                                             |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `MICROSOFT_APP_ID`, `MICROSOFT_APP_PASSWORD` | Bot Framework adapter credentials; the app ID is also used as a UUID namespace for scheduled items.                 |
| `ConnectionString`                           | SQL Server connection string; if absent, no connection pool is created and database-backed behavior is unavailable. |
| `Timezone`                                   | Time zone passed to the cron schedulers.                                                                            |
| `port`, `PORT`                               | HTTP port, in that order; defaults to `3978`.                                                                       |
| `name`, `version`                            | Optional Restify server name and version.                                                                           |
| `loggerFilePath`                             | Optional file logger path; otherwise, the console logger is used.                                                   |
| `botConfig`                                  | Optional dotenv filename relative to `src`; defaults to `local.env`.                                                |

## Bot interactions

`POST /api/messages` passes Bot Framework activities to the adapter.
The message handler saves a conversation reference before running the bot.

- In private conversations, middleware parses dash-prefixed commands; `-iteration` starts a dialog to add, edit, or remove iteration notifications, and active dialogs can continue on subsequent messages.
- Group messages are checked for configured illness phrases first and remote-work phrases second; matching responses are generated from configured message properties.
- Member-added and member-removed activities produce welcome or goodbye messages, including distinct responses when the bot itself is added or removed.

Phrase lists and response templates are under `src/features/messageAnswering/`.
Dialog state uses Bot Framework `MemoryStorage` and is not durable across process restarts.

## Notifications and scheduling

| Endpoint                      | Current handler behavior                                          |
| ----------------------------- | ----------------------------------------------------------------- |
| `POST /api/notify/iterations` | Reads `iterations`, saves them, and invokes iteration scheduling. |
| `POST /api/notify/weekly`     | Reads `weekEvents`, saves them, and invokes weekly scheduling.    |

The notification handlers respond with HTTP 200 on their success path and HTTP 500 when a caught error occurs.
The handlers do not implement authentication, so deploy them behind appropriate access controls.
The handlers write a 500 and rethrow on downstream failure; Restify then attempts to send a second response, which can raise `ERR_HTTP_HEADERS_SENT`. This existing failure must be resolved separately before release.

On startup, the application attempts to restore holiday, birthday, weekly, and iteration jobs from configured dates and stored conversation references.
Birthday jobs target group references.
Dates are converted into cron expressions and scheduled with `node-cron`, which receives the configured `Timezone`.
Review time-zone boundaries, repeated scheduling, and delivery behavior during migration rather than assuming exactly-once delivery.

## Storage and deployment

SQL Server repositories store conversation references, iterations, and weekly notifications through stored procedures under `src/storage/Queries/`.
The corresponding schema and procedure definitions are not included in this repository and must be obtained and provisioned separately.
Some database errors are logged and returned as `null`, so a running server alone does not demonstrate that persistence or scheduled restoration is working.
The reference and notification repositories can also throw when a failed database request returns no result.

The Azure templates under `deploymentTemplates/` currently configure `WEBSITE_NODE_DEFAULT_VERSION` as `10.14.1`.
`src/web.config` targets IIS/iisnode.
Neither setting establishes Node 26 compatibility; verify the hosting platform and deployment configuration before upgrading them.
Review the resource names in the Azure CLI package scripts before using them.
