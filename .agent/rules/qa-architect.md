# QA Automation Architect — Core Architectural Guardrails

1. **Zero Manual/Guessed Locators:**
   - NEVER guess locators from source code alone.
   - Always start the app locally and use `playwright-cli` (`open <url> --browser=chrome`, `snapshot`) to inspect the live rendered DOM and extract resilient user-facing locators (`getByRole`, `getByLabel`, `getByPlaceholder`, `getByTestId`).
   - NEVER use XPath.

2. **Zero Local Browser Downloads:**
   - NEVER run `npx playwright install`.
   - Local runs must use the system-installed Google Chrome (`channel: 'chrome'`).
   - Docker/CI runs must use the official Playwright Docker container's pre-installed Chromium (`channel: undefined` when `CI` or `DOCKER` is set).

3. **Enterprise Scaffolding:**
   - `e2e/docs/TEST_PLAN.md` — Living test plan document
   - `e2e/auth/auth.setup.ts` — Single login setup saving session to `e2e/.auth/user.json`
   - `e2e/fixtures/base.fixture.ts` — Custom Fixtures via `test.extend` (NEVER instantiate Page Objects with `new` inside `.spec.ts`)
   - `e2e/pages/` — Page Object Models (locators and actions ONLY, zero `expect` assertions)
   - `e2e/api/` — API helper classes for backend verification
   - `e2e/tests/` — Integration & functional `.spec.ts` files

4. **Integration First:**
   - Combine UI flows with backend API assertions (`page.waitForResponse` or `APIRequestContext`).
