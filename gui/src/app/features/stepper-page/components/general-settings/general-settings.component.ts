import {ChangeDetectionStrategy, Component, inject, Input, OnInit} from '@angular/core';
import {AbstractControl, FormBuilder, ValidationErrors, Validators} from '@angular/forms';
import {DataGetterFirstApiService} from '../../../../core/services/data-getter-first-api.service';
import {Subscription} from 'rxjs';
import {DataSenderFirstApiService} from '../../../../core/services/data-sender-first-api.service';

import {distinctUntilChanged} from 'rxjs/operators';
import {NzMessageService} from 'ng-zorro-antd/message';
import {ContainerInfo} from '../../../../core/domain/models/container-info';

// the same range as in docker_sdk_api/shared/helpers/job_ports.py
const FIRST_JOB_PORT = 20000;
const LAST_JOB_PORT = 20999;

const EXCLUDED_CHARACTERS = /[/\\^\[\]|`]/;

@Component({
    selector: 'app-general-settings',
    templateUrl: './general-settings.component.html',
    styleUrl: './general-settings.component.css',
    standalone: false,
    changeDetection: ChangeDetectionStrategy.Eager
})

export class GeneralSettingsComponent implements OnInit {
    @Input() runningJobs: Array<ContainerInfo> = [];
    @Input() downloadableModelsKey: string[] = [];
    public availableGPUsKeys: Array<number> = [];
    public availableGPUsValues: Array<string> = [];
    public networksList: Array<string> = [];
    public checkpointsList: Array<string> = [];
    public checked = false;
    private checkpointsRequest?: Subscription;
    private portsRequest?: Subscription;

    private readonly fb = inject(FormBuilder).nonNullable;

    constructor(private dataGetterFirstApi: DataGetterFirstApiService,
                private message: NzMessageService,
                private dataSenderFirstApi: DataSenderFirstApiService) {
    }

    private static getRandomPort(): string {
        return (Math.floor(Math.random() * (LAST_JOB_PORT - FIRST_JOB_PORT + 1)) + FIRST_JOB_PORT).toString();
    }

    ngOnInit(): void {
        this.generalSettingsForm.controls.checkPoints.clearValidators();
        // the checkpoints belong to the previously selected network, submitting the form emits the same network again
        this.generalSettingsForm.controls.network_architecture.valueChanges
            .pipe(distinctUntilChanged())
            .subscribe(() => {
                this.checkpointsRequest?.unsubscribe();
                this.checkpointsList = [];
                this.generalSettingsForm.controls.checkPoints.setValue(null);
            });
        this.dataGetterFirstApi.getAvailableGPUs()
            .subscribe((availableGPUs) => {
                for (const [key, value] of Object.entries(availableGPUs)) {
                    this.availableGPUsKeys.push(Number(key));
                    this.availableGPUsValues.push(value);
                }
            }, (error) => this.message.error(error));
        this.dataGetterFirstApi.getAvailableNetworks()
            .subscribe((availableNetworks) => this.networksList = availableNetworks,
                (error) => this.message.error(error));
        this.chooseFreePorts();
    }

    private chooseFreePorts() {
        // the answer of a second request must not change the ports of a job that was already started
        if (this.portsRequest?.closed === false) {
            return;
        }
        this.portsRequest = this.dataGetterFirstApi.getUsedPorts()
            .subscribe((usedPorts: string[]) => {
                let randomPort: string;
                let randomTensorPort: string;
                do {
                    randomPort = GeneralSettingsComponent.getRandomPort();
                    randomTensorPort = GeneralSettingsComponent.getRandomPort();
                } while (!this.portsValid([randomPort, randomTensorPort], usedPorts));
                this.generalSettingsForm.controls.api_port.setValue(Number(randomPort));
                this.generalSettingsForm.controls.tensorboard_port.setValue(Number(randomTensorPort));
            }, (error) => this.message.error(error));
    }

    private portsValid(ports: string[], usedPorts: string[]) {
        // check for duplicates:
        if (new Set(ports).size !== ports.length) {
            return false;
        }
        // check is randomly generated ports are taken
        return !ports.some(port => usedPorts.indexOf(port) >= 0);
    }

    public excludedCharacters(val: KeyboardEvent) {
        if (EXCLUDED_CHARACTERS.test(val.key)) {
            val.preventDefault();
        }
    }

    public getCheckpoints() {
        if (!this.generalSettingsForm.getRawValue().network_architecture) {
            return;
        }
        const checkpoints = {
            network_architecture: this.generalSettingsForm.getRawValue().network_architecture
        };
        this.checkpointsRequest?.unsubscribe();
        this.checkpointsRequest = this.dataSenderFirstApi.modelCheckPoints(checkpoints)
            .subscribe(res => this.checkpointsList = res,
                (error) => this.message.error(error));
    }

    public checkPointsValidator() {
        if (this.checked) {
            this.generalSettingsForm.controls.checkPoints.setValidators([Validators.required]);
        } else {
            this.generalSettingsForm.controls.checkPoints.clearValidators();
        }
    }

    private readonly duplicatedNameValidator = (control: AbstractControl): ValidationErrors | null => {
        const duplicated = this.downloadableModelsKey.some(model => control.value === model.slice(0, -4))
            || this.runningJobs.some(job => control.value === job.name);
        return duplicated ? {duplicated: true} : null;
    }

    private readonly charactersValidator = (control: AbstractControl): ValidationErrors | null =>
        EXCLUDED_CHARACTERS.test(control.value) ? {characters: true} : null;

    // the validators above have to be initialized first
    public readonly generalSettingsForm = this.fb.group({
        name: ['', [Validators.required, this.duplicatedNameValidator, this.charactersValidator]],
        author: ['', [Validators.required, this.charactersValidator]],
        gpus: [[] as number[], [Validators.required]],
        api_port: [0, [Validators.min(FIRST_JOB_PORT)]],
        tensorboard_port: [0, [Validators.min(FIRST_JOB_PORT)]],
        network_architecture: ['', [Validators.required]],
        checkPoints: [null as string | null],
    });

    public submitForm(): boolean {
        if (this.generalSettingsForm.controls.api_port.invalid) {
            this.chooseFreePorts();
        }
        for (const control of Object.values(this.generalSettingsForm.controls)) {
            control.markAsDirty();
            control.updateValueAndValidity();
        }
        return this.generalSettingsForm.valid;
    }

    public isNotSelected(value: number): boolean {
        return !this.generalSettingsForm.getRawValue().gpus.includes(value);
    }
}
