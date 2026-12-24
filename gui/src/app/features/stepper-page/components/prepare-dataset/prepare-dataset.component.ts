import {ChangeDetectionStrategy, Component, inject, OnInit} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {DataGetterFirstApiService} from '../../../../core/services/data-getter-first-api.service';
import {DataSenderFirstApiService} from '../../../../core/services/data-sender-first-api.service';
import {DatasetLabelTypes} from '../../../../core/domain/models/dataset-label-types';
import {NzMessageService} from "ng-zorro-antd/message";

@Component({
    selector: 'app-prepare-dataset',
    templateUrl: './prepare-dataset.component.html',
    styleUrl: './prepare-dataset.component.css',
    standalone: false,
    changeDetection: ChangeDetectionStrategy.Eager
})
export class PrepareDatasetComponent implements OnInit {
    public readonly prepareDatasetForm = inject(FormBuilder).nonNullable.group({
        dataset_name: ['', [Validators.required]],
        dataset_label_type: ['', [Validators.required]],
        training: [80, [Validators.required]],
        testing: [20, [Validators.required]]
    });
    public availableFiles: string[] = [];
    public labelTypes: string[] = [];

    constructor(private dataGetterFirstApi: DataGetterFirstApiService,
                private message: NzMessageService,
                private dataSenderFirstApiService: DataSenderFirstApiService) {
    }

    ngOnInit(): void {
        this.dataGetterFirstApi.getDataSets().subscribe((availableFolders: string[]) => {
            availableFolders.sort();
            this.availableFiles = availableFolders;
        }, error => this.message.error(error));
    }

    parserPercent = (value: string) => parseInt(value, 10);

    public submitForm(): boolean {
        for (const control of Object.values(this.prepareDatasetForm.controls)) {
            control.markAsDirty();
            control.updateValueAndValidity();
        }
        return this.prepareDatasetForm.valid;
    }

    public changeTesting() {
        this.prepareDatasetForm.controls.testing.setValue(100 - this.prepareDatasetForm.getRawValue().training);
    }

    onDatasetFolderSelection() {
        this.labelTypes = [];
        this.prepareDatasetForm.controls.dataset_label_type.reset();
        if (!this.prepareDatasetForm.getRawValue().dataset_name) {
            return;
        }
        const datasetLabelTypes: DatasetLabelTypes = {
            dataset_name: this.prepareDatasetForm.getRawValue().dataset_name
        };
        this.dataSenderFirstApiService.labelTypes(datasetLabelTypes).subscribe(res => {
            this.labelTypes = res;
        }, error => this.message.error(error));
    }
}
