import assert from "node:assert/strict";

// Values from one response: only floating-point noise is acceptable.
const INTERNAL_TOLERANCE = 1e-9;
// Separate requests can see different prices: allow 0.1% of the GET value.
const CROSS_ENDPOINT_TOLERANCE = 0.001;

export interface Token {
  symbol?: string;
  totalUiAmount: number;
  isStock: boolean;
  price?: { price: number };
}

export interface Portfolio {
  value: { total: number };
  tokensValue: { total: number };
  stocksValue: { total: number };
  tokens: Token[];
  errors: unknown[];
}

export interface Comparison {
  label: string;
  expected: number;
  actual: number;
  difference: number;
  allowed: number;
  pass: boolean;
}

export function assertAmount(value: unknown, label: string): asserts value is number {
  assert.ok(
    typeof value === "number" && Number.isFinite(value) && value >= 0,
    `${label} must be a finite non-negative number, got ${JSON.stringify(value)}`,
  );
}

export function assertPortfolio(body: any): asserts body is Portfolio {
  assert.deepEqual(body?.errors, [], "errors must be an empty array");
  assertAmount(body.value?.total, "value.total");
  assertAmount(body.tokensValue?.total, "tokensValue.total");
  assertAmount(body.stocksValue?.total, "stocksValue.total");
  assert.ok(Array.isArray(body.tokens), "tokens must be an array");

  for (const [index, token] of body.tokens.entries()) {
    const label = `tokens[${index}] ${token?.symbol}`;
    assertAmount(token?.totalUiAmount, `${label} totalUiAmount`);
    assert.equal(typeof token.isStock, "boolean", `${label} isStock must be a boolean`);
    // An absent price is allowed. A present but malformed one, including null, is not.
    if ("price" in token) assertAmount(token.price?.price, `${label} price.price`);
  }
}

// Checks the keys before building the map, because a map would silently merge duplicates.
export function matchBalances(data: any, addresses: string[]): Map<string, number> {
  assert.ok(Array.isArray(data), "data must be an array");
  const keys = data.map((entry) => entry?.publicKey);
  assert.deepEqual(
    keys.toSorted(),
    addresses.toSorted(),
    `data must contain each requested wallet exactly once, got ${JSON.stringify(keys)}`,
  );
  for (const { publicKey, value } of data) assertAmount(value, `data value of ${publicKey}`);
  return new Map(data.map(({ publicKey, value }) => [publicKey, value]));
}

export function compareInternal(label: string, actual: number, expected: number): Comparison {
  return compare(label, actual, expected, INTERNAL_TOLERANCE);
}

export function compareCrossEndpoint(label: string, actual: number, expected: number): Comparison {
  const allowed = Math.max(INTERNAL_TOLERANCE, Math.abs(expected) * CROSS_ENDPOINT_TOLERANCE);
  return compare(label, actual, expected, allowed);
}

function compare(label: string, actual: number, expected: number, allowed: number): Comparison {
  const difference = Math.abs(actual - expected);
  return { label, expected, actual, difference, allowed, pass: difference <= allowed };
}

export function comparePortfolio({ value, tokensValue, stocksValue, tokens }: Portfolio): Comparison[] {
  return [
    compareInternal("value.total vs sum of entries", value.total, sumEntries(tokens)),
    compareInternal("value.total vs tokens + stocks", value.total, tokensValue.total + stocksValue.total),
    compareInternal("tokensValue.total vs non-stock entries", tokensValue.total, sumEntries(tokens.filter((t) => !t.isStock))),
    compareInternal("stocksValue.total vs stock entries", stocksValue.total, sumEntries(tokens.filter((t) => t.isStock))),
  ];
}

// UI amounts already include stock scaling. Unpriced tokens contribute nothing.
function sumEntries(tokens: Token[]): number {
  return tokens.reduce((sum, token) => sum + (token.price ? token.totalUiAmount * token.price.price : 0), 0);
}

// Both maps go from wallet address to USD value.
export function compareNetWorth(
  netWorth: number,
  postValues: Map<string, number>,
  getTotals: Map<string, number>,
): Comparison[] {
  const sum = (values: Map<string, number>) => [...values.values()].reduce((a, b) => a + b, 0);
  return [
    compareCrossEndpoint("netWorth vs sum of GET totals", netWorth, sum(getTotals)),
    compareInternal("netWorth vs sum of POST values", netWorth, sum(postValues)),
    ...[...getTotals].map(([address, total]) =>
      compareCrossEndpoint(`POST value vs GET total for ${address}`, postValues.get(address)!, total),
    ),
  ];
}
