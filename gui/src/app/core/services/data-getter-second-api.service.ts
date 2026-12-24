import {Injectable} from '@angular/core';
import {environment} from '../../../environments/environment';
import {HttpClient} from '@angular/common/http';
import {ApiResponse} from '../domain/models/api-response';

@Injectable({
  providedIn: 'root'
})
export class DataGetterSecondApiService {

  serviceUrl = environment.url;
  basePort = environment.baseEndPoint;

  constructor(private http: HttpClient) { }

  refreshTensorboard(apiPort: number) {
    return this.http.get<ApiResponse>(this.serviceUrl + apiPort + '/tensorboard/refresh');
  }
}
