import { randomUUID } from "node:crypto";
import { browser, expect } from "@wdio/globals";
import logger from "@wdio/logger";
import onboardingPage from "../pages/onboarding.page.ts";
import walletManagementPage from "../pages/walletManagement.page.ts";

const log = logger("e2e");

// Zero-based positions in "Show or hide wallets": 2 is the 3rd list item and 3 is the 4th.
const FIRST = 0;
const THIRD = 2;
const FOURTH = 3;

describe("Solflare wallet management", () => {
  it("shows the original wallet and two newly selected wallets in the recovery phrase list", async () => {
    // --- Create a disposable wallet ---
    await onboardingPage.open();
    await onboardingPage.clickGetStarted();
    // The current onboarding flow includes a wallet setup choice after "Get started".
    await onboardingPage.clickCreateNewWallet();

    await onboardingPage.enterPassword(`Aa1!${randomUUID()}`);
    await onboardingPage.acceptTerms();
    await expect(onboardingPage.termsCheckbox).toBeSelected();
    await onboardingPage.clickContinue();
    await expect(walletManagementPage.avatar).toBeDisplayed();

    // --- Wallet management shows the Main Wallet ---
    await walletManagementPage.open();
    await expect(walletManagementPage.onlyWalletRow).toBeDisplayed();
    const initialKeys = await walletManagementPage.getVisibleWalletKeys();
    expect(initialKeys).toHaveLength(1);
    const [mainKey] = initialKeys;
    await expect(walletManagementPage.walletName(mainKey)).toBeDisplayed();
    await expect(walletManagementPage.walletName(mainKey)).toHaveText("Main Wallet");

    // --- Show or hide wallets: the first switch is disabled and on ---
    await walletManagementPage.openShowOrHideWallets();
    expect(await walletManagementPage.getShowOrHideKey(FIRST)).toBe(mainKey);
    // The first switch is disabled only while it is the sole selected wallet.
    const firstSwitch = walletManagementPage.walletSwitch(FIRST);
    await expect(firstSwitch).toBeDisabled();
    await expect(firstSwitch).toHaveAttribute("aria-checked", "true");

    // --- Select the 3rd and 4th wallets and save ---
    const thirdKey = await walletManagementPage.getShowOrHideKey(THIRD);
    const fourthKey = await walletManagementPage.getShowOrHideKey(FOURTH);
    expect(thirdKey).not.toBe(mainKey);
    expect([mainKey, thirdKey]).not.toContain(fourthKey);

    await walletManagementPage.toggleWallet(THIRD);
    await walletManagementPage.toggleWallet(FOURTH);
    await expect(walletManagementPage.walletSwitch(THIRD)).toHaveAttribute("aria-checked", "true");
    await expect(walletManagementPage.walletSwitch(FOURTH)).toHaveAttribute("aria-checked", "true");
    await walletManagementPage.save();

    // --- Expected result: the original wallet and the two added wallets, nothing else ---
    const expectedKeys = [mainKey, thirdKey, fourthKey];
    await expectVisibleWallets(expectedKeys);

    // --- Verify that the selection persists after a page reload ---
    log.info("Reload the page");
    await browser.refresh();
    await expectVisibleWallets(expectedKeys);
  });
});

// Compares full keys because the app can renumber display names after Save ("Wallet 3" may become
// "Wallet 2"). Sorting ignores display order, and one comparison covers missing, extra and duplicate
// wallets. The list is read again on every attempt because it can still be loading.
async function expectVisibleWallets(expectedKeys: string[]) {
  log.info("Verify the wallets in the Recovery phrase group");
  await walletManagementPage.recoveryPhraseGroup.waitForDisplayed();
  await browser.waitUntil(async () => {
    const visibleKeys = await walletManagementPage.getVisibleWalletKeys();
    expect(visibleKeys.sort()).toEqual([...expectedKeys].sort());
    return true;
  });
}
