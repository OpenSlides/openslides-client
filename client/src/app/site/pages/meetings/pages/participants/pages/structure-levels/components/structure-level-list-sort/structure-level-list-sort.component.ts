import { ChangeDetectionStrategy, Component, effect, inject, Injector, OnInit, signal, viewChild } from '@angular/core';
import { MatCard, MatCardContent } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { MatListOption, MatSelectionList } from '@angular/material/list';
import { MatMenu, MatMenuModule } from '@angular/material/menu';
import {
    BaseSortTreeViewComponent,
    SortTreeFilterId,
    SortTreeFilterOption
} from '@app/ui/base/base-sort-tree-view-component';
import { HeadBarModule } from '@app/ui/modules/head-bar';
import { SortingTreeModule } from '@app/ui/modules/sorting/modules';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Observable } from 'rxjs';

import { StructureLevelControllerService } from '../../services/structure-level-controller.service';
import { ViewStructureLevel } from '../../view-models';

@Component({
    selector: `os-structure-level-list-sort`,
    templateUrl: `./structure-level-list-sort.component.html`,
    styleUrls: [`./structure-level-list-sort.component.scss`],
    imports: [
        MatCard,
        MatCardContent,
        SortingTreeModule,
        TranslatePipe,
        HeadBarModule,
        MatIcon,
        MatSelectionList,
        MatMenuModule,
        MatListOption,
        MatMenu
    ],
    changeDetection: ChangeDetectionStrategy.Eager
})
export class StructureLevelListSortComponent extends BaseSortTreeViewComponent<ViewStructureLevel> implements OnInit {
    public readonly visibilitiesEl = viewChild<MatSelectionList>(`visibilities`);
    /**
     * Signal to get informed every time the filters change.
     */
    protected activeFilters = signal<SortTreeFilterId[]>([]);

    /**
     * All structure levels
     */
    public itemsObservable: Observable<ViewStructureLevel[]>;

    /**
     * These are the available options for filtering the nodes.
     * Adds the property `state` to identify if the option is marked as active.
     * When reset the filters, the option `state` will be set to `false`.
     */
    public filterOptions: SortTreeFilterOption[];

    protected override translate = inject(TranslateService);
    private slRepo = inject(StructureLevelControllerService);
    private injector = inject(Injector);

    public ngOnInit(): void {
        this.itemsObservable = this.slRepo.getViewModelListObservable();
        this.itemsObservable.subscribe(items => {
            const colors = [...new Set(items.map(item => item.color))];
            this.filterOptions = colors.map(color => ({
                label: color,
                id: color,
                state: false
            }));
        });
        effect(
            () => {
                const filters = this.activeFilters();
                this.hasActiveFilter = filters.length > 0;
                this.changeFilter.emit((item: ViewStructureLevel): boolean => {
                    return filters.length > 0 && !filters.includes(item.color);
                });
            },
            { injector: this.injector }
        );
    }

    /**
     * Sets selected filters as active.
     *
     * @param filter Is the filter that was activated by the user.
     */
    public onFilterChange(filter: MatListOption[]): void {
        this.activeFilters.set(filter.map(f => f.value as SortTreeFilterId));
    }

    /**
     * Sets the active filters to null.
     */
    public resetFilters(): void {
        this.filterOptions.forEach(option => (option.state = false));
        this.visibilitiesEl().deselectAll();
        this.activeFilters.set([]);
    }

    /**
     * Saves the tree (useless for now, waiting for https://github.com/OpenSlides/openslides-backend/issues/3927)
     */
    public async onSave(): Promise<void> {
        if (this.osSortTree) {
            // await this.slRepo.sortItems(this.osSortTree.getTreeData());
            this.osSortTree.setSubscription();
        }
    }
}
