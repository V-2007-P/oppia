// Copyright 2026 The Oppia Authors. All Rights Reserved.
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS-IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * @fileoverview Release coordinator users utility file.
 */

import {expect, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import testConstants from '../common/test-constants';
import {showMessage} from '../common/show-message';

// URLs.
const releaseCoordinatorUrl = testConstants.URLs.ReleaseCoordinator;

const featuresTab = '.e2e-test-features-tab';
const mobileFeaturesTab = '.e2e-test-features-tab-mobile';
const mobileMiscTab = '.e2e-test-misc-tab-mobile';

// Selectors for mobile navigation.
const mobileNavBar = '.e2e-test-navbar-dropdown-toggle';

// Selectors for feature flags.
const saveButtonSelector = '.e2e-test-save-button';
const featureFlagNameSelector = '.e2e-test-feature-name';
const featureFlagDiv = '.e2e-test-feature-flag';
const enableFeatureSelector = '.e2e-test-value-selector';

// Selectors for misc tab and promo bar.
const navbarElementSelector = '.oppia-clickable-navbar-element';
const miscTabContainerSelector =
  '.e2e-test-release-coordiator-misc-tab-container';
const promoBarToggleSelector = 'mat-slide-toggle[formcontrolname="enabled"]';
const promoMessageInputSelector = 'input[formcontrolname="message"]';
const promoBarSaveButtonSelector =
  'button.e2e-test-release-coordinator-promo-bar-button';
const actionStatusMessageSelector = '.e2e-test-status-message';

export class ReleaseCoordinator extends BaseUser {
  /**
   * Navigates to the release coordinator page.
   */
  async navigateToReleaseCoordinatorPage(): Promise<void> {
    await this.goto(releaseCoordinatorUrl);
  }

  /**
   * Navigates to the Misc tab.
   */
  async navigateToMiscTab(): Promise<void> {
    if (this.isViewportAtMobileWidth()) {
      await this.expectElementToBeVisible(mobileNavBar);
      await this.clickOnElementWithSelector(mobileNavBar);
      await this.expectElementToBeVisible(mobileMiscTab);
      await this.clickOnElementWithSelector(mobileMiscTab);
    } else {
      const miscTab = this.page.locator(navbarElementSelector).nth(2);
      await miscTab.waitFor({state: 'visible'});
      await miscTab.click();
    }

    await this.expectElementToBeVisible(miscTabContainerSelector);
  }
  /**
   * This function enables a specific feature flag.
   * @param {string} featureName - The name of the feature flag to enable.
   * @param {boolean} enable - Whether to enable or disable the feature flag.
   */
  async enableFeatureFlag(
    featureName: string,
    enable: boolean = true
  ): Promise<void> {
    try {
      await this.goto(releaseCoordinatorUrl);
      if (this.isViewportAtMobileWidth()) {
        await this.expectElementToBeVisible(mobileNavBar);
        await this.clickOnElementWithSelector(mobileNavBar);
        await this.expectElementToBeVisible(mobileFeaturesTab);
        await this.clickOnElementWithSelector(mobileFeaturesTab);
      } else {
        await this.expectElementToBeVisible(featuresTab);
        await this.clickOnElementWithSelector(featuresTab);
      }
      await this.expectElementToBeVisible(featureFlagDiv);
      const featureFlags = await this.page.$$(featureFlagDiv);

      for (let i = 0; i < featureFlags.length; i++) {
        const featureFlagNameElement = await this.getElementInParent(
          featureFlagNameSelector,
          featureFlags[i]
        );
        const featureFlagName = await this.page.evaluate(
          element => element?.textContent?.trim() || '',
          featureFlagNameElement
        );

        if (featureFlagName === featureName) {
          const selectElement = await this.getElementInParent(
            enableFeatureSelector,
            featureFlags[i]
          );
          await selectElement.selectOption(enable ? '0: true' : '1: false');

          const saveButton = await this.getElementInParent(
            saveButtonSelector,
            featureFlags[i]
          );
          await this.clickOnElement(saveButton);

          // Wait for the save button in this feature's row to become disabled.
          // Other feature rows can already have disabled Save buttons.
          await this.expectElementToBeVisible(
            `${featureFlagDiv}:has([data-feature-flag-id="${featureName}"]) ${saveButtonSelector}[disabled]`
          );

          showMessage(
            `Feature flag: "${featureName}" has been enabled successfully.`
          );
          return;
        }
      }

      throw new Error(`Feature flag: "${featureName}" not found.`);
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error(
        `Failed to enable feature flag: "${featureName}". Error: ${err.message}`
      );
      throw err;
    }
  }

  /**
   * Toggles the promo bar and waits for its expected state.
   * @param {'enabled' | 'disabled'} expectedState - The expected state of the promo bar.
   */
  async togglePromoBar(
    expectedState: 'enabled' | 'disabled' = 'enabled'
  ): Promise<void> {
    const toggle = this.page.locator(promoBarToggleSelector);
    await toggle.waitFor({state: 'visible'});
    await toggle.click();

    const toggleInput = toggle.locator('input');
    if (expectedState === 'enabled') {
      await expect(toggleInput).toBeChecked();
    } else {
      await expect(toggleInput).not.toBeChecked();
    }
  }

  /**
   * Enters a message into the promo bar.
   * @param {string} promoMessage - The message to enter into the promo bar.
   */
  async enterPromoBarMessage(promoMessage: string): Promise<void> {
    const messageInput = this.page.locator(promoMessageInputSelector);
    await messageInput.waitFor({state: 'visible'});
    await messageInput.fill(promoMessage);

    await this.expectElementToBeClickable(promoBarSaveButtonSelector);
  }

  /**
   * Saves the promo bar message.
   */
  async savePromoBarMessage(): Promise<void> {
    await this.clickOnElementWithSelector(promoBarSaveButtonSelector);
    await this.expectElementToBeVisible(actionStatusMessageSelector);
    await this.expectTextContentToBe(actionStatusMessageSelector, 'Success!');
  }

  /**
   * Checks that the action status message matches the expected message.
   * @param {string} expectedMessage - The expected status message.
   */
  async expectActionStatusMessageToBe(expectedMessage: string): Promise<void> {
    await this.expectElementToBeVisible(actionStatusMessageSelector);
    await this.expectTextContentToBe(
      actionStatusMessageSelector,
      expectedMessage
    );
  }
}

export const ReleaseCoordinatorFactory = (page: Page): ReleaseCoordinator => {
  return new ReleaseCoordinator(page);
};
