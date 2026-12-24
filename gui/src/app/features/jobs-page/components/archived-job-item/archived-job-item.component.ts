import {ChangeDetectionStrategy, Component, EventEmitter, Input, OnDestroy, OnInit, Output} from '@angular/core';
import {DataSenderFirstApiService} from "../../../../core/services/data-sender-first-api.service";
import {TensorboardTabService} from "../../../../core/services/tensorboard-tab.service";
import {NzMessageService} from "ng-zorro-antd/message";
import {finalize, map, switchMap} from "rxjs/operators";
import {fromEvent, Observable, Subscription} from "rxjs";

@Component({
    selector: 'app-archived-job-item',
    templateUrl: './archived-job-item.component.html',
    styleUrl: './archived-job-item.component.css',
    standalone: false,
    changeDetection: ChangeDetectionStrategy.Eager
})
export class ArchivedJobItemComponent implements OnInit, OnDestroy {
    @Input({required: true}) job_name!: string;
    @Output() jobRemoved: EventEmitter<string> = new EventEmitter<string>();
    public mobile = false;
    private tensorboardLoading = false;
    private resizeObservable!: Observable<Event>;
    private resizeSubscription!: Subscription;

    constructor(private dataSenderFirstApi: DataSenderFirstApiService,
                private tensorboardTab: TensorboardTabService,
                private message: NzMessageService) {
    }

    ngOnInit(): void {
        this.initializeScreenSettings();
        this.resizeObservable = fromEvent(window, 'resize');
        this.resizeSubscription = this.resizeObservable.subscribe(() => {
            this.initializeScreenSettings();
        });
    }

    ngOnDestroy(): void {
        this.resizeSubscription.unsubscribe();
    }

    public onJobRemove() {
        this.jobRemoved.emit(this.job_name);
    }

    public getTensorboardPort() {
        this.tensorboardLoading = true;
        this.tensorboardTab.open(this.dataSenderFirstApi.archivedTensorboardPort({name: this.job_name})
            .pipe(switchMap((port) => this.dataSenderFirstApi.refreshTensorboard({name: this.job_name})
                .pipe(map(() => port)))))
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
