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
 * @fileoverview Acceptance test from E2E Migration Doc
 * https://docs.google.com/spreadsheets/d/1IrxN13IC5xwWdAFnGMu_4p3FU1ADL4QO-eLZIuTowIA/edit?gid=888982708#gid=888982708
 *
 * LI.10. Play a collection
 */

import {test} from '@playwright/test';
import {UserFactory} from '../../utilities/common/user-factory';
import testConstants from '../../utilities/common/test-constants';
import {CollectionEditor} from '../../utilities/user/collection-editor';
import {ExplorationEditor} from '../../utilities/user/exploration-editor';
import {LoggedInUser} from '../../utilities/user/logged-in-user';
import {LoggedOutUser} from '../../utilities/user/logged-out-user';

const ROLES = testConstants.Roles;
const FIRST_EXPLORATION_TITLE = 'Positive Numbers';
const SECOND_EXPLORATION_TITLE = 'Negative Numbers';
const EXPLORATION_COMPLETION_TOAST_MESSAGE =
  'Congratulations! You have finished!';
const ALTERNATE_EXPLORATION_COMPLETION_TOAST_MESSAGE =
  'Congratulations for completing this lesson!';

test.describe.configure({mode: 'serial'});

test.describe('Logged-in Learner', function () {
  let collectionEditor: CollectionEditor & ExplorationEditor;
  let viewerUser: LoggedOutUser & LoggedInUser & ExplorationEditor;
  let explorationCreator: ExplorationEditor;

  test.beforeAll(async function ({browser}) {
    // Create the first and second explorations.
    explorationCreator = await UserFactory.createNewUser(
      'explorationCreatorLO13',
      'exploration_creator_lo13@example.com',
      browser
    );
    // TODO(#26642): Use a desktop viewport for setup because the Collection
    // Editor's Save Draft button is not visible on mobile viewports.
    if (process.env.MOBILE === 'true') {
      await explorationCreator.page.setViewportSize({width: 1280, height: 720});
    }
    const exploration1Id =
      await explorationCreator.createAndPublishExplorationWithCards(
        FIRST_EXPLORATION_TITLE,
        'Algebra',
        2
      );
    const exploration2Id =
      await explorationCreator.createAndPublishExplorationWithCards(
        SECOND_EXPLORATION_TITLE,
        'Algebra',
        1
      );

    // Create and publish a collection named "Numbers" with both explorations.
    collectionEditor = await UserFactory.createNewUser(
      'collectionEditorLO13',
      'collection_editor_lo13@example.com',
      browser,
      [ROLES.COLLECTION_EDITOR]
    );
    if (process.env.MOBILE === 'true') {
      await collectionEditor.page.setViewportSize({width: 1280, height: 720});
    }
    await collectionEditor.createAndPublishCollection(
      'Numbers',
      'End-to-end test for viewing a collection',
      'Algebra',
      [exploration1Id, exploration2Id]
    );

    // Create a logged-in user to view the collection. A logged-in user is
    // needed so that the backend tracks exploration completion, which is
    // required for the paw icon (completion marker) to appear.
    viewerUser = await UserFactory.createNewUser(
      'collectionViewerLO13',
      'collection_viewer_lo13@example.com',
      browser
    );
  });

  test('should be able to play a collection', async function () {
    // Navigate to community library via the "Learn" navbar.
    await viewerUser.navigateToCommunityLibraryOnNavbar();
    await viewerUser.expectCollectionToBeVisibleInLibrary('Numbers');
    await viewerUser.expectScreenshotToMatch(
      'communityLibraryWithNumbersCollection'
    );

    // Click on the "Numbers" collection.
    await viewerUser.navigateToCollectionFromLibrary('Numbers');

    // Verify "Begin Numbers:" and both explorations are visible.
    await viewerUser.expectBeginCollectionButtonToBePresent('Numbers');
    await viewerUser.expectExplorationToBeListedInCollection(
      FIRST_EXPLORATION_TITLE
    );
    await viewerUser.expectExplorationToBeListedInCollection(
      SECOND_EXPLORATION_TITLE
    );

    // Play the "Positive Numbers" exploration.
    await viewerUser.navigateToExplorationFromCollection(
      FIRST_EXPLORATION_TITLE
    );
    await viewerUser.expectContinueToNextCardButtonToBePresent();
    await viewerUser.continueToNextCardAsLoggedOutUser();
    // Verify exploration completion toast message is visible.
    await viewerUser.expectExplorationCompletionToastMessageWithFallback(
      EXPLORATION_COMPLETION_TOAST_MESSAGE,
      ALTERNATE_EXPLORATION_COMPLETION_TOAST_MESSAGE
    );

    // Navigate back to the collection page and verify the paw icon
    // (completion marker) appears for "Positive Numbers".
    await viewerUser.clickBackToCollectionButton();
    await viewerUser.expectPawIconVisibleForExploration(0);

    // Change language to Spanish and verify footer text.
    await viewerUser.changeSiteLanguage('es');
    await viewerUser.navigateToCollectionPage();
    await viewerUser.expectShareCollectionFooterText(
      'COMPARTIR ESTA COLECCIÓN'
    );
  });

  test.afterAll(async function () {
    await UserFactory.closeAllBrowsers();
  });
});
