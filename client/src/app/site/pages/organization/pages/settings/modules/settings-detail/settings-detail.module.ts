import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { OpenSlidesTranslationModule } from '@app/site/modules/translations';
import { DirectivesModule } from '@app/ui/directives';
import { HeadBarModule } from '@app/ui/modules/head-bar';
import { SearchSelectorModule } from '@app/ui/modules/search-selector';

import { IdentityMapperComponent } from './components/identity-mapper/identity-mapper.component';
import { OrganizationSettingsComponent } from './components/organization-settings/organization-settings.component';
import { SettingsDetailRoutingModule } from './settings-detail-routing.module';

@NgModule({
    declarations: [OrganizationSettingsComponent],
    imports: [
        CommonModule,
        SettingsDetailRoutingModule,
        MatFormFieldModule,
        MatInputModule,
        HeadBarModule,
        FormsModule,
        ReactiveFormsModule,
        MatSelectModule,
        MatCardModule,
        MatCheckboxModule,
        MatAutocompleteModule,
        OpenSlidesTranslationModule,
        DirectivesModule,
        SearchSelectorModule,
        IdentityMapperComponent
    ]
})
export class SettingsDetailModule {}
