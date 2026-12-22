import { parseArgs } from "node:util";
import logger from "@wdio/logger";
import { saveFailureScreenshot } from "./utils/screenshot.ts";

const log = logger("e2e");

// Read the CLI choices here because WDIO has no --browser option and its own --headless
// does not change Chrome or Firefox capabilities. strict: false lets WDIO's other flags through.
const { values } = parseArgs({
  options: {
    browser: { type: "string", default: "chrome" },
    headless: { type: "boolean", default: false },
  },
  strict: false,
});
const browserName = String(values.browser);
const headless = String(values.headless) === "true";

// Use WDIO's default temporary profiles to avoid reusing an onboarded session.
const browserCapabilities: Record<string, WebdriverIO.Capabilities> = {
  chrome: {
    browserName: "chrome",
    "goog:chromeOptions": {
      args: ["--lang=en-US", ...(headless ? ["--headless=new"] : [])],
    },
  },
  firefox: {
    browserName: "firefox",
    "moz:firefoxOptions": {
      args: headless ? ["-headless"] : [],
      prefs: { "intl.accept_languages": "en-US" },
    },
  },
};

const capabilities = browserCapabilities[browserName];
if (!capabilities) {
  throw new Error(`Unsupported browser "${browserName}". Use --browser=chrome or --browser=firefox.`);
}

export const config: WebdriverIO.Config = {
  runner: "local",
  specs: ["./specs/**/*.spec.ts"],
  maxInstances: 1,
  capabilities: [capabilities],

  // Driver commands stay quiet. Only the test's own "e2e" logger prints its actions.
  logLevel: "warn",
  // geckodriver reports Firefox's internal console noise as warnings, so only its errors are shown.
  logLevels: { e2e: "info", geckodriver: "error" },

  waitforTimeout: 10_000,
  framework: "mocha",
  mochaOpts: { ui: "bdd", timeout: 120_000 },
  reporters: ["spec"],

  before: async () => {
    // Resize through WebDriver because browser-specific size arguments behave differently in headless mode.
    await browser.setWindowSize(1280, 900);
    const { browserName: name, browserVersion } = browser.capabilities;
    log.info(`Running in ${name} ${browserVersion}, ${headless ? "headless" : "headed"}`);
  },

  afterTest: async (test, _context, { passed }) => {
    if (!passed) await saveFailureScreenshot(test.title);
  },
};
