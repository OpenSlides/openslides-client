import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { Component, input, model, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * An editable list of strings.
 * Items are passed in via `[(items)]` two-way binding or separate `[items]` / `(itemsChange)`.
 *
 * Example:
 * ```html
 * <os-editable-list [(items)]="myItems" placeholder="Add option" />
 * ```
 */
@Component({
    selector: 'os-editable-list',
    imports: [
        DragDropModule,
        FormsModule,
        MatButtonModule,
        MatIconModule,
        MatInputModule,
        MatListModule,
        TranslatePipe
    ],
    templateUrl: './editable-list.component.html',
    styleUrl: './editable-list.component.scss'
})
export class EditableListComponent<T = string> {
    public items = model<T[]>([]);
    public placeholder = input<string>(`Add item`);
    public displayFn = input<(item: T) => string>(item => String(item));
    public trackByFn = input<(item: T) => unknown>(item => item);
    public showEdit = input<boolean>(false);
    public showAddInput = input<boolean>(true);
    public autoDelete = input<boolean>(true);

    public editItem = output<T>();
    public deleteItem = output<T>();
    public sorted = output<T[]>();

    public readonly inputValue = signal<string>(``);

    public addItem(): void {
        const val = this.inputValue().trim();
        if (!val) {
            return;
        }
        this.items.update(current => [...current, val as unknown as T]);
        this.inputValue.set(``);
    }

    public removeItem(item: T, index: number): void {
        this.deleteItem.emit(item);
        if (this.autoDelete()) {
            this.items.update(current => current.filter((_, i) => i !== index));
        }
    }

    public drop(event: CdkDragDrop<T[]>): void {
        if (event.previousIndex === event.currentIndex) {
            return;
        }
        let updated: T[] = [];
        this.items.update(current => {
            const copy = [...current];
            moveItemInArray(copy, event.previousIndex, event.currentIndex);
            updated = copy;
            return copy;
        });
        this.sorted.emit(updated);
    }
}
