import {ChangeDetectionStrategy, Component, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {DataGetterFirstApiService} from '../../core/services/data-getter-first-api.service';
import {DataSenderFirstApiService} from '../../core/services/data-sender-first-api.service';
import {NzMessageService} from 'ng-zorro-antd/message';
import {forkJoin, fromEvent, Observable, of, Subscription, timer} from 'rxjs';
import {catchError, exhaustMap, tap} from 'rxjs/operators';
import {HeaderTitle} from '../../core/domain/enums/header-title';
import {ContainerInfo} from '../../core/domain/models/container-info';
import {DownloadableModels} from '../../core/domain/models/downloadable-models';
import {ArchiveDrawerActivationService} from "../../core/services/archive-drawer-activation.service";
import {PendingRemovals} from "./helpers";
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
    private readonly removedJobs = new PendingRemovals();
    private readonly removedArchives = new PendingRemovals();
    private connected = true;
    private pollingSubscription!: Subscription;
    private logsRequest?: Subscription;
    private resizeObservable!: Observable<Event>;
    private resizeSubscription!: Subscription;

    constructor(private dataGetterFirstApi: DataGetterFirstApiService,
                private dataSenderFirstApi: DataSenderFirstApiService,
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

        this.pollingSubscription = timer(0, 5000).pipe(exhaustMap(() => this.loadPage())).subscribe();
    }

    ngOnDestroy() {
        this.pollingSubscription.unsubscribe();
        this.logsRequest?.unsubscribe();
        this.tensorboardArchivesSubscription.unsubscribe();
        this.resizeSubscription.unsubscribe()
    }

    public page($event: number) {
        this.pageIndex = $event;
        this.paginate();
    }

    public logsButton(jobs: string) {
        this.logs = [];
        this.logsModalSettings.specificLogsJobTitle = jobs;
        this.logsRequest?.unsubscribe();
        this.logsRequest = this.dataSenderFirstApi.logs({name: jobs})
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
        this.removedJobs.start(jobs);
        this.showJobs(this.allJobs.filter(job => job !== jobToRemove));
        this.dataSenderFirstApi.removeJob({name: jobs})
            .subscribe(() => this.removedJobs.finish(jobs), (error) => {
                this.removedJobs.fail(jobs);
                this.showJobs([jobToRemove, ...this.allJobs]);
                this.message.error(error);
            });
    }

    public handleRefreshMiddle(): void {
        this.logsRequest?.unsubscribe();
        this.logsRequest = this.dataSenderFirstApi.logs({name: this.logsModalSettings.specificLogsJobTitle})
            .subscribe((logs) => this.logs = logs,
                (error) => this.message.error(error));
    }

    closeArchiveDrawer(): void {
        this.archiveDrawerIsVisible = false;
    }

    onArchivedJobRemove(jobToRemove: string) {
        this.removedArchives.start(jobToRemove);
        this.archivedJobs = this.archivedJobs.filter(job => job !== jobToRemove);
        this.dataSenderFirstApi.removeArchivedJob({name: jobToRemove})
            .subscribe(() => this.removedArchives.finish(jobToRemove), (error) => {
                this.removedArchives.fail(jobToRemove);
                this.archivedJobs = [jobToRemove, ...this.archivedJobs];
                this.message.error(error);
            });
    }

    private initializeScreenSettings() {
        this.mobile = window.innerWidth <= 1024;
        this.windowHeight = window.innerHeight < 710;
    }

    private loadPage(): Observable<unknown> {
        let failure: string | null = null;
        // a request that fails must not cancel the others
        const load = <T>(request: Observable<T>, show: (result: T) => void) => request.pipe(
            tap(show),
            catchError((error) => {
                failure = error;
                return of(null);
            }));

        this.removedJobs.beforeRequest();
        this.removedArchives.beforeRequest();
        return forkJoin([
            load(this.dataGetterFirstApi.getAllJobs(),
                (jobs) => this.showJobs(jobs.filter(job => !this.removedJobs.includes(job.name)))),
            load(this.dataGetterFirstApi.getFinishedJobs(), (finishedJobs) => this.finishedJobs = finishedJobs),
            load(this.dataGetterFirstApi.getDownloadableModels(), (models) => this.downloadableModels = models),
            load(this.dataGetterFirstApi.getArchivedJobs(),
                (archives) => this.archivedJobs = archives.filter(job => !this.removedArchives.includes(job)))
        ]).pipe(tap(() => {
            // this runs every 5 seconds, one message is enough
            if (failure !== null && this.connected) {
                this.message.error(failure);
            }
            this.connected = failure === null;
        }));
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
