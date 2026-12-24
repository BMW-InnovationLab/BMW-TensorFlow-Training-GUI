import {ChangeDetectionStrategy, Component, HostListener, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {PrepareDatasetComponent} from './components/prepare-dataset/prepare-dataset.component';
import {GeneralSettingsComponent} from './components/general-settings/general-settings.component';
import {HyperParametersComponent} from './components/hyper-parameters/hyper-parameters.component';
import {DataGetterFirstApiService} from '../../core/services/data-getter-first-api.service';
import {AddJob} from '../../core/domain/models/add-job';
import {DataSenderFirstApiService} from '../../core/services/data-sender-first-api.service';
import {RemoveJob} from '../../core/domain/models/remove-job';
import {BasicConfig} from '../../core/domain/models/basic-config';
import {DataSenderSecondApiService} from '../../core/services/data-sender-second-api.service';
import {
    AdvancedHyperParametersComponent
} from './components/advanced-hyper-parameters/advanced-hyper-parameters.component';
import {NzMessageService} from 'ng-zorro-antd/message';
import {Router} from '@angular/router';
import {ValidateDataset} from '../../core/domain/models/validate-dataset';
import {DataPreparation} from '../../core/domain/models/data-preparation';
import {ApiResponse} from '../../core/domain/models/api-response';
import {ConfigContent} from '../../core/domain/models/config-content';
import {ContentAdvanced} from '../../core/domain/models/content-advanced';
import {Observable, of, Subscription, throwError} from 'rxjs';
import {concatMap, finalize, retry, tap} from 'rxjs/operators';
import {HeaderTitle} from '../../core/domain/enums/header-title';
import {ContainerInfo} from '../../core/domain/models/container-info';
import {DefaultConfiguration} from '../../core/domain/models/default-configuration';
import {DownloadableModels} from '../../core/domain/models/downloadable-models';

@Component({
    selector: 'app-stepper-page',
    templateUrl: './stepper-page.component.html',
    styleUrl: './stepper-page.component.css',
    standalone: false,
    changeDetection: ChangeDetectionStrategy.Eager
})
export class StepperPageComponent implements OnInit, OnDestroy {
    @ViewChild(PrepareDatasetComponent) prepareDataset!: PrepareDatasetComponent;
    @ViewChild(GeneralSettingsComponent) generalSettings!: GeneralSettingsComponent;
    @ViewChild(HyperParametersComponent) hyperParameters!: HyperParametersComponent;
    @ViewChild(AdvancedHyperParametersComponent) advancedHyperParameters!: AdvancedHyperParametersComponent;
    public readonly title = HeaderTitle.CREATE;
    public current = 0;
    public step2PreviousButtonDisabled = false;
    public step2NextButtonLoading = false;
    public doneButtonLoading = false;
    public cancelButtonDisabled = false;
    public switchState = false;
    public allowMemoryGrowth = false;
    public hyperParametersHidden = false;
    public advancedHyperParametersHidden = true;
    public allJobs: Array<ContainerInfo> = [];
    public finishedJobs: Array<string> = [];
    public downloadableModels?: DownloadableModels;
    public mobile = false;
    public isCPU = false;
    numberOfClasses: number | null = null;
    configContent: ConfigContent = {
        network_architecture: '',
        model_name: ''
    };
    contentAdvanced: ContentAdvanced = {
        content: ''
    };
    private startedJobName = '';
    private destroyed = false;
    private validationRequest?: Subscription;
    private basicConfig: BasicConfig = {
        num_classes: null,
        batch_size: null,
        learning_rate: null,
        checkpoint_name: null,
        width: null,
        height: null,
        network_architecture: '',
        training_steps: 0,
        eval_steps: 0,
        name: '',
        allow_growth: false
    };

    constructor(private dataGetterFirstApi: DataGetterFirstApiService,
                private dataSenderFirstApi: DataSenderFirstApiService,
                private dataSenderSecondApi: DataSenderSecondApiService,
                private message: NzMessageService,
                private router: Router) {
    }

    @HostListener('window:resize')
    public updateScreenSettings() {
        this.mobile = window.screen.width < 769;
    }

    ngOnInit() {
        this.updateScreenSettings();
        this.getJobs();
        this.initPage();
    }

    ngOnDestroy() {
        this.destroyed = true;
        this.validationRequest?.unsubscribe();
    }

    // requests continue after the page was left, they must not take the user away from another page
    private showJobs() {
        if (!this.destroyed) {
            this.router.navigate(['/jobs']);
        }
    }

    private initPage() {
        // separate requests, one that fails must not cancel the other
        this.dataGetterFirstApi.getFinishedJobs()
            .subscribe((finishedJobs) => this.finishedJobs = finishedJobs, (error) => this.message.error(error));
        this.dataGetterFirstApi.getDownloadableModels()
            .subscribe((models) => this.downloadableModels = models, (error) => this.message.error(error));
    }

    private getJobs(): void {
        this.dataGetterFirstApi.getAllJobs()
            .subscribe((allJobs: ContainerInfo[]) => this.allJobs = allJobs,
                (error) => this.message.error(error));
    }

    private changeContent(): void {
        this.step2NextButtonLoading = false;
        this.step2PreviousButtonDisabled = this.current === 2;
    }

    public cancel(): void {
        const removeJob: RemoveJob = {
            name: this.startedJobName
        };
        this.dataSenderFirstApi.removeJob(removeJob)
            .subscribe(() => {
            }, (error) => this.message.error(error));
    }

    public pre(): void {
        this.current -= 1;
        this.changeContent();
    }

    private validateDataset() {
        const datasetValidation: ValidateDataset = {
            dataset_path: this.prepareDataset.prepareDatasetForm.getRawValue().dataset_name,
            labels_type: this.prepareDataset.prepareDatasetForm.getRawValue().dataset_label_type
        };
        this.step2NextButtonLoading = true;
        // the answer is only valid for the current values
        this.prepareDataset.setLocked(true);
        this.validationRequest = this.dataSenderFirstApi.validateDataset(datasetValidation)
            .pipe(finalize(() => {
                this.step2NextButtonLoading = false;
                this.prepareDataset.setLocked(false);
            }))
            .subscribe((res) => {
                if (!res.success) {
                    this.message.error('Dataset Invalid!');
                } else {
                    this.current += 1;
                    this.changeContent();
                }
            }, (error) => this.message.error(error));
    }

    private setHyperParameters(res: DefaultConfiguration) {
        this.hyperParameters.hyperParameterForm.controls.learning_rate.setValue(res.learning_rate);
        this.hyperParameters.hyperParameterForm.controls.batch_size.setValue(res.batch_size);
        this.hyperParameters.hyperParameterForm.controls.numberOfClasses.setValue(res.num_classes);
        this.hyperParameters.hyperParameterForm.controls.trainingSteps.setValue(res.training_steps);
        this.hyperParameters.hyperParameterForm.controls.evalSteps.setValue(res.eval_steps);
        this.advancedHyperParameters.advancedHyperParametersForm.controls
            .trainingSteps.setValue(res.training_steps);
        this.advancedHyperParameters.advancedHyperParametersForm
            .controls.evalSteps.setValue(res.eval_steps);
        this.numberOfClasses = res.num_classes;
    }

    private beginJob() {
        const newJob: AddJob = {
            name: this.generalSettings.generalSettingsForm.getRawValue().name,
            author: this.generalSettings.generalSettingsForm.getRawValue().author,
            gpus: this.generalSettings.generalSettingsForm.getRawValue().gpus,
            api_port: this.generalSettings.generalSettingsForm.getRawValue().api_port,
            tensorboard_port: this.generalSettings.generalSettingsForm.getRawValue().tensorboard_port,
            network_architecture: this.generalSettings.generalSettingsForm.getRawValue().network_architecture,
            dataset_path: this.prepareDataset.prepareDatasetForm.getRawValue().dataset_name
        };

        if (this.generalSettings.generalSettingsForm.getRawValue().gpus.includes(-1)) {
            this.isCPU = true;
        } else {
            this.isCPU = false;
        }

        this.configContent.network_architecture = this.generalSettings.generalSettingsForm.getRawValue().network_architecture;
        this.configContent.model_name = this.generalSettings.generalSettingsForm.getRawValue().name;
        this.startedJobName = newJob.name;
        this.generalSettings.generalSettingsForm.disable({emitEvent: false});
        this.step2PreviousButtonDisabled = true;
        this.step2NextButtonLoading = true;

        let jobStarted = false;
        this.dataSenderFirstApi.addJob(newJob)
            .pipe(concatMap((message) => {
                if (message.success) {
                    jobStarted = true;
                    return this.dataSenderSecondApi
                        .configurationDefault(this.configContent, this.generalSettings.generalSettingsForm.getRawValue().api_port)
                        .pipe(tap(res => this.setHyperParameters(res)), retry({count: 5, delay: 5000}));
                }
                return of(null);
            }))
            // .pipe(concatMap(_ => of('_').pipe(delay(5000))))
            .pipe(concatMap(_ => {
                return this.dataSenderSecondApi
                    .configurationContent(this.configContent, this.generalSettings.generalSettingsForm.getRawValue().api_port)
                    .pipe(tap((res: string) => {
                        this.advancedHyperParameters.advancedHyperParametersForm.controls.configContent
                            .setValue(res);
                    }));
            }))
            .subscribe(() => {
                if (this.generalSettings.generalSettingsForm.getRawValue().gpus.length === 2) {
                    this.hyperParameters.hyperParameterForm.controls.batch_size.setAsyncValidators(
                        [this.hyperParameters.checkIfIntValidator, this.hyperParameters.checkIfDivisibleByTwoValidator]
                    );
                }
                this.current += 1;
                this.changeContent();
                this.cancelButtonDisabled = false;
                this.doneButtonLoading = false;
                this.getJobs();
            }, (error) => {
                this.message.error(error);
                // a refused start must not stop a running job with the same name
                if (jobStarted) {
                    this.dataSenderFirstApi.removeJob({name: newJob.name}).subscribe();
                }
                this.showJobs();
            });
    }

    next(): void {
        if (this.step2NextButtonLoading) {
            return;
        }
        if (this.current === 0) {
            if (this.prepareDataset.submitForm()) {
                this.validateDataset();
            }
        } else if (this.current === 1) {
            if (this.generalSettings.submitForm()) {
                this.beginJob();
            }
        }
    }

    done(): void {
        // the values of the other mode must not be used when the visible form is invalid
        const advanced = this.switchState;
        const form = advanced ? this.advancedHyperParameters : this.hyperParameters;
        if (this.doneButtonLoading || !form.submitForm()) {
            return;
        }
        const apiPort = this.generalSettings.generalSettingsForm.getRawValue().api_port;
        const dataPreparation: DataPreparation = {
            labels_type: this.prepareDataset.prepareDatasetForm.getRawValue().dataset_label_type,
            split_percentage: this.prepareDataset.prepareDatasetForm.getRawValue().training / 100
        };
        this.basicConfig.learning_rate = Number(this.hyperParameters.hyperParameterForm.getRawValue().learning_rate);
        this.basicConfig.batch_size = Number(this.hyperParameters.hyperParameterForm.getRawValue().batch_size);
        this.basicConfig.num_classes = this.numberOfClasses;
        this.basicConfig.network_architecture = this.generalSettings.generalSettingsForm.getRawValue().network_architecture;
        this.basicConfig.training_steps = Number(this.hyperParameters.hyperParameterForm.getRawValue().trainingSteps);
        this.basicConfig.eval_steps = this.hyperParameters.hyperParameterForm.getRawValue().evalSteps;
        this.basicConfig.name = this.startedJobName;

        this.basicConfig.checkpoint_name = this.generalSettings.checked ?
            this.generalSettings.generalSettingsForm.getRawValue().checkPoints : null;

        if (this.generalSettings.generalSettingsForm.getRawValue().gpus.includes(-1)) {
            this.basicConfig.allow_growth = false;
        } else {
            this.basicConfig.allow_growth = this.allowMemoryGrowth;
        }

        const advancedConfig: BasicConfig = {
            allow_growth: this.basicConfig.allow_growth,
            batch_size: null,
            checkpoint_name: null,
            eval_steps: this.advancedHyperParameters.advancedHyperParametersForm.getRawValue().evalSteps,
            height: null,
            learning_rate: null,
            name: this.basicConfig.name,
            network_architecture: this.basicConfig.network_architecture,
            num_classes: null,
            width: null,
            training_steps: Number(this.advancedHyperParameters.advancedHyperParametersForm.getRawValue().trainingSteps)
        };

        let configuration: Observable<ApiResponse>;
        if (advanced) {
            this.contentAdvanced.content = this.advancedHyperParameters.advancedHyperParametersForm.getRawValue().configContent;
            configuration = this.dataSenderSecondApi.advancedConfigPost(this.contentAdvanced, apiPort);
        } else {
            configuration = this.dataSenderSecondApi.basicConfigPost(this.basicConfig, apiPort);
        }

        this.doneButtonLoading = true;
        this.dataSenderSecondApi.datasetPost(dataPreparation, apiPort)
            .pipe(
                concatMap(() => configuration),
                concatMap((message) => message.success ?
                    this.dataSenderSecondApi.startTraining(advanced ? advancedConfig : this.basicConfig, apiPort) :
                    throwError(() => 'Configuration Content Is Invalid!')),
                finalize(() => this.doneButtonLoading = false))
            .subscribe(() => {
                this.current += 1;
                this.changeContent();
                this.showJobs();
            }, (error) => this.message.error(error));
    }

    // switch between hyper and advanced hyper parameters
    public switch() {
        this.switchState = !this.switchState;
        this.hyperParametersHidden = this.switchState;
        this.advancedHyperParametersHidden = !this.switchState;
    }

    public getDownloadableModels() {
        return Object.keys(this.downloadableModels ?? {});
    }
}
