const BASE_URL = "https://wallet-api.solflare.com";
const REQUEST_TIMEOUT_MS = 15_000;

export const WALLETS = {
  A: "96Y3j66AX16noUAAVriW8bmwTGzV1PVqBKCEArPd5fuU",
  B: "7eXxD3vQww9cgBgD3gb7iqTriAzAmCBXFBMpdDi71P3i",
};

// Reuse the same bearer token across all requests in a test run.
const sessionToken = crypto.randomUUID();

// Returns untyped JSON. The checks in valuation.ts validate it before use.
async function request(method: string, path: string, expectedStatus: number, body?: object): Promise<any> {
  const headers: Record<string, string> = { Authorization: `Bearer ${sessionToken}` };
  if (body) headers["Content-Type"] = "application/json";

  let response: Response;
  let text: string;
  // Network errors and timeouts do not say which request failed. Reading the body can time out too.
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    text = await response.text();
  } catch (error) {
    throw new Error(`${method} ${path} failed: ${error}`, { cause: error });
  }

  const unexpected = (reason: string) => {
    const excerpt = text.replaceAll(sessionToken, "<redacted>").replace(/\s+/g, " ").slice(0, 200);
    return new Error(`${method} ${path}: ${reason}, got status ${response.status}, body: ${excerpt}`);
  };

  if (response.status !== expectedStatus) throw unexpected(`expected status ${expectedStatus}`);
  // Reading the body as text preserves the original response for error reporting.
  try {
    return JSON.parse(text);
  } catch {
    throw unexpected("expected JSON");
  }
}

export const getPortfolio = (address: string) =>
  request("GET", `/v3/portfolio/tokens/${address}?network=mainnet`, 200);

export const postBalances = (pubkeys: string[], expectedStatus = 200) =>
  request("POST", "/v2/portfolio/balances", expectedStatus, {
    pubkeys,
    currency: "usd",
    general: true,
    network: "mainnet",
  });
