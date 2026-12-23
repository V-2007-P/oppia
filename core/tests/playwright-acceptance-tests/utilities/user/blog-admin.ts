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
 * @fileoverview Blog Admin users utility file.
 */

import {expect, Page} from '@playwright/test';
import {BaseUser} from '../common/playwright-utils';
import {showMessage} from '../common/show-message';
import testConstants, {BLOG_RIGHTS, BlogRoles} from '../common/test-constants';

const blogAdminUrl = testConstants.URLs.BlogAdmin;

const roleSelectDropdown = 'select#label-target-update-form-role-select';
const roleUpdateUsernameInput = 'input#label-target-update-form-name';
const blogEditorUsernameInput = 'input#label-target-form-reviewer-username';
const maximumTagLimitInput = 'input#float-input';
const updateRoleButtonSelector = 'button.oppia-blog-admin-update-role-button';
const removeRoleButtonSelector =
  'button.oppia-blog-admin-remove-blog-editor-button';

const LABEL_FOR_SAVE_BUTTON = 'Save';

export class BlogAdmin extends BaseUser {
  /**
   * This function navigates to the blog admin page.
   */
  async navigateToBlogAdminPage(): Promise<void> {
    await this.goto(blogAdminUrl);
  }

  /**
   * This function assigns a user with a role from the blog admin page.
   */
  async assignUserToRoleFromBlogAdminPage(
    username: string,
    role: BlogRoles
  ): Promise<void> {
    await this.page.selectOption(roleSelectDropdown, role);
    await this.typeInInputField(roleUpdateUsernameInput, username);
    await this.clickOnElementWithSelector(updateRoleButtonSelector);

    await this.expectElementToBeClickable(updateRoleButtonSelector, false);
  }

  /**
   * Checks whether the Blog Admin role option is present in the role dropdown.
   * @param {boolean} visible - Whether the option should be present.
   */
  async expectBlogAdminRoleOptionVisibility(visible: boolean): Promise<void> {
    const blogAdminOption = this.page.locator(
      `${roleSelectDropdown} option[value="${BLOG_RIGHTS.BLOG_ADMIN}"]`
    );
    await expect(blogAdminOption).toHaveCount(visible ? 1 : 0);
  }

  /**
   * This function removes blog editor role from the given user.
   */
  async removeBlogEditorRoleFromUsername(username: string): Promise<void> {
    await this.goto(blogAdminUrl);
    await this.typeInInputField(blogEditorUsernameInput, username);
    await this.clickOnElementWithSelector(removeRoleButtonSelector);

    await this.expectElementToBeClickable(removeRoleButtonSelector, false);
  }

  /**
   * This function changes the blog tags limit.
   */
  async setMaximumTagLimitTo(limit: number): Promise<void> {
    await this.expectElementToBeVisible(maximumTagLimitInput);
    await this.clearAllTextFrom(maximumTagLimitInput);

    await this.typeInInputField(maximumTagLimitInput, limit.toString());
    await this.clickOnElementWithText(LABEL_FOR_SAVE_BUTTON);

    const savedToast = this.page.locator('.e2e-test-toast-message', {
      hasText: 'Data saved successfully.',
    });
    await savedToast.waitFor({state: 'visible'});
    if (this.isViewportAtMobileWidth()) {
      await savedToast.click();
    }
    await savedToast.waitFor({state: 'hidden'});
    showMessage(`Successfully updated the tag limit to ${limit}!`);
  }
}

export const BlogAdminFactory = (page: Page): BlogAdmin => {
  return new BlogAdmin(page);
};
