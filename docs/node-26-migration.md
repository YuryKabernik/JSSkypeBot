# Node 26 migration status

## Goal

Run the application on Node.js 26 with exact dependency versions while preserving existing behavior.
Local development and CI target Node 26.13.1 and npm 11.20.0; direct dependencies and the lockfile are pinned.
**Release remains blocked** until the missing integration, hosting, staging, coverage, and risk work below is complete.

## Implemented and observed

- On Linux, Node 26.13.1 and npm 11.20.0, the original lockfile installed, lint passed, and the server started without credentials. The server was stopped before the five-second schedule restoration because there was no isolated database.
- Playwright tests cover notification success and controller failure, the message route with a fake adapter, private multi-turn add/edit/remove and cancellations using an isolated in-memory SQLite test repository, phrase and membership responses, repository mapping and failures, scheduler restoration and callbacks with fakes, and real cron expression/time-zone acceptance. No browser is required.
- SQLite is used only by the test repository; it does not exercise SQL Server, production repositories, or stored procedures. Each dialog test receives a new database, which is closed after the test.
- Patch/minor updates were applied to `dot-properties`, `dotenv`, `mssql`, `node-cron`, `uuid`, and `nodemon`; compatible transitive versions were refreshed. Major upgrades, including Restify and ESLint, were not attempted without broader characterization.
- The unused direct development dependency on `spdy` was removed. Restify 11 still depends on it; the existing `http-deceiver` override remains for Node compatibility. HTTP/2 behavior has not been validated with this override.
- CI runs `npm ci`, lint, and Playwright using the pinned runtime and npm. The suite does not connect to SQL or exercise a deployed bot.
- A production-only `npm audit` on the updated lockfile reported 12 vulnerabilities (8 high, 3 moderate, 1 low), including Restify's `find-my-way`/`send` chain and Bot Framework's `uuid`/`zod` chain. The baseline reported 25 (14 high). Re-run the audit and assess applicability before release; do not use forced upgrades blindly. Bot Framework v4 is out of support; replacement needs separate scoping.
- Existing behavior requiring separate decisions: notification handlers write a 500 then rethrow, causing Restify to attempt a second response; failed reference/notification repository reads can throw after logging; iteration jobs deduplicate by iteration ID across conversations, while weekly jobs are not recorded for deduplication. Tests characterize rather than fix these issues.

## Remaining work

The checklist below describes the original plan; completed parts are summarized above. Do not treat the tests as full coverage of it.

## 1. Establish a baseline

1. Record the currently deployed Node.js and npm versions, operating system, Azure hosting model, bot channel configuration, and database dependencies.
   Obtain an isolated, representative SQL Server schema and its stored procedures; they are not included in this repository.
2. Record clean-install, lint, startup, and smoke-test results using the current lockfile on the existing runtime, if available, and on Node 26.
   Record failures and known differences on the existing production runtime when available.
3. Inventory direct and transitive dependencies, their Node 26 compatibility, support status, and current advisories.
   Review the existing `spdy`/`http-deceiver` override and Bot Framework 4's support lifecycle.
   Treat a potential framework replacement as a separately scoped decision.

## 2. Add Playwright tests before upgrades

Extend the Playwright Test suite for deterministic component tests and its API request fixtures for HTTP endpoints.
The application has no browser UI, so browser-based UI component testing is not applicable.
Playwright is pinned and a test command is present; the following is not yet fully covered.

Characterize these behaviors with explicit assertions:

- Private commands and iteration dialogs: add, edit, remove, confirmation, cancellation, invalid input, and continuation across turns; assert outgoing activities and persistence effects.
- Group illness and remote-work matches, unmatched messages, and member additions and removals, including activities involving the bot itself.
- All three HTTP routes: representative valid and invalid inputs, response status and body, side effects, and downstream failures.
  Use representative Bot Framework activities for the message route.
- Holiday, birthday, weekly, and iteration schedules: restored jobs, callbacks, time zones, date boundaries, repeated scheduling, and multiple conversation references.
  Capture existing behavior first; do not silently encode an unverified exactly-once guarantee.
- Repository mapping and failure behavior using isolated fakes.
  Separately exercise stored procedures and SQL connectivity against an isolated database once the schema is available; fakes do not prove SQL behavior.

Introduce only the seams needed to inject storage, clocks, adapters, and outbound delivery.
Use controlled dates and time zones, isolate state, and clean up servers and scheduled jobs.
Never send messages to real conversations or use production credentials or data.
Document existing failures and decide separately how to fix them rather than changing behavior implicitly.

## 3. Migrate Node and dependencies

1. Select an exact Node 26 patch and compatible npm version, and configure local development and CI to use them.
   Set an appropriate Node engine range.
   Verify that the chosen runtime works in every target environment.
2. Upgrade compatible patch and minor versions first, then upgrade major versions in small, reviewable groups.
   Review release notes, Node support, security advisories, API changes, and module-format changes.
   Include Restify, `mssql`, `node-cron`, `dotenv`, `uuid`, the Bot Framework packages, ESLint, and its plugins.
   Keep interdependent Bot Framework packages compatible.
3. Pin direct production and development dependencies to exact versions in `package.json`, regenerate and commit the lockfile, and use `npm ci`.
   The lockfile pins transitive resolutions.
   Keep or change overrides only with a documented reason and compatibility checks; evaluate the direct development dependency on `spdy` separately from Restify's dependency.
4. Run characterization tests, lint, startup checks, and available integration tests after each upgrade group.
   Investigate audit findings rather than applying forced upgrades blindly.
   Record any intentionally deferred risks.

## 4. CI and release

- Add CI using the selected Node 26 and npm versions.
  Require a clean `npm ci`, lint, and Playwright tests.
  Add a separate SQL integration job with an isolated schema and data when the database definitions are available.
- Verify Node 26 support in the actual Azure hosting environment, including IIS/iisnode if retained.
  Update both deployment templates and platform settings only after validating the selected hosting model.
- Deploy to staging with nonproduction credentials and data.
  Smoke-test inbound activities, outgoing messages, persistence, scheduled restoration, and time-zone behavior.
  Plan a rollback to the previous artifact and runtime, and avoid concurrent production schedulers during rollout.

## Completion criteria

- The selected Node.js and npm versions and all direct dependencies are pinned; clean `npm ci` succeeds on the target environment.
- Lint and the Playwright characterization suite pass on Node 26 with no unexplained regressions in the behaviors above.
- Real SQL integration and staging checks pass, or release remains blocked until the schema and environment are available.
- CI enforces the agreed checks, and documentation reflects the actual runtime, configuration, tests, deployment, known risks, and rollback procedure.
