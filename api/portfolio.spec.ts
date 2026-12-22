import assert from "node:assert/strict";
import { WALLETS, getPortfolio, postBalances } from "./client.ts";
import {
  assertAmount,
  assertPortfolio,
  compareNetWorth,
  comparePortfolio,
  matchBalances,
  type Comparison,
} from "./valuation.ts";

const addresses = Object.values(WALLETS);

// Logs every comparison and returns the failed ones, so one failure does not hide the rest.
function report(scope: string, comparisons: Comparison[]): string[] {
  const failures: string[] = [];
  for (const { label, expected, actual, difference, allowed, pass } of comparisons) {
    let line = `${scope} | ${label}: expected ${expected}, actual ${actual}, diff ${difference}`;
    if (!pass) {
      line += `, allowed ${allowed}`;
      failures.push(line);
    }
    console.log(line);
  }
  return failures;
}

describe("Solflare portfolio API", () => {
  it("Scenario 1 | portfolio values match independently calculated holdings for both wallets", async () => {
    const failures: string[] = [];
    // Check both wallets independently so a failed request
    // does not hide issues in the other wallet.
    const responses = await Promise.allSettled(addresses.map(getPortfolio));

    for (const [index, name] of Object.keys(WALLETS).entries()) {
      const scope = `Wallet ${name}`;
      const response = responses[index];
      try {
        if (response.status === "rejected") throw response.reason;
        const portfolio = response.value;
        assertPortfolio(portfolio);
        for (const token of portfolio.tokens) {
          if (!token.price) console.log(`${scope} | skipped ${token.symbol}: no price`);
        }
        failures.push(...report(scope, comparePortfolio(portfolio)));
      } catch (error) {
        failures.push(`${scope} | ${error}`);
      }
    }

    if (failures.length > 0) assert.fail(failures.join("\n"));
  });

  it("Scenario 2 | combined balances and net worth match fresh portfolio values", async () => {
    // Fetch fresh data concurrently to keep this test independent
    // and minimize price drift between requests.
    const [portfolioA, portfolioB, balances] = await Promise.all([
      getPortfolio(WALLETS.A),
      getPortfolio(WALLETS.B),
      postBalances(addresses.map((address) => `1${address}`)),
    ]);

    assert.deepEqual(portfolioA?.errors, [], "GET A errors must be an empty array");
    assert.deepEqual(portfolioB?.errors, [], "GET B errors must be an empty array");
    assertAmount(portfolioA?.value?.total, "GET A value.total");
    assertAmount(portfolioB?.value?.total, "GET B value.total");
    assertAmount(balances?.netWorth, "POST netWorth");
    const postValues = matchBalances(balances.data, addresses);
    const getTotals = new Map([
      [WALLETS.A, portfolioA.value.total],
      [WALLETS.B, portfolioB.value.total],
    ]);

    const failures = report("Net worth", compareNetWorth(balances.netWorth, postValues, getTotals));
    if (failures.length > 0) assert.fail(failures.join("\n"));
  });

  // Observed behaviour: the assignment requires the prefix but does not specify the error.
  it("Negative | pubkeys without the required prefix are rejected (observed behaviour)", async () => {
    await postBalances(addresses, 400);
  });
});
