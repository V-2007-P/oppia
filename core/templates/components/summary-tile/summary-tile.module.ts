// Copyright 2022 The Oppia Authors. All Rights Reserved.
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
 * @fileoverview Module for the summary components, sharing links, and
 * activity creation modals so lightweight pages do not pull in heavy editor
 * bundles (CKEditor, CodeMirror, Guppy).
 */

import 'zone.js';
import {CommonModule} from '@angular/common';
import {NgModule} from '@angular/core';
import {RouterModule} from '@angular/router';
import {NgbModalModule, NgbModule} from '@ng-bootstrap/ng-bootstrap';
import {TranslateModule} from '@ngx-translate/core';
import {ExplorationEmbedButtonModalComponent} from 'components/button-directives/exploration-embed-button-modal.component';
import {SharingLinksComponent} from 'components/common-layout-directives/common-elements/sharing-links.component';
import {StringUtilityPipesModule} from 'filters/string-utility-filters/string-utility-pipes.module';
import {SummarizeNonnegativeNumberPipe} from 'filters/summarize-nonnegative-number.pipe';
import {MaterialModule} from 'modules/material.module';
import {CreateActivityModalComponent} from 'pages/creator-dashboard-page/modal-templates/create-activity-modal.component';
import {UploadActivityModalComponent} from 'pages/creator-dashboard-page/modal-templates/upload-activity-modal.component';
import {CollectionSummaryTileComponent} from './collection-summary-tile.component';
import {ExplorationSummaryTileComponent} from './exploration-summary-tile.component';
import {TopicSummaryTileComponent} from './topic-summary-tile.component';

@NgModule({
  imports: [
    CommonModule,
    MaterialModule,
    NgbModalModule,
    NgbModule,
    RouterModule,
    StringUtilityPipesModule,
    TranslateModule,
  ],
  declarations: [
    CollectionSummaryTileComponent,
    CreateActivityModalComponent,
    ExplorationEmbedButtonModalComponent,
    ExplorationSummaryTileComponent,
    SharingLinksComponent,
    SummarizeNonnegativeNumberPipe,
    TopicSummaryTileComponent,
    UploadActivityModalComponent,
  ],
  exports: [
    CollectionSummaryTileComponent,
    CreateActivityModalComponent,
    ExplorationEmbedButtonModalComponent,
    ExplorationSummaryTileComponent,
    SharingLinksComponent,
    SummarizeNonnegativeNumberPipe,
    TopicSummaryTileComponent,
    UploadActivityModalComponent,
  ],
})
export class SummaryTilesModule {}
