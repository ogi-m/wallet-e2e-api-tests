# Wallet E2E and API tests

One WebdriverIO test for wallet visibility and three live API tests for portfolio values, written in TypeScript with Mocha. Four offline unit tests check the comparison logic.

## Quick start

Use Node.js 26.12.1 or later. Node.js 24.22.1+ (24.x) is also supported.

WebdriverIO manages browser and driver setup automatically. The first run may download additional binaries.

```bash
git clone https://github.com/ogi-m/wallet-e2e-api-tests.git
cd wallet-e2e-api-tests
nvm install          # optional, if using nvm
npm ci
npm run typecheck
npm run test:unit    # offline
npm run test:api     # live API
npm run test:e2e -- --browser=firefox --headless
```

Each E2E run accepts the onboarding terms and creates a disposable wallet in a fresh browser profile. It never imports a wallet, adds funds or submits a transaction.

## E2E: wallet visibility

| Browser and mode | Command | Result |
| --- | --- | --- |
| Chrome headed (default) | `npm run test:e2e` | Passed |
| Firefox headed | `npm run test:e2e -- --browser=firefox` | Passed |
| Firefox headless | `npm run test:e2e -- --browser=firefox --headless` | Passed |
| Chrome headless | `npm run test:e2e -- --headless` | Blocked by the live site (`Too many requests`) |

In Chrome headless, the test timed out waiting for the Get started button. The failure screenshot showed a 'Too many requests' response from the live site.

The test:

1. Creates a wallet. The current flow has an extra **Create new wallet** step after **Get started**.
2. Verifies that **Main Wallet** is displayed.
3. Opens **Show or hide wallets** and verifies that the first toggle is disabled and on.
4. Selects the 3rd and 4th list items and saves.
5. Verifies that exactly the three expected wallets are visible. Public keys are compared because the application can renumber wallet names after saving.
6. Reloads the page and checks the list again.

Actions are logged to the console. A failed test saves a screenshot to `artifacts/screenshots/`.

## API: portfolio values

Both wallets from the assignment are tested on mainnet.

| Test | Checks |
| --- | --- |
| Scenario 1 | Each portfolio total equals the sum of amount × price, and the sum of the token and stock values. |
| Scenario 2 | Net worth equals the sum of the GET totals and the sum of the POST wallet values. Each wallet is also compared individually. |
| Negative | Addresses without the required `1` prefix are rejected with HTTP 400 (observed behaviour). |

Scenario 2 fetches its own data, so it can run alone: `npm run test:api -- --grep "Scenario 2"`.

**Assumptions**

- Stocks are part of `tokens[]`, marked with `isStock`. `totalUiAmount` already includes stock scaling.
- Tokens without a `price` field are logged and excluded from the sum. An explicit zero price is valid and a malformed price fails the test.
- One bearer UUID is used per run.

**Tolerances**

| Comparison | Allowed difference |
| --- | --- |
| Within one response | `1e-9` (floating-point noise) |
| GET vs. POST | `max(1e-9, 0.001 × GET value)` (prices can change between requests) |

Over 12 rounds, GET and POST differed by at most 0.0102%. I set the limit at 0.1% to leave room for price changes and still catch small calculation errors. With 0.5%, the test would have missed a dropped PENGU holding worth 0.41% of one sampled wallet. Rapid price changes between requests can still cause cross-endpoint comparisons to fail, even when both calculations are correct.

Offline unit tests cover swapped subtotals, offsetting wallet errors, duplicate keys and the tolerance boundary.
