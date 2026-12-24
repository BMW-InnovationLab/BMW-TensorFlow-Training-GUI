import {ChangeDetectionStrategy, Component, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {DataGetterFirstApiService} from '../../core/services/data-getter-first-api.service';
import {DataSenderFirstApiService} from '../../core/services/data-sender-first-api.service';
import {DataGetterSecondApiService} from '../../core/services/data-getter-second-api.service';
import {NzMessageService} from 'ng-zorro-antd/message';
import {forkJoin, fromEvent, Observable, Subscription} from 'rxjs';
import {finalize, tap} from 'rxjs/operators';
import {HeaderTitle} from '../../core/domain/enums/header-title';
import {ContainerInfo} from '../../core/domain/models/container-info';
import {DownloadableModels} from '../../core/domain/models/downloadable-models';
import {ArchiveDrawerActivationService} from "../../core/services/archive-drawer-activation.service";
import {JobSearchComponent} from "./components/job-search/job-search.component";

@Component({
    selector: 'app-jobs-page',
    templateUrl: './jobs-page.component.html',
    styleUrl: './jobs-page.component.css',
    standalone: false,
    changeDetection: ChangeDetectionStrategy.Eager
})
export class JobsPageComponent implements OnInit, OnDestroy {
    @ViewChild(JobSearchComponent, {static: false}) searchComponent?: JobSearchComponent;

    public readonly title: HeaderTitle = HeaderTitle.DISPLAY;
    public readonly numberOfJobsPerPage = 4;
    public pageIndex = 1;
    public downloadableModels?: DownloadableModels;
    public allJobs: Array<ContainerInfo> = [];
    public jobsLoaded = false;
    public displayList: Array<ContainerInfo> = [];
    public searchList: Array<ContainerInfo> = [];
    public finishedJobs: Array<string> = [];
    public archivedJobs: Array<string> = [];
    public logsModalSettings = {
        isVisible: false,
        specificLogsJobTitle: ''
    };
    public logs: Array<string> = [];
    public mobile = false;
    public windowHeight = false;
    public archiveDrawerIsVisible = false;
    public tensorboardArchivesSubscription!: Subscription;
    private readonly jobsBeingRemoved = new Set<string>();
    private connected = true;
    private interval?: ReturnType<typeof setInterval>;
    private resizeObservable!: Observable<Event>;
    private resizeSubscription!: Subscription;

    constructor(private dataGetterFirstApi: DataGetterFirstApiService,
                private dataSenderFirstApi: DataSenderFirstApiService,
                private dataGetterSecondApi: DataGetterSecondApiService,
                private message: NzMessageService,
                private archiveDrawerActivation: ArchiveDrawerActivationService) {

    }

    ngOnInit(): void {
        this.initializeScreenSettings();
        this.resizeObservable = fromEvent(window, 'resize');
        this.resizeSubscription = this.resizeObservable.subscribe(() => {
            this.initializeScreenSettings()
        });

        this.tensorboardArchivesSubscription = this.archiveDrawerActivation.onStatusUpdate().subscribe(status => {
            this.archiveDrawerIsVisible = status;
        });

        this.initPage();
        this.interval = setInterval(this.initPage, 5000);
    }

    ngOnDestroy() {
        clearInterval(this.interval);
        this.tensorboardArchivesSubscription.unsubscribe();
        this.resizeSubscription.unsubscribe()
    }

    public page($event: number) {
        this.pageIndex = $event;
        this.paginate();
    }

    public logsButton(jobs: string) {
        this.logsModalSettings.specificLogsJobTitle = jobs;
        this.dataSenderFirstApi.logs({name: jobs})
            .subscribe((logs) => {
                this.logs = logs;
            }, error => {
                this.message.error(error);
                this.logsModalSettings.isVisible = false;
            });
        this.logsModalSettings.isVisible = true;
    }

    public onJobRemove(jobs: string) {
        const jobToRemove = this.allJobs.find(job => job.name === jobs);
        if (!jobToRemove) {
            return;
        }
        this.jobsBeingRemoved.add(jobs);
        this.showJobs(this.allJobs.filter(job => job !== jobToRemove));
        this.dataSenderFirstApi.removeJob({name: jobs})
            .pipe(finalize(() => this.jobsBeingRemoved.delete(jobs)))
            .subscribe(() => {
            }, (error) => {
                this.showJobs([jobToRemove, ...this.allJobs]);
                this.message.error(error);
            });
    }

    public handleRefreshMiddle(): void {
        this.dataSenderFirstApi.logs({name: this.logsModalSettings.specificLogsJobTitle})
            .subscribe((logs) => this.logs = logs,
                (error) => this.message.error(error));
    }

    closeArchiveDrawer(): void {
        this.archiveDrawerIsVisible = false;
    }

    onArchivedJobRemove(jobToRemove: string) {
        const indexToRemove = this.archivedJobs.indexOf(jobToRemove);
        this.archivedJobs.splice(indexToRemove, 1);
        this.dataSenderFirstApi.removeArchivedJob({name: jobToRemove})
            .subscribe(() => {
            }, (error) => {
                this.archivedJobs.unshift(jobToRemove)
                this.message.error(error);
            });
    }

    private initializeScreenSettings() {
        this.mobile = window.innerWidth <= 1024;
        this.windowHeight = window.innerHeight < 710;
    }

    private initPage = () => {
        return forkJoin([
            this.dataGetterFirstApi.getAllJobs()
                .pipe(tap((allJobs) => this.showJobs(allJobs.filter(job => !this.jobsBeingRemoved.has(job.name))))),
            this.dataGetterFirstApi.getFinishedJobs()
                .pipe(tap((finishedJobs: string[]) => this.finishedJobs = finishedJobs)),
            this.dataGetterFirstApi.getDownloadableModels()
                .pipe(tap((models) => this.downloadableModels = models)),
            this.dataGetterFirstApi.getArchivedJobs()
                .pipe(tap((archivedJobs: string[]) => this.archivedJobs = archivedJobs))
        ]).subscribe(() => this.connected = true,
            (error) => {
                // this runs every 5 seconds, one message is enough
                if (this.connected) {
                    this.message.error(error);
                }
                this.connected = false;
            });
    }

    private showJobs(jobs: Array<ContainerInfo>) {
        this.jobsLoaded = true;
        this.allJobs = jobs;
        this.searchComponent?.refreshFilter(jobs);
    }

    showFiltered($event: ContainerInfo[]) {
        this.searchList = $event;
        this.paginate();
    }

    private paginate() {
        const lastPage = Math.max(Math.ceil(this.searchList.length / this.numberOfJobsPerPage), 1);
        this.pageIndex = Math.min(this.pageIndex, lastPage);
        const firstJob = (this.pageIndex - 1) * this.numberOfJobsPerPage;
        this.displayList = this.searchList.slice(firstJob, firstJob + this.numberOfJobsPerPage);
    }
}
