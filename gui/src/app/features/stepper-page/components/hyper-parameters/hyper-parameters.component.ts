import {ChangeDetectionStrategy, Component, inject, OnInit} from '@angular/core';
import {AbstractControl, FormBuilder, ValidationErrors, Validators} from '@angular/forms';
import {Observable, Observer} from 'rxjs';

@Component({
    selector: 'app-hyper-parameters',
    templateUrl: './hyper-parameters.component.html',
    styleUrl: './hyper-parameters.component.css',
    standalone: false,
    changeDetection: ChangeDetectionStrategy.Eager
})
export class HyperParametersComponent implements OnInit {
    private readonly fb = inject(FormBuilder).nonNullable;

    public checkIfFloatValidator = (control: AbstractControl): Observable<ValidationErrors | null> =>
        new Observable((observer: Observer<ValidationErrors | null>) => {
            if (!(Number(control.value) > 0 && Number(control.value) < 1)) {
                observer.next({error: true, notFloat: true});
            } else {
                observer.next(null);
            }
            observer.complete();
        })

    public checkIfIntValidator = (control: AbstractControl): Observable<ValidationErrors | null> =>
        new Observable((observer: Observer<ValidationErrors | null>) => {
            if (!String(control.value).match(/^[1-9][0-9]*$/)) {
                observer.next({error: true, notInt: true});
            } else {
                observer.next(null);
            }
            observer.complete();
        })

    public checkIfDivisibleByTwoValidator = (control: AbstractControl): Observable<ValidationErrors | null> =>
        new Observable((observer: Observer<ValidationErrors | null>) => {
            if (!String(control.value).match(/^\d*[02468]$/)) {
                observer.next({error: true, notEven: true});
            } else {
                observer.next(null);
            }
            observer.complete();
        })

    // the async validators above have to be initialized first
    public readonly hyperParameterForm = this.fb.group({
        learning_rate: [0.01, [Validators.required], [this.checkIfFloatValidator]],
        batch_size: [1, [Validators.required], [this.checkIfIntValidator]],
        numberOfClasses: [1, [Validators.required], [this.checkIfIntValidator]],
        trainingSteps: [1000, [Validators.required], [this.checkIfIntValidator]],
        evalSteps: [1, [Validators.required], [this.checkIfIntValidator]],
    });

    ngOnInit(): void {
        this.hyperParameterForm.controls.numberOfClasses.disable();
    }

    public submitForm(): boolean {
        for (const control of Object.values(this.hyperParameterForm.controls)) {
            control.markAsDirty();
            control.updateValueAndValidity();
        }
        return this.hyperParameterForm.valid;
    }

}
