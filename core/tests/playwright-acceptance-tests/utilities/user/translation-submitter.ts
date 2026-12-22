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
 * @fileoverview Utility class for translation submitter.
 */

import {Page} from '@playwright/test';
import {showMessage} from '../common/show-message';
import {Contributor} from './contributor';

const opportunityTranslateButtonSelector =
  '.e2e-test-opportunity-list-item-button';
const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';
const textToTranslateContainerSelector = '.oppia-text-to-translate-container';
const skipTranslationButtonSelector = '.e2e-test-skip-translation-button';
const rteEditorBodySelector = '.e2e-test-rte';

// Number of times a translate button click is attempted before giving up, and
// how long each attempt waits for the translation modal to open.
const translateButtonClickAttempts = 3;
const translateModalTimeoutMsecs = 10000;

export class TranslationSubmitter extends Contributor {
  /**
   * Clicks on the translate button in the Translate Text tab for the given
   * chapter and story, and waits for the translation modal to open.
   * @param {string} chapterName - The name of the chapter.
   * @param {string} storyName - The name of the story.
   */
  async clickOnTranslateButtonInTranslateTextTab(
    chapterName: string,
    storyName: string
  ): Promise<void> {
    // The opportunity list re-renders whenever the language filter changes, so
    // the opportunity is re-queried and clicked again if the modal does not
    // open within the timeout.
    for (let attempt = 1; attempt <= translateButtonClickAttempts; attempt++) {
      // Move the pointer off any open navigation menu so it closes before clicking.
      await this.page.mouse.move(0, 0);

      const opportunityItem = await this.expectOpportunityToBePresent(
        chapterName,
        storyName
      );
      if (!opportunityItem) {
        throw new Error(
          `Opportunity item for chapter ${chapterName} and story ${storyName} not found.`
        );
      }

      const translateButton = await opportunityItem.waitForSelector(
        opportunityTranslateButtonSelector
      );
      if (!translateButton) {
        throw new Error(
          `Translate button for chapter ${chapterName} and story ${storyName} not found.`
        );
      }

      if (this.isViewportAtMobileWidth()) {
        // Keep the button clear of the mobile sticky header before clicking.
        await translateButton.evaluate(el => el.scrollIntoView({block: 'end'}));
        await this.waitForElementToStabilize(translateButton);
        await this.waitForElementToBeClickable(translateButton);
        await translateButton.evaluate(el => (el as HTMLElement).click());
      } else {
        await this.clickOnElement(translateButton);
      }

      try {
        await this.page.waitForSelector(
          translateTextModalHeaderContainerSelector,
          {state: 'visible', timeout: translateModalTimeoutMsecs}
        );
        showMessage(
          `Element ${translateTextModalHeaderContainerSelector} is visible.`
        );
        return;
      } catch (error) {
        if (attempt === translateButtonClickAttempts) {
          throw error;
        }
        showMessage(
          `Translation modal did not open for chapter ${chapterName} and ` +
            `story ${storyName} on attempt ${attempt}. Retrying...`
        );
      }
    }
  }

  /**
   * Clicks on the skip translation button in the translation modal and waits
   * for the next translatable item to load.
   */
  async clickOnSkipTranslationButton(): Promise<void> {
    await this.expectElementToBeVisible(textToTranslateContainerSelector);
    const preClickContent = await this.page.evaluate((sel: string) => {
      return document.querySelector(sel)?.textContent ?? '';
    }, textToTranslateContainerSelector);

    await this.expectElementToBeVisible(skipTranslationButtonSelector);
    await this.clickOnElementWithSelector(skipTranslationButtonSelector);

    // Verify that the text to translate container is updated.
    await this.page.waitForFunction(
      ({sel, htmlContent}: {sel: string; htmlContent: string}) => {
        const content = document.querySelector(sel)?.textContent;
        return content !== htmlContent;
      },
      {
        sel: textToTranslateContainerSelector,
        htmlContent: preClickContent,
      }
    );
  }

  /**
   * Types the given text into the RTE editor in the translation modal.
   * @param {string} text - The text to type in the RTE editor.
   */
  async typeTextForRTE(text: string): Promise<void> {
    await this.expectElementToBeVisible(rteEditorBodySelector);
    const initialTextContent = await this.page.$eval(
      rteEditorBodySelector,
      el => (el as HTMLElement).textContent
    );
    const isRTEFocused = await this.isElementVisible(
      `${rteEditorBodySelector}.cke_focus`,
      true,
      5000
    );
    if (!isRTEFocused) {
      await this.clickOnElementWithSelector(rteEditorBodySelector);
    }

    await this.page.keyboard.type(`${text}\n`);

    await this.page.waitForFunction(
      ({
        selector,
        initialContent,
      }: {
        selector: string;
        initialContent: string | null;
      }) => {
        const element = document.querySelector(selector);
        return element?.textContent !== initialContent;
      },
      {selector: rteEditorBodySelector, initialContent: initialTextContent}
    );
  }
}

export const TranslationSubmitterFactory = (
  page: Page
): TranslationSubmitter => {
  return new TranslationSubmitter(page);
};
