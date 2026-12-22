import { $, browser } from "@wdio/globals";
import logger from "@wdio/logger";

const log = logger("e2e");

class OnboardingPage {
  get getStartedButton() { return $('[data-testid="btn-get-started"]'); }
  get createNewWalletButton() { return $('[data-testid="btn-manual-create"]'); }
  get passwordForm() { return $('[data-testid="form-onboarding-set-password"]'); }
  get newPasswordInput() { return $('[data-testid="input-new-password"]'); }
  get repeatPasswordInput() { return $('[data-testid="input-repeat-password"]'); }
  get termsCheckbox() { return this.passwordForm.$('input[name="termsAccepted"]'); }
  get termsLabel() { return this.passwordForm.$('label[data-id="checkbox"]:has(input[name="termsAccepted"])'); }
  get continueButton() { return $('[data-testid="btn-continue"]'); }

  async open() {
    log.info("Open the onboarding page");
    await browser.url("https://solflare.com/onboard");
  }

  async clickGetStarted() {
    log.info("Click Get started");
    await this.getStartedButton.waitForClickable();
    await this.getStartedButton.click();
  }

  async clickCreateNewWallet() {
    log.info("Click Create new wallet");
    await this.createNewWalletButton.waitForClickable();
    await this.createNewWalletButton.click();
  }

  async enterPassword(password: string) {
    log.info("Enter and repeat the password");
    // Without mask, a failed command can print the typed text in its error message, even at log level "warn".
    await this.newPasswordInput.setValue(password, { mask: true });
    await this.repeatPasswordInput.setValue(password, { mask: true });
  }

  // The native checkbox is only about 1x1 px, so click its visible label as a user would.
  // The spec verifies the state on the checkbox itself.
  async acceptTerms() {
    log.info("Accept the Terms of Service");
    await this.termsLabel.click();
  }

  async clickContinue() {
    log.info("Click Continue");
    await this.continueButton.waitForClickable();
    await this.continueButton.click();
  }
}

export default new OnboardingPage();
