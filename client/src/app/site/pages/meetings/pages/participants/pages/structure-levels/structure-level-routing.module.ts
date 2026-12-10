import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { StructureLevelListComponent } from './components/structure-level-list/structure-level-list.component';
import { StructureLevelListSortComponent } from './components/structure-level-list-sort/structure-level-list-sort.component';

const routes: Routes = [
    {
        path: ``,
        pathMatch: `full`,
        component: StructureLevelListComponent
    },
    {
        path: `sort`,
        component: StructureLevelListSortComponent
    }
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class StructureLevelRoutingModule {}
