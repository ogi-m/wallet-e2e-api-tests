import { $ } from "@wdio/globals";
import logger from "@wdio/logger";

const log = logger("e2e");

// Wallet rows have the test ID "li-wallets-{key}", where key is the full public key.
const ROW_PREFIX = "li-wallets-";
const ROW_SELECTOR = `[data-testid^="${ROW_PREFIX}"]`;

class WalletManagementPage {
  get avatar() { return $('[data-testid="wallet-picker-avatar"]'); }

  // Wallet list. The same wallet can also appear in Favorites and the header,
  // so everything here is scoped to the Recovery phrase group.
  get recoveryPhraseGroup() { return $('[data-testid="section-Recovery phrase"]'); }
  // Only for a new wallet: WebdriverIO's strict $ fails if several rows match. The spec also checks the count.
  get onlyWalletRow() { return this.recoveryPhraseGroup.$(ROW_SELECTOR); }
  // This is the group's three-dot menu. Each wallet row has a different one of its own.
  get groupOptionsButton() { return this.recoveryPhraseGroup.$('[data-testid="icon-btn-wallet-section-options"]'); }
  get showOrHideWalletsItem() { return $('[data-testid="li-recovery-phrase-show-or-hide"]'); }

  walletName(key: string) {
    return this.recoveryPhraseGroup.$(`[data-testid="${ROW_PREFIX}${key}"] [data-testid="text-wallet-name"]`);
  }

  // "Show or hide wallets" screen
  get showOrHideList() { return $('[data-testid="section-manage-recovery-phrase"]'); }
  get saveButton() { return $('[data-testid="btn-save"]'); }

  // Switches have no accessible name, so each one is found through its row. The virtualized list sets
  // the zero-based data-index, which stays tied to list position even when rows render late.
  walletSwitch(index: number) {
    return this.showOrHideList.$(`[data-index="${index}"] [role="switch"]`);
  }

  async open() {
    log.info("Open Wallet management from the header avatar");
    await this.avatar.waitForClickable();
    await this.avatar.click();
  }

  async openShowOrHideWallets() {
    log.info("Open Show or hide wallets from the Recovery phrase group menu");
    await this.groupOptionsButton.waitForClickable();
    await this.groupOptionsButton.click();
    await this.showOrHideWalletsItem.waitForClickable();
    await this.showOrHideWalletsItem.click();
  }

  async getShowOrHideKey(index: number): Promise<string> {
    const row = this.showOrHideList.$(`[data-index="${index}"] ${ROW_SELECTOR}`);
    await row.waitForDisplayed();
    return toWalletKey(await row.getAttribute("data-testid"));
  }

  async toggleWallet(index: number) {
    log.info(`Toggle the wallet at list position ${index + 1}`);
    await this.walletSwitch(index).waitForClickable();
    await this.walletSwitch(index).click();
  }

  async save() {
    log.info("Save the wallet selection");
    await this.saveButton.waitForClickable();
    await this.saveButton.click();
  }

  /** Full keys of the wallets displayed in the Recovery phrase group right now. Rows hidden in the DOM do not count. */
  async getVisibleWalletKeys(): Promise<string[]> {
    const keys: string[] = [];
    for (const row of await this.recoveryPhraseGroup.$$(ROW_SELECTOR)) {
      if (await row.isDisplayed()) keys.push(toWalletKey(await row.getAttribute("data-testid")));
    }
    return keys;
  }
}

function toWalletKey(testId: string | null): string {
  if (!testId?.startsWith(ROW_PREFIX)) throw new Error(`Unexpected wallet row test ID: ${testId}`);
  return testId.slice(ROW_PREFIX.length);
}

export default new WalletManagementPage();
