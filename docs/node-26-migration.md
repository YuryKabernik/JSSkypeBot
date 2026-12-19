# Node 26 migration plan

## Goal

Run the application on Node.js 26 with exact, reviewed dependency versions while preserving existing behavior.
First add Playwright characterization tests, then migrate the runtime and dependencies.
This is a plan; the tests, CI, dependency updates, and deployment changes are not yet in place.

## 1. Establish a baseline

1. Record the currently deployed Node.js and npm versions, operating system, Azure hosting model, bot channel configuration, and database dependencies.
   Obtain an isolated, representative SQL Server schema and its stored procedures; they are not included in this repository.
2. Record clean-install, lint, startup, and smoke-test results using the current lockfile on the existing runtime, if available, and on Node 26.
   Record failures and known differences.
   `npm test` currently fails by design, and the repository has no checked-in automated test suite.
3. Inventory direct and transitive dependencies, their Node 26 compatibility, support status, and current advisories.
   Review the existing `spdy`/`http-deceiver` override and Bot Framework 4's support lifecycle.
   Treat a potential framework replacement as a separately scoped decision.

## 2. Add Playwright tests before upgrades

Use the Playwright Test runner for deterministic component tests and its API request fixtures for HTTP endpoints.
The application has no browser UI, so browser-based UI component testing is not applicable.
Pin Playwright and add a real test command while retaining the current dependency baseline.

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
