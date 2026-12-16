# Bank Transfer - Cypress + Cucumber Tests

E2E tests for the bank transfer creation form using Cypress, Cucumber (`@badeball/cypress-cucumber-preprocessor`), and JavaScript.

## Files

- `e2e/bank_transfer.feature` - Gherkin scenarios
- `e2e/bank_transfer.steps.js` - step definitions
- `e2e/support/commands.js` - `data-testid` selectors, custom commands (`loginAs`, `fillTransferForm`, `submitTransferForm`, `transferElement`), and date/IBAN helpers
- `e2e/fixtures/transferData.json` - test users and sample valid payload

## Assumptions

- Form elements have `data-testid` attributes (see `e2e/support/commands.js`).
- Login is done via `POST /api/auth/login` before opening `/transfers` or `/transfers/new`.
- Only `Administrator` and `Purchase Manager` can create transfers. Other roles (tested with `Viewer`) do not see the new transfer button and get a 403 / access denied message on `/transfers/new`.
- `Instant` is selected by default and the transfer date field only appears when `Scheduled` is chosen.
- For `Label`, valid cases use alphanumeric text without spaces (`Invoice2026001`) so it passes strict alphanumeric validation; invalid cases test special characters (`Invoice@2026!`).
- Invalid inputs stop submission on the client side, so `POST /api/transfers` is not called.
- Dates (`tomorrow`, `today + 90 days`, etc.) are computed dynamically from today's date in `getDynamicDate()`.

## How to run

Install dependencies:

```bash
npm install
```

Set `baseUrl` in `cypress.config.js` (or pass `--config baseUrl=...`) to point to your running environment, then run:

```bash
npm run cy:run
# or interactive runner:
npm run cy:open
# or filter by tag:
npx cypress run --env tags="@rbac"
```

## Coverage Matrix

| Rule | Scenario | Tags |
| --- | --- | --- |
| Instant default mode & hidden date field | Administrator creates an instant bank transfer | `@happy-path` |
| Scheduled transfer (tomorrow) | Purchase Manager creates a scheduled bank transfer for tomorrow | `@happy-path`, `@date` |
| Role-based access control | Non-authorized role cannot access or trigger bank transfer creation | `@rbac` |
| Required & format checks | Invalid field inputs are rejected before transfer creation | `@validation` |
| Amount limits (0.01 - 100,000) | Amount boundary validation | `@boundary` |
| IBAN length (14 - 34) | IBAN length boundary validation | `@boundary` |
| Scheduled date limits (tomorrow - +90 days) | Scheduled transfer date boundary validation | `@boundary`, `@date` |
