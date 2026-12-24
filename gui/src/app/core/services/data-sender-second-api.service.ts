import {Injectable} from '@angular/core';
import {environment} from '../../../environments/environment';
import {HttpClient} from '@angular/common/http';
import {Observable} from 'rxjs';
import {ApiResponse} from '../domain/models/api-response';
import {BasicConfig} from '../domain/models/basic-config';
import {DataPreparation} from '../domain/models/data-preparation';
import {DefaultConfiguration} from '../domain/models/default-configuration';
import {ConfigContent} from '../domain/models/config-content';
import {ContentAdvanced} from '../domain/models/content-advanced';
import { HttpHeaders } from '@angular/common/http';

@Injectable({
    providedIn: 'root'
})
export class DataSenderSecondApiService {

    serviceUrl = environment.url;

    constructor(private http: HttpClient) {
    }
    headers = new HttpHeaders().set('Content-Type','application/json');


    basicConfigPost(json: BasicConfig, apiPort: number): Observable<ApiResponse> {
        return this.http.post<ApiResponse>(this.serviceUrl + apiPort + '/configuration/', json,{headers:this.headers});
    }

    startTraining(json: BasicConfig, apiPort: number): Observable<ApiResponse> {
        return this.http.post<ApiResponse>(this.serviceUrl + apiPort + '/training/eval', json,{headers:this.headers});
    }

    advancedConfigPost(json: ContentAdvanced, apiPort: number): Observable<ApiResponse> {
        return this.http.post<ApiResponse>(this.serviceUrl + apiPort + '/configuration/advanced', json,{headers:this.headers});
    }

    datasetPost(json: DataPreparation, apiPort: number): Observable<ApiResponse> {
        return this.http.post<ApiResponse>(this.serviceUrl + apiPort + '/data_preparation/', json,{headers:this.headers});
    }

    configurationContent(json: ConfigContent, apiPort: number): Observable<string> {
        return this.http.post<string>(this.serviceUrl + apiPort + '/configuration/content', json,{headers:this.headers});
    }

    configurationDefault(json: ConfigContent, apiPort: number): Observable<DefaultConfiguration> {
        return this.http.post<DefaultConfiguration>(this.serviceUrl + apiPort + '/configuration/default', json,{headers:this.headers});
    }
}
