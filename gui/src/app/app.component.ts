import {ChangeDetectionStrategy, Component} from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager
})
export class AppComponent {
  title = 'ClassificationTrainingGUI';
}
