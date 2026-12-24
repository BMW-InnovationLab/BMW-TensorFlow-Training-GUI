import {ChangeDetectionStrategy, Component, inject, Input, OnInit} from '@angular/core';
import {AbstractControl, FormBuilder, ValidationErrors, Validators} from '@angular/forms';
import {DataGetterFirstApiService} from '../../../../core/services/data-getter-first-api.service';
import {forkJoin, Observable, Observer} from 'rxjs';
import {DataSenderFirstApiService} from '../../../../core/services/data-sender-first-api.service';

import {distinctUntilChanged, tap} from 'rxjs/operators';
import {NzMessageService} from 'ng-zorro-antd/message';
import {ContainerInfo} from '../../../../core/domain/models/container-info';

// the same range as in docker_sdk_api/shared/helpers/job_ports.py
const FIRST_JOB_PORT = 20000;
const LAST_JOB_PORT = 20999;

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
    public containerNameDisabled = false;
    public gpusCountDisabled = false;
    public weightTypeDisabled = false;
    public networksDisabled = false;
    public checkpointsDisabled = false;
    public checked = false;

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
                this.checkpointsList = [];
                this.generalSettingsForm.controls.checkPoints.setValue(null);
            });
        forkJoin([
            this.dataGetterFirstApi.getAvailableGPUs()
                .pipe(tap((availableGPUs) => {
                    for (const [key, value] of Object.entries(availableGPUs)) {
                        this.availableGPUsKeys.push(Number(key));
                        this.availableGPUsValues.push(value);
                    }
                })),
            this.dataGetterFirstApi.getAvailableNetworks()
                .pipe(tap((availableNetworks: string[]) => this.networksList = availableNetworks)),
            this.dataGetterFirstApi.getUsedPorts()
                .pipe(tap((usedPorts: string[]) => {
                    let randomPort: string;
                    let randomTensorPort: string;
                    do {
                        randomPort = GeneralSettingsComponent.getRandomPort();
                        randomTensorPort = GeneralSettingsComponent.getRandomPort();
                    } while (!this.portsValid([randomPort, randomTensorPort], usedPorts));
                    this.generalSettingsForm.controls.api_port.setValue(Number(randomPort));
                    this.generalSettingsForm.controls.tensorboard_port.setValue(Number(randomTensorPort));
                }))
        ]).subscribe(() => {
        }, () => this.message.error('An error has occurred'));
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
        this.generalSettingsForm.controls.name.setAsyncValidators(this.userNameAsyncValidator);
        if (/[/\\^\[\]|`]/.test(val.key)) {
            val.preventDefault();
        }
    }

    public getCheckpoints() {
        const checkpoints = {
            network_architecture: this.generalSettingsForm.getRawValue().network_architecture
        };
        this.dataSenderFirstApi.modelCheckPoints(checkpoints)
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

    public userNameAsyncValidator = (control: AbstractControl): Observable<ValidationErrors | null> =>
        new Observable((observer: Observer<ValidationErrors | null>) => {
            const modelFound = this.downloadableModelsKey.find(model => control.value === model.slice(0, -4));
            const jobFound = this.runningJobs.find(job => control.value === job.name);
            if (modelFound || jobFound) {
                observer.next({error: true, duplicated: true});
            } else {
                this.generalSettingsForm.controls.name.clearAsyncValidators();
                observer.next(null);
            }
            observer.complete();
        })

    // the async validator above has to be initialized first
    public readonly generalSettingsForm = this.fb.group({
        name: ['', [Validators.required], [this.userNameAsyncValidator]],
        author: ['', [Validators.required]],
        gpus: [[] as number[], [Validators.required]],
        api_port: [0, [Validators.min(FIRST_JOB_PORT)]],
        tensorboard_port: [0, [Validators.min(FIRST_JOB_PORT)]],
        network_architecture: ['', [Validators.required]],
        checkPoints: [null as string | null],
    });

    public submitForm(): boolean {
        for (const control of Object.values(this.generalSettingsForm.controls)) {
            control.markAsDirty();
            control.updateValueAndValidity();
        }
        return this.generalSettingsForm.valid;
    }

    public isNotSelected(value: number): boolean {
        return !this.generalSettingsForm.getRawValue().gpus.includes(value);
    }

    public disableAllInputParams() {
        this.containerNameDisabled = true;
        this.gpusCountDisabled = true;
        this.weightTypeDisabled = true;
        this.networksDisabled = true;
        this.checkpointsDisabled = true;
    }
}
