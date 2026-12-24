import {Injectable} from '@angular/core';
import {Observable, throwError} from 'rxjs';
import {catchError, delay, map} from 'rxjs/operators';
import {environment} from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class TensorboardTabService {

    /**
     * Opens the tensorboard that listens on the emitted port in a new tab.
     * The tab is opened right away, browsers block it when it does not directly follow a click.
     */
    open(port: Observable<number>): Observable<void> {
        const tab = window.open('', '_blank');
        if (tab) {
            tab.opener = null;
            tab.document.title = 'Tensorboard';
            tab.document.body.textContent = 'Tensorboard is starting...';
        }
        return port.pipe(
            delay(4000), // tensorboard needs some time to start
            map((tensorboardPort) => {
                const url = environment.url + tensorboardPort + '/';
                if (tab) {
                    tab.location.href = url;
                } else {
                    window.open(url);
                }
            }),
            catchError((error) => {
                tab?.close();
                return throwError(() => error);
            }));
    }
}
