import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    EventEmitter,
    inject,
    Input,
    OnInit,
    Output,
    viewChild
} from '@angular/core';
import { FormsModule, ReactiveFormsModule, UntypedFormBuilder, UntypedFormGroup } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Id } from '@app/domain/definitions/key-types';
import { Identifiable } from '@app/domain/interfaces';
import { toBase64 } from '@app/infrastructure/utils';
import { ViewMediafile } from '@app/site/pages/meetings/pages/mediafiles';
import { BaseUiComponent } from '@app/ui/base/base-ui-component';
import { TranslatePipe } from '@ngx-translate/core';
import { Observable } from 'rxjs';

import { PipesModule } from '../../pipes/pipes.module';
import { FileData } from '../file-upload/components/file-upload/file-upload.component';
import { FileUploadModule } from '../file-upload/file-upload.module';
import { SearchSelectorModule } from '../search-selector/search-selector.module';

let uniqueCounter = 0;

export interface UploadSuccessEvent {
    uploadedIds: Id[];
    parentId: Id;
}

@Component({
    selector: `os-media-upload-content`,
    templateUrl: `./media-upload-content.component.html`,
    styleUrls: [`./media-upload-content.component.scss`],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        FormsModule,
        ReactiveFormsModule,
        MatIconModule,
        MatInputModule,
        MatFormFieldModule,
        PipesModule,
        SearchSelectorModule,
        FileUploadModule,
        TranslatePipe
    ]
})
export class MediaUploadContentComponent extends BaseUiComponent implements OnInit {
    public titleInput = viewChild<ElementRef<HTMLInputElement>>('inputTitle');

    /**
     * Determine wether to show the progress bar
     */
    public showProgress = false;

    /**
     * Determine if uploading should happen parallel or synchronously.
     * Synchronous uploading might be necessary if we see that stuff breaks
     */
    @Input()
    public parallel = false;

    @Input()
    public directoryId: number | null | undefined;

    @Input()
    public directories: Observable<ViewMediafile[]> | ViewMediafile[] = [];

    @Input()
    public uploadFn: (file: any) => Promise<Identifiable> = async () => ({ id: 0 });

    /**
     * Set if an error was detected to prevent automatic navigation
     */
    public errorMessage: string | null = null;

    /**
     * Emits an event on success
     */
    @Output()
    public uploadSuccessEvent = new EventEmitter<UploadSuccessEvent>();

    /**
     * Emits an error event
     */
    @Output()
    public errorEvent = new EventEmitter<string>();

    public directorySelectionForm: UntypedFormGroup;

    private formBuilder = inject(UntypedFormBuilder);

    /**
     * Init
     * Creates a new uploadList as consumable data source
     */
    public async ngOnInit(): Promise<void> {
        // Initialize the form here to have already the directory id and current directory
        this.directorySelectionForm = this.formBuilder.group({
            directoryId: this.directoryId || 0
        });
        // detect changes in the form
        this.subscriptions.push(
            this.directorySelectionForm.valueChanges.subscribe(formResult => {
                this.directoryId = formResult.directoryId;
            })
        );
    }

    /**
     * Returns the filetype from the file or a generic "File", if the type could
     * not be determinated.
     *
     * @param file The file to get the type from.
     */
    public getFiletype(file: File): string {
        return file.type || `File`;
    }

    /**
     * Change event to adjust the title
     *
     * @param newTitle the new title
     * @param file the given file
     */
    public onChangeTitle(newTitle: string, file: FileData): void {
        file.title = newTitle;
    }

    public getFileName(file: FileData): { title: string; extension: string } {
        const name = file.mediafile.name;
        const lastDot = name.lastIndexOf('.');
        return {
            title: lastDot > 0 ? name.substring(0, lastDot) : name,
            extension: lastDot > 0 ? name.substring(lastDot + 1) : ''
        };
    }

    public uploadSucceeded(uploadedIds: Id[]): void {
        this.uploadSuccessEvent.emit({ uploadedIds, parentId: this.directoryId });
    }

    public getUploadFileFn(): (file: FileData) => Promise<Identifiable> {
        return async file => {
            file.mediafile = new File(
                [file.mediafile],
                this.titleInput().nativeElement.value + '.' + this.getFileName(file).extension,
                { type: file.mediafile.type }
            );
            const payload = {
                filename: file.mediafile.name,
                file: await toBase64(file.mediafile),
                title: file.title,
                parent_id: this.directoryId,
                access_group_ids: file[`form`].value.access_group_ids || []
            };
            return await this.uploadFn(payload);
        };
    }

    public getAddFileFn(): (file: File) => FileData {
        return file => ({
            id: ++uniqueCounter,
            mediafile: file,
            title: file.name,
            form: this.formBuilder.group({
                access_group_ids: [[]]
            })
        });
    }
}
