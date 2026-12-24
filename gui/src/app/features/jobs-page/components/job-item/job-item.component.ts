import {ChangeDetectionStrategy, Component, EventEmitter, Input, OnDestroy, OnInit, Output} from '@angular/core';
import {environment} from '../../../../../environments/environment';
import {finalize, map, switchMap} from 'rxjs/operators';
import {DownloadableModels} from '../../../../core/domain/models/downloadable-models';
import {DataSenderFirstApiService} from '../../../../core/services/data-sender-first-api.service';
import {DataGetterSecondApiService} from '../../../../core/services/data-getter-second-api.service';
import {TensorboardTabService} from '../../../../core/services/tensorboard-tab.service';
import {NzMessageService} from "ng-zorro-antd/message";
import {ContainerInfo} from "../../../../core/domain/models/container-info";
import {fromEvent, Observable, Subscription} from "rxjs";

@Component({
    selector: 'app-job-item',
    templateUrl: './job-item.component.html',
    styleUrl: './job-item.component.css',
    standalone: false,
    changeDetection: ChangeDetectionStrategy.Eager
})
export class JobItemComponent implements OnInit, OnDestroy {
    public readonly URL = environment.url + environment.baseEndPoint + '/models_services/';
    @Input({required: true}) item!: ContainerInfo;
    @Input() finishedJobs: Array<string> = [];
    @Input() downloadableModels?: DownloadableModels;
    @Output() jobRemoved: EventEmitter<string> = new EventEmitter<string>();
    @Output() logsRequested: EventEmitter<string> = new EventEmitter<string>();
    public mobile = false;
    private tensorboardLoading = false;
    private resizeObservable!: Observable<Event>;
    private resizeSubscription!: Subscription;

    constructor(private dataSenderFirstApi: DataSenderFirstApiService,
                private dataGetterSecondApi: DataGetterSecondApiService,
                private tensorboardTab: TensorboardTabService,
                private message: NzMessageService) {
    }

    ngOnInit(): void {
        this.initializeScreenSettings();
        this.resizeObservable = fromEvent(window, 'resize');
        this.resizeSubscription = this.resizeObservable.subscribe(() => {
            this.initializeScreenSettings()
        });
    }

    ngOnDestroy(): void {
        this.resizeSubscription.unsubscribe()
    }

    public onJobRemove() {
        this.jobRemoved.emit(this.item.name);
    }

    public logsButton() {
        this.logsRequested.emit(this.item.name);
    }

    public jobIsDone = () => {
        if (this.finishedJobs !== undefined) {
            return this.finishedJobs.indexOf(this.item.name);
        }
        return -1;
    }

    public downloadResults(): void {
        const specificJobDownloadableModelValue = this.downloadableModels?.[this.item.name + '.zip'];
        if (specificJobDownloadableModelValue === undefined) {
            this.message.error('The model is not available for download yet');
            return;
        }

        const url: string = this.URL + encodeURIComponent(specificJobDownloadableModelValue)
            + '/' + encodeURIComponent(this.item.name + '.zip');
        window.open(url);
    }

    public getTensorboardPort() {
        this.tensorboardLoading = true;
        this.tensorboardTab.open(this.dataSenderFirstApi.tensorboardPort({name: this.item.name})
            .pipe(switchMap((ports) => this.dataGetterSecondApi.refreshTensorboard(ports.api_port)
                .pipe(map(() => ports.tensorboard_port)))))
            .pipe(finalize(() => this.tensorboardLoading = false))
            .subscribe(() => {
            }, error => this.message.error(error));
    }

    public loadingButton() {
        return this.tensorboardLoading;
    }

    private initializeScreenSettings() {
        this.mobile = window.innerWidth <= 1024;
    }
}
