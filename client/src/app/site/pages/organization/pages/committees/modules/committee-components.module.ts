import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterModule } from '@angular/router';
import { DirectivesModule } from '@app/ui/directives';
import { ChipComponent } from '@app/ui/modules/chip';
import { IconContainerComponent } from '@app/ui/modules/icon-container';

import { MeetingTimeComponent } from '../../../../../../ui/modules/meeting-time/meeting-time.component';
import { OpenSlidesTranslationModule } from '../../../../../modules/translations/openslides-translation.module';
import { CommitteeMeetingPreviewComponent } from './committee-meeting-preview/committee-meeting-preview.component';
import { CommitteeMetaInfoComponent } from './committee-meta-info/committee-meta-info.component';
import { CommitteeComponentsServiceModule } from './services/committee-components-service.module';
import { MatCheckboxModule } from '@angular/material/checkbox';

const DECLARATIONS = [CommitteeMetaInfoComponent, CommitteeMeetingPreviewComponent];

@NgModule({
    declarations: DECLARATIONS,
    exports: DECLARATIONS,
    imports: [
        CommonModule,
        CommitteeComponentsServiceModule,
        MatCardModule,
        MatDividerModule,
        MatIconModule,
        MatMenuModule,
        MatBadgeModule,
        MatButtonModule,
        MatTooltipModule,
        MatFormFieldModule,
        MatCheckboxModule,
        RouterModule,
        OpenSlidesTranslationModule,
        MeetingTimeComponent,
        DirectivesModule,
        ChipComponent,
        IconContainerComponent
    ]
})
export class CommitteeComponentsModule {}
