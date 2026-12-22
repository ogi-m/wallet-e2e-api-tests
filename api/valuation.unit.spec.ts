import assert from "node:assert/strict";
import { compareCrossEndpoint, compareNetWorth, comparePortfolio, matchBalances } from "./valuation.ts";

describe("Valuation checks", () => {
  it("detects swapped stock and token subtotals even when the total matches", () => {
    const comparisons = comparePortfolio({
      value: { total: 50 },
      tokensValue: { total: 20 }, // should be 30
      stocksValue: { total: 30 }, // should be 20
      tokens: [
        { totalUiAmount: 3, isStock: false, price: { price: 10 } },
        { totalUiAmount: 2, isStock: true, price: { price: 10 } },
      ],
      errors: [],
    });

    // Order: total vs entries, total vs subtotals, tokens category, stocks category.
    assert.deepEqual(comparisons.map((c) => c.pass), [true, true, false, false]);
  });

  it("detects opposite wallet errors that cancel out in the sum", () => {
    const getTotals = new Map([["A", 10], ["B", 20]]);
    const postValues = new Map([["A", 11], ["B", 19]]);
    const comparisons = compareNetWorth(30, postValues, getTotals);

    // Order: net worth vs GET, net worth vs POST, wallet A, wallet B.
    assert.deepEqual(comparisons.map((c) => c.pass), [true, true, false, false]);
  });

  it("rejects a duplicated wallet even when the entry count is correct", () => {
    const data = [{ publicKey: "A", value: 10 }, { publicKey: "A", value: 20 }];
    assert.throws(() => matchBalances(data, ["A", "B"]), /each requested wallet exactly once/);
  });

  it("accepts a difference equal to the tolerance and rejects one just above it", () => {
    assert.equal(compareCrossEndpoint("at boundary", 1001, 1000).pass, true);
    assert.equal(compareCrossEndpoint("above boundary", 1001.01, 1000).pass, false);
  });
});
