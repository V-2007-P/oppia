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
 * @fileoverview Utility class for translation submitters.
 */

import {expect, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import {
  CONTENT_TYPE_FILTER,
  ContributorFactory,
  getTranslationOpportunityCard,
  opportunityTranslateButtonSelector,
} from './contributor';
import {LoggedInUserFactory} from './logged-in-user';

const translateTextModalHeaderContainerSelector =
  '.e2e-test-translate-text-header-container';

const textToTranslateContainerSelector = '.oppia-text-to-translate-container';

const skipTranslationButtonSelector = '.e2e-test-skip-translation-button';
const translationInstructionSelector =
  '.oppia-translatable-text-section strong';
const textInputSelector = '.e2e-test-text-input';
const saveTranslationButtonSelector = '.e2e-test-save-button';
const closeTranslateModalButtonSelector = '.e2e-test-close-modal-button';

const toastMessageSelector = '.e2e-test-toast-message';
const translationSubmittedToastMessage = 'Submitted translation for review.';

const translateButtonClickAttempts = 3;
const translateModalTimeoutMsecs = 10000;

export class TranslationSubmitter extends BaseUser {
  /** Verifies the V2 submission confirmation toast. */
  async expectTranslationSubmittedToast(): Promise<void> {
    const submittedToast = this.page
      .locator(toastMessageSelector)
      .filter({hasText: translationSubmittedToastMessage})
      .last();
    await expect(submittedToast).toBeVisible();
  }

  /**
   * Clicks the translate button for the specified chapter and story.
   *
   * The opportunity list can re-render after filtering, so the opportunity
   * and translate button are located again on each attempt.
   *
   * @param chapterName - The name of the chapter.
   * @param storyName - The name of the story.
   */
  async clickOnTranslateButtonInTranslateTextTab(
    chapterName: string,
    storyName: string
  ): Promise<void> {
    for (let attempt = 1; attempt <= translateButtonClickAttempts; attempt++) {
      try {
        const opportunityItem = await getTranslationOpportunityCard(
          this.page,
          chapterName,
          storyName
        );

        const translateButton = opportunityItem
          .locator(opportunityTranslateButtonSelector)
          .first();

        await translateButton.waitFor({state: 'visible'});
        await translateButton.scrollIntoViewIfNeeded();
        await translateButton.click();

        await this.page
          .locator(translateTextModalHeaderContainerSelector)
          .waitFor({
            state: 'visible',
            timeout: translateModalTimeoutMsecs,
          });

        return;
      } catch (error) {
        if (attempt === translateButtonClickAttempts) {
          throw error;
        }
      }
    }
  }

  /**
   * Skips the current translation and loads the next translation.
   */
  async clickOnSkipTranslationButton(): Promise<void> {
    const textToTranslate = this.page.locator(textToTranslateContainerSelector);

    await textToTranslate.waitFor({state: 'visible'});

    const previousContent = await textToTranslate.textContent();

    const skipButton = this.page.locator(skipTranslationButtonSelector);

    await skipButton.waitFor({state: 'visible'});
    await skipButton.click();

    await expect(textToTranslate).not.toHaveText(previousContent ?? '');
  }

  /**
   * Skips forward in the translation modal until an item of the given content
   * type is shown.
   */
  async skipToTranslationItemOfContentType(
    contentType: string,
    maxSkips: number
  ): Promise<void> {
    const instructionsSeen: string[] = [];
    for (let skips = 0; skips <= maxSkips; skips++) {
      await expect(
        this.page.locator(textToTranslateContainerSelector)
      ).toBeVisible();
      const instructionLocator = this.page.locator(
        translationInstructionSelector
      );
      await expect(instructionLocator).toBeVisible();
      const instruction = (
        (await instructionLocator.textContent()) ?? ''
      ).trim();
      if (
        instruction.startsWith(`Please translate the given ${contentType} `)
      ) {
        return;
      }
      instructionsSeen.push(instruction);

      const skipVisible = await this.page
        .locator(skipTranslationButtonSelector)
        .isVisible()
        .catch(() => false);
      if (!skipVisible) {
        throw new Error(
          `Ran out of items before reaching a ${contentType} item. ` +
            `Items seen: ${instructionsSeen.join(' | ')}.`
        );
      }
      await this.clickOnSkipTranslationButton();
    }
    throw new Error(
      `No ${contentType} item was reached within ${maxSkips} skips. ` +
        `Items seen: ${instructionsSeen.join(' | ')}.`
    );
  }

  /**
   * Saves the current translation and waits for either the next item or modal close.
   */
  async saveTranslationAndMoveToNextItem(
    expectedToastMessage?: string
  ): Promise<boolean> {
    const sourceContainer = this.page.locator(textToTranslateContainerSelector);
    await expect(sourceContainer).toBeVisible();
    const contentBeforeSave = (await sourceContainer.textContent()) ?? '';
    const moreItemsRemain = await this.page
      .locator(skipTranslationButtonSelector)
      .isVisible()
      .catch(() => false);

    const saveButton = this.page.locator(saveTranslationButtonSelector);
    await expect(saveButton).toBeVisible();
    await saveButton.click();

    if (expectedToastMessage) {
      const toast = this.page
        .locator(toastMessageSelector)
        .filter({hasText: expectedToastMessage})
        .last();
      await expect(toast).toBeVisible();
    }

    if (!moreItemsRemain) {
      await expect(
        this.page.locator(translateTextModalHeaderContainerSelector)
      ).toBeHidden();
      return false;
    }

    await expect(sourceContainer).not.toHaveText(contentBeforeSave);
    return true;
  }

  /**
   * Submits one translation and closes the modal if more items remain.
   */
  async saveTranslationAndCloseModal(
    expectedToastMessage: string
  ): Promise<void> {
    if (await this.saveTranslationAndMoveToNextItem(expectedToastMessage)) {
      const closeButton = this.page.locator(closeTranslateModalButtonSelector);
      await expect(closeButton).toBeVisible();
      await closeButton.click();
      await expect(
        this.page.locator(translateTextModalHeaderContainerSelector)
      ).toBeHidden();
    }
  }

  /**
   * Navigates to the "Translate Text" tab and applies filters.
   */
  async navigateToTranslateTextTab(
    language: string,
    topicName: string,
    contentType?: CONTENT_TYPE_FILTER
  ): Promise<void> {
    const contributor = ContributorFactory(this.page);
    if (!this.page.url().includes('/contributor-dashboard')) {
      const loggedInUser = LoggedInUserFactory(this.page);
      await loggedInUser.navigateToContributorDashboardUsingProfileDropdown();
    }
    await this.page.mouse.move(0, 0);
    const activeTabLocator = this.page.locator('.e2e-test-active-tab-name');
    const isActiveTabVisible = await activeTabLocator
      .isVisible()
      .catch(() => false);
    const activeTabText = isActiveTabVisible
      ? await activeTabLocator.textContent({timeout: 1000}).catch(() => null)
      : null;
    if (activeTabText?.trim() !== 'Translate Text') {
      await contributor.switchToTabInContributionDashboard('Translate Text');
    }
    await contributor.selectLanguageFilter(language);
    await contributor.selectSubjectInTranslateTextTab(topicName);
    if (contentType) {
      await contributor.selectContentTypeFilter(contentType);
    }
  }

  /**
   * Submits translations for a lesson's metadata items.
   */
  async submitLessonMetadataTranslations(
    language: string,
    topicName: string,
    chapterName: string,
    lessonSubheading: string,
    metadata: {
      title: string;
      objective: string;
      tag?: string;
    }
  ): Promise<void> {
    await this.navigateToTranslateTextTab(
      language,
      topicName,
      CONTENT_TYPE_FILTER.LESSONS
    );
    await this.clickOnTranslateButtonInTranslateTextTab(
      chapterName,
      lessonSubheading
    );

    await this.skipToTranslationItemOfContentType('title', 15);
    const titleInput = this.page.locator(textInputSelector);
    await expect(titleInput).toBeVisible();
    await titleInput.fill(metadata.title);
    await this.saveTranslationAndMoveToNextItem();

    await this.skipToTranslationItemOfContentType('objective', 15);
    const objectiveInput = this.page.locator(textInputSelector);
    await expect(objectiveInput).toBeVisible();
    await objectiveInput.fill(metadata.objective);

    if (metadata.tag) {
      await this.saveTranslationAndMoveToNextItem(
        'Submitted translation for review.'
      );
      await this.skipToTranslationItemOfContentType('tag', 15);
      const tagInput = this.page.locator(textInputSelector);
      await expect(tagInput).toBeVisible();
      await tagInput.fill(metadata.tag);
    }

    await this.saveTranslationAndCloseModal(
      'Submitted translation for review.'
    );
  }

  /**
   * Submits translations for a skill's translatable items.
   */
  async submitSkillTranslations(
    language: string,
    topicName: string,
    skillName: string,
    skillSubheading: string,
    items: {
      type: string;
      text: string;
      html: boolean;
    }[]
  ): Promise<void> {
    const contributor = ContributorFactory(this.page);
    await this.navigateToTranslateTextTab(
      language,
      topicName,
      CONTENT_TYPE_FILTER.SKILLS
    );

    for (const item of items) {
      await this.clickOnTranslateButtonInTranslateTextTab(
        skillName,
        skillSubheading
      );
      await this.skipToTranslationItemOfContentType(item.type, 15);
      if (item.html) {
        await contributor.typeTextForRTE(item.text);
      } else {
        const plainInput = this.page.locator(textInputSelector);
        await expect(plainInput).toBeVisible();
        await plainInput.fill(item.text);
      }
      await this.saveTranslationAndCloseModal(
        'Submitted translation for review.'
      );
    }
  }
}

export const TranslationSubmitterFactory = (
  page: Page
): TranslationSubmitter => {
  return new TranslationSubmitter(page);
};
