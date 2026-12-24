import {ChangeDetectionStrategy, Component} from '@angular/core';

@Component({
  selector: 'app-landing-page',
  templateUrl: './landing-page.component.html',
  styleUrl: './landing-page.component.css',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager
})
export class LandingPageComponent {
}
