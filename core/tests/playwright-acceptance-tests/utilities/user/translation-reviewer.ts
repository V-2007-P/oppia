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
 * @fileoverview Utility class for translation reviewer.
 */

import {ElementHandle, Page} from '@playwright/test';
import {Contributor} from './contributor';
import {showMessage} from '../common/show-message';

const opportunityItemSelector = '.e2e-test-opportunity-list-item';
const opportunityItemHeadingSelector =
  '.e2e-test-opportunity-list-item-heading';
const opportunitySubHeadingSelector =
  '.e2e-test-opportunity-list-item-subheading';
const opportunityTranslateButtonSelector =
  '.e2e-test-opportunity-list-item-button';
const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';
const backToLessonButtonSelector = '.e2e-test-back-to-lesson-button';
const modalHeaderSelector = '.e2e-test-modal-header';
const reviewCommentInputSelector = '.e2e-test-suggestion-review-message';
const acceptTranslationButtonSelector = '.e2e-test-translation-accept-button';
const rejectTranslationButtonSelector = '.e2e-test-translation-reject-button';
const reviewContentContainerSelector = '.e2e-test-review-content-container';
const reviewModalContainerSelector = '.e2e-test-translation-review-modal';

// How long to wait when checking whether the review modal is still open after
// a suggestion has been resolved. The modal closes without a request of its
// own, so this only has to cover a render.
const reviewModalProbeTimeoutMsecs = 2000;

// The suggestion list reloads itself shortly after it first renders, which
// detaches the rows a search was holding. The search is therefore retried, and
// three attempts spaced by the delay below comfortably outlast that reload
// while still failing quickly when the row genuinely is not there.
const opportunityCardSearchAttempts = 3;
const opportunityCardSearchRetryDelayMsecs = 1000;

export class TranslationReviewer extends Contributor {
  /**
   * Clicks on the translate/review button for an opportunity in the
   * translation review tab.
   * @param {string} chapterName - The name of the chapter.
   * @param {string} storyName - The name of the story.
   */
  async clickOnTranslateButtonInTranslateTextTabInTranslationReview(
    chapterName: string,
    storyName: string
  ): Promise<void> {
    const initBackToLessonButtonVisible = await this.isElementVisible(
      backToLessonButtonSelector
    );

    const opportunityItem = await this.getTranslationOpportunityCard(
      chapterName,
      storyName
    );
    // Click on translate button in the opportunity item.
    const translateButton = await opportunityItem.waitForSelector(
      opportunityTranslateButtonSelector
    );
    if (!translateButton) {
      throw new Error(
        `Translate button for chapter ${chapterName} and story ${storyName} not found.`
      );
    }
    await translateButton.evaluate(el => (el as HTMLElement).click());

    // Verify that the translation review view is opened.
    const backToLessonButtonVisible = await this.isElementVisible(
      backToLessonButtonSelector
    );
    const commonModalHeaderVisible =
      await this.isElementVisible(modalHeaderSelector);
    const translateTextModalHeaderVisible = await this.isElementVisible(
      translateTextModalHeaderContainerSelector
    );
    if (
      backToLessonButtonVisible === initBackToLessonButtonVisible &&
      !commonModalHeaderVisible &&
      !translateTextModalHeaderVisible
    ) {
      throw new Error('Translate/Review button not clicked properly.');
    }
  }

  /**
   * Returns the opportunity card for the given chapter and story.
   * @param {string} heading - The name of the chapter.
   * @param {string} subheading - The subheading of the opportunity.
   * @returns {Promise<ElementHandle<Element>>} The opportunity card element.
   */
  async getTranslationOpportunityCard(
    heading: string,
    subheading: string
  ): Promise<ElementHandle<Element>> {
    let opportunityItem: ElementHandle<Element> | null = null;

    for (let attempt = 1; attempt <= opportunityCardSearchAttempts; attempt++) {
      try {
        await this.expectElementToBeVisible(opportunityItemSelector);
        const opportunityItems = await this.page.$$(opportunityItemSelector);

        for (const opportunityItemElement of opportunityItems) {
          const {headingTitle, headingText, subheadingTitle, subheadingText} =
            await opportunityItemElement.evaluate(
              (
                el: Element,
                {
                  headingSel,
                  subheadingSel,
                }: {headingSel: string; subheadingSel: string}
              ) => {
                const headingEl = el.querySelector(headingSel);
                const subheadingEl = el.querySelector(subheadingSel);
                return {
                  headingTitle: headingEl?.getAttribute('title')?.trim(),
                  headingText: headingEl?.textContent?.trim(),
                  subheadingTitle: subheadingEl?.getAttribute('title')?.trim(),
                  subheadingText: subheadingEl?.textContent?.trim(),
                };
              },
              {
                headingSel: opportunityItemHeadingSelector,
                subheadingSel: opportunitySubHeadingSelector,
              }
            );

          const matchesHeading =
            headingTitle === heading || headingText === heading;
          const matchesSubheading = Boolean(
            (subheadingTitle && subheadingTitle.includes(subheading)) ||
              (subheadingText && subheadingText.includes(subheading))
          );

          if (matchesHeading && matchesSubheading) {
            opportunityItem = opportunityItemElement;
            break;
          }
        }
        if (opportunityItem) {
          break;
        }
      } catch (error) {
        // A row that the reload detached mid-search is retried rather than
        // reported, since the list is about to render the same row again.
        if (
          error instanceof Error &&
          (error.message.includes('detached') ||
            error.message.includes('Execution context was destroyed'))
        ) {
          continue;
        }
        throw error;
      }

      await this.page.waitForTimeout(opportunityCardSearchRetryDelayMsecs);
    }

    if (!opportunityItem) {
      throw new Error(
        `Opportunity item for chapter ${heading} and story ${subheading} not found.`
      );
    }
    return opportunityItem;
  }

  /**
   * Starts a translation review.
   * @param {string} chapterName - The name of the chapter/content.
   * @param {string} subheading - The subheading of the opportunity.
   */
  async startTranslationReview(
    chapterName: string,
    subheading: string
  ): Promise<void> {
    const opportunityItem = await this.getTranslationOpportunityCard(
      chapterName,
      subheading
    );

    if (this.isViewportAtMobileWidth()) {
      await opportunityItem.evaluate(el => (el as HTMLElement).click());
    } else {
      const translateButton = await opportunityItem.waitForSelector(
        opportunityTranslateButtonSelector
      );
      if (!translateButton) {
        throw new Error(
          `Translate button for chapter ${chapterName} and story ${subheading} not found.`
        );
      }
      await translateButton.evaluate(el => (el as HTMLElement).click());
    }

    await this.expectModalTitleToBe('Review Translation Contributions');
  }

  /**
   * Adds a translation review.
   * @param {'accept' | 'reject'} reviewType - The type of the review to add.
   * @param {string} reviewMessage - The message to add to the review.
   */
  async submitTranslationReview(
    reviewType: 'accept' | 'reject',
    reviewMessage?: string
  ): Promise<void> {
    await this.reviewActiveSuggestion(reviewType, reviewMessage);
  }

  /**
   * Reviews the suggestion the modal is showing, then waits for the modal to
   * either move on to the next suggestion or close.
   * @param {'accept' | 'reject'} reviewType - The type of the review to submit.
   * @param {string} reviewMessage - The message to add to the review, if any.
   * @param {string} expectedToastMessage - The toast the review is expected to raise.
   * @returns {Promise<boolean>} Whether the modal is still open on a following suggestion.
   */
  private async reviewActiveSuggestion(
    reviewType: 'accept' | 'reject',
    reviewMessage?: string,
    expectedToastMessage?: string
  ): Promise<boolean> {
    const buttonSelector =
      reviewType === 'accept'
        ? acceptTranslationButtonSelector
        : rejectTranslationButtonSelector;
    if (reviewMessage) {
      await this.expectElementToBeVisible(reviewCommentInputSelector);
      await this.typeInInputField(reviewCommentInputSelector, reviewMessage);
    }

    await this.expectElementToBeVisible(reviewContentContainerSelector);
    const contentBeforeReview = await this.page.$eval(
      reviewContentContainerSelector,
      el => el.textContent
    );

    await this.pressReviewButton(buttonSelector);
    if (expectedToastMessage) {
      await this.expectToastMessage(expectedToastMessage);
    }

    const modalIsStillOpen = await this.isElementVisible(
      reviewModalContainerSelector,
      true,
      reviewModalProbeTimeoutMsecs
    );
    if (!modalIsStillOpen) {
      return false;
    }

    // The modal stays on the suggestion just reviewed until the next one has
    // loaded, and its review buttons stay disabled for that whole time, so
    // whatever follows waits for the content to change first.
    await this.page.waitForFunction(
      ({
        selector,
        previousContent,
      }: {
        selector: string;
        previousContent: string;
      }) => {
        const element = document.querySelector(selector);
        return element === null || element.textContent !== previousContent;
      },
      {
        selector: reviewContentContainerSelector,
        previousContent: contentBeforeReview ?? '',
      }
    );
    showMessage('Moved to next translation suggestion in review modal.');
    return true;
  }

  /**
   * Presses an accept or reject button in the review modal.
   * @param {string} buttonSelector - The review button to press.
   */
  private async pressReviewButton(buttonSelector: string): Promise<void> {
    await this.page.waitForFunction((selector: string) => {
      const button = document.querySelector(
        selector
      ) as HTMLButtonElement | null;
      return button !== null && !button.disabled;
    }, buttonSelector);

    const button = await this.page.waitForSelector(buttonSelector);
    if (!button) {
      throw new Error(`The review button ${buttonSelector} was not found.`);
    }
    await button.evaluate(el => (el as HTMLElement).click());
  }
}

export const TranslationReviewerFactory = (page: Page): TranslationReviewer =>
  new TranslationReviewer(page);
