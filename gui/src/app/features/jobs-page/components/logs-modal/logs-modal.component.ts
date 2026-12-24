import {ChangeDetectionStrategy, Component, EventEmitter, Input, Output} from '@angular/core';

@Component({
    selector: 'app-logs-modal',
    templateUrl: './logs-modal.component.html',
    styleUrl: './logs-modal.component.css',
    standalone: false,
    changeDetection: ChangeDetectionStrategy.Eager
})
export class LogsModalComponent {
    @Input() modalSettings = {
        isVisible: false,
        specificLogsJobTitle: ''
    };
    @Input() data: string[] = [];
    @Output() refresh: EventEmitter<void> = new EventEmitter<void>();

    public hideModal() {
        this.modalSettings.isVisible = false;
    }

    public downloadLogs(): void {
        const downloadableData = this.data.join('\n');
        const blob = new Blob([downloadableData], {type: 'text/txt; charset=utf-8'});
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = this.modalSettings.specificLogsJobTitle + '_logs ' + new Date().toDateString() + '.txt';
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    }

    public handleRefreshMiddle() {
        this.refresh.emit();
    }
}
