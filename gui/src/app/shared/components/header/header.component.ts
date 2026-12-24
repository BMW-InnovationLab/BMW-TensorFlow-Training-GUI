import {ChangeDetectionStrategy, Component, HostListener, Input, OnChanges, OnInit} from '@angular/core';
import {HeaderTitle} from '../../../core/domain/enums/header-title';
import {environment} from '../../../../environments/environment';
import {ArchiveDrawerActivationService} from "../../../core/services/archive-drawer-activation.service";
import {ContainerInfo} from '../../../core/domain/models/container-info';
import {DownloadableModels} from '../../../core/domain/models/downloadable-models';

interface HeaderSetting {
    link: string;
    tooltip: string;
    iconType: string;
    theme: 'fill' | 'outline';
}

@Component({
    selector: 'app-header',
    templateUrl: './header.component.html',
    styleUrl: './header.component.css',
    standalone: false,
    changeDetection: ChangeDetectionStrategy.Eager
})
export class HeaderComponent implements OnInit, OnChanges {
    @Input({required: true}) title!: HeaderTitle;
    @Input() downloadableModels?: DownloadableModels;
    @Input() finishedJobs: string[] = [];
    @Input() allJobs: Array<ContainerInfo> = [];
    public readonly modelsUrl = environment.url + environment.baseEndPoint + '/models_services/';
    public downloadableModelsKeys: string[] = [];
    public downloadableModelsValues: string[] = [];
    public popoverPlacement: 'bottomRight' | 'bottom' = 'bottomRight';
    public updateInJobs = false;
    private modelsLoaded = false;
    public headerSettings!: Record<HeaderTitle, HeaderSetting>;
    public mobile = false;


    constructor(private archiveDrawerActivationService: ArchiveDrawerActivationService) {
    }

    ngOnInit(): void {
        this.initializeScreenSettings();
        this.headerSettings = {
            [HeaderTitle.DISPLAY]: {
                link: '/stepper',
                tooltip: 'Create Job',
                iconType: 'plus-circle',
                theme: 'fill'
            },
            [HeaderTitle.CREATE]: {
                link: '/jobs',
                tooltip: 'All Jobs',
                iconType: 'unordered-list',
                theme: 'outline'
            }
        };
    }

    ngOnChanges() {
        if (this.downloadableModels) {
            this.setDownloadableModels(this.downloadableModels);
        }
    }

    public onDownloadableModelClick() {
        this.updateInJobs = false;
        if (!this.mobile) {
            const largeNamesInModels = this.downloadableModelsKeys
                .filter(key => key.slice(0, -4).length > 6);
            this.popoverPlacement = (largeNamesInModels.length > 0) ? 'bottomRight' : 'bottom';
        }
    }

    public testWithSwagger() {
        window.open(environment.inferenceAPIUrl, '_blank');
    }

    openArchiveDrawer() {
        this.archiveDrawerActivationService.updateStatus()
    }

    public jobIsDone = (jobs: string) => {
        if (this.finishedJobs !== undefined) {
            return this.finishedJobs.indexOf(jobs);
        }
        return -1;
    }

    @HostListener('window:resize')
    public initializeScreenSettings() {
        this.mobile = window.screen.width <= 768;
    }

    private setDownloadableModels(models: DownloadableModels) {
        // the first answer after opening the page is not news
        if (this.modelsLoaded && this.downloadableModelsKeys.length < Object.keys(models).length) {
            this.updateInJobs = true; // a new job is available to download
        }
        this.modelsLoaded = true;
        const downloadableModels = Object.entries(models).map(([model, network]) => ({model, network}));

        downloadableModels.sort((a, b) => a.model.localeCompare(b.model));
        this.downloadableModelsKeys = downloadableModels.map(item => item.model);
        this.downloadableModelsValues = downloadableModels.map(item => item.network);
    }

    public inStepperPage(): boolean{
        return this.title === HeaderTitle.CREATE;
    }

    public makeUrl(index: number) {
        return this.modelsUrl + encodeURIComponent(this.downloadableModelsValues[index]) + '/' + encodeURIComponent(this.downloadableModelsKeys[index]);
    }
}
