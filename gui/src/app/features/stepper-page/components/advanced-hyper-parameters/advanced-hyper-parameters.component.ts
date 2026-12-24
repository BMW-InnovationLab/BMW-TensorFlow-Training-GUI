import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {AbstractControl, FormBuilder, ValidationErrors, Validators} from '@angular/forms';
import {Observable, Observer} from 'rxjs';

@Component({
    selector: 'app-advanced-hyper-parameters',
    templateUrl: './advanced-hyper-parameters.component.html',
    styleUrl: './advanced-hyper-parameters.component.css',
    standalone: false,
    changeDetection: ChangeDetectionStrategy.Eager
})
export class AdvancedHyperParametersComponent {
    private readonly fb = inject(FormBuilder).nonNullable;

    public checkIfIntValidator = (control: AbstractControl): Observable<ValidationErrors | null> =>
        new Observable((observer: Observer<ValidationErrors | null>) => {
            if (!String(control.value).match(/^[1-9][0-9]*$/)) {
                observer.next({error: true, notInt: true});
            } else {
                observer.next(null);
            }
            observer.complete();
        })

    // the async validator above has to be initialized first
    public readonly advancedHyperParametersForm = this.fb.group({
        configContent: ['', [Validators.required]],
        trainingSteps: [1000, [Validators.required], [this.checkIfIntValidator]],
        evalSteps: [1, [Validators.required], [this.checkIfIntValidator]],
    });

    public submitForm(): boolean {
        for (const control of Object.values(this.advancedHyperParametersForm.controls)) {
            control.markAsDirty();
            control.updateValueAndValidity();
        }
        return this.advancedHyperParametersForm.valid;
    }
}
