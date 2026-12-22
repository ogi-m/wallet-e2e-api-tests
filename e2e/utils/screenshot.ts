import { mkdir } from "node:fs/promises";
import path from "node:path";
import { browser } from "@wdio/globals";
import logger from "@wdio/logger";

const log = logger("e2e");
const SCREENSHOT_DIR = path.resolve("artifacts/screenshots");

export async function saveFailureScreenshot(testName: string): Promise<void> {
  // A screenshot problem is only logged, so it cannot replace the original test failure.
  try {
    const { browserName } = browser.capabilities;
    const safeTestName = testName.replace(/[^a-z0-9]+/gi, "-").slice(0, 80);
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const file = path.join(SCREENSHOT_DIR, `${browserName}_${safeTestName}_${timestamp}.png`);

    await mkdir(SCREENSHOT_DIR, { recursive: true });
    await browser.saveScreenshot(file);
    log.info(`Failure screenshot saved: ${file}`);
  } catch (error) {
    log.error(`Could not save the failure screenshot: ${error}`);
  }
}
