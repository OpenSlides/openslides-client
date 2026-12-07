import { ChangeDetectionStrategy, Component, inject, OnInit, viewChild } from '@angular/core';
import { MatCard, MatCardContent } from '@angular/material/card';
import { MatCheckbox } from '@angular/material/checkbox';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatListOption, MatSelectionList } from '@angular/material/list';
import { AgendaItemType, ItemTypeChoices } from '@app/domain/models/agenda/agenda-item';
import {
    BaseSortTreeViewComponent,
    SortTreeFilterId,
    SortTreeFilterOption
} from '@app/ui/base/base-sort-tree-view-component';
import { HeadBarModule } from '@app/ui/modules/head-bar';
import { SortingTreeModule } from '@app/ui/modules/sorting/modules';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { BehaviorSubject, Observable } from 'rxjs';

import { StructureLevelControllerService } from '../../services/structure-level-controller.service';
import { ViewStructureLevel } from '../../view-models';

@Component({
    selector: `os-structure-level-list-sort`,
    templateUrl: `./structure-level-list-sort.component.html`,
    styleUrls: [`./structure-level-list-sort.component.scss`],
    imports: [MatCard, MatCardContent, SortingTreeModule, TranslatePipe, HeadBarModule, MatIcon],
    changeDetection: ChangeDetectionStrategy.Eager
})
export class StructureLevelListSortComponent extends BaseSortTreeViewComponent<ViewStructureLevel> implements OnInit {
    /**
     * All agendaItems sorted by their weight {@link ViewItem.weight}
     */
    public itemsObservable: Observable<ViewStructureLevel[]>;

    public readonly visibilitiesEl = viewChild<MatSelectionList>(`visibilities`);

    /**
     * These are the available options for filtering the nodes.
     * Adds the property `state` to identify if the option is marked as active.
     * When reset the filters, the option `state` will be set to `false`.
     */
    public filterOptions: SortTreeFilterOption[] = ItemTypeChoices.map(item => ({
        label: item.name,
        id: item.key,
        state: false
    }));

    /**
     * BehaviourSubject to get informed every time the filters change.
     */
    protected activeFilters = new BehaviorSubject<SortTreeFilterId[]>([]);

    protected override translate = inject(TranslateService);
    private slRepo = inject(StructureLevelControllerService);

    /**
     * Function to emit the active filters.
     * Filters will be stored in an array to prevent duplicated options.
     * Furthermore if the option is already included in this array, then it will be deleted.
     * This array will be emitted.
     *
     * @param filter Is the filter that was activated by the user.
     */
    public onFilterChange(filter: MatListOption[]): void {
        this.activeFilters.next(filter.map(f => f.value));
    }

    /**
     * OnInit method
     */
    public ngOnInit(): void {
        this.itemsObservable = this.slRepo.getViewModelListObservable();
        /**
         * Passes the active filters as an array to the subject.
         */
        const filter = this.activeFilters.subscribe((value: SortTreeFilterId[]) => {
            this.hasActiveFilter = value.length === 0 ? false : true;
            this.changeFilter.emit(
                (item: ViewStructureLevel): boolean => !(value.includes(item['type']) || value.length === 0)
            );
        });
        this.subscriptions.push(filter);
    }

    /**
     * Function to set the active filters to null.
     */
    public resetFilters(): void {
        for (const option of this.filterOptions) {
            option.state = false;
        }
        this.visibilitiesEl().deselectAll();
        this.activeFilters.next([]);
    }

    /**
     * Function to save the tree by click.
     */
    public async onSave(): Promise<void> {
        if (this.osSortTree) {
            const i = this.osSortTree.getTreeData();
            console.log(i);
            // await this.slRepo.sortItems(this.osSortTree.getTreeData());
            this.osSortTree.setSubscription();
        }
    }

    /**
     * Function to emit if the nodes should be expanded or collapsed.
     *
     * @param nextState Is the next state, expanded or collapsed, the nodes should be.
     */
    public override onStateChange(nextState: boolean): void {
        this.changeState.emit(nextState);
    }

    /**
     * Function, that returns an icon depending on the given tag.
     *
     * @param type of which the icon will be assigned to.
     *
     * @returns The icon it should be.
     */
    public getIcon(type: SortTreeFilterId): string {
        switch (type) {
            case AgendaItemType.COMMON:
                return `public`;
            case AgendaItemType.INTERNAL:
                return `visibility`;
            case AgendaItemType.HIDDEN:
                return `visibility_off`;
            default:
                return `public`;
        }
    }
}
