import { Component, inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIf } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-otp',
  standalone: true, // utile si tu veux utiliser directement ce composant
  imports: [ReactiveFormsModule, NgIf],
  templateUrl: './otp.html',
  styleUrls: ['./otp.css'] // ✅ attention au "styleUrls"
})
export class Otp implements OnInit {
  private router = inject(Router)
  otpForm!: FormGroup;

  ngOnInit(): void {
    this.otpForm = new FormGroup({
      c1: new FormControl('', [Validators.required, Validators.pattern('[0-9]')]),
      c2: new FormControl('', [Validators.required, Validators.pattern('[0-9]')]),
      c3: new FormControl('', [Validators.required, Validators.pattern('[0-9]')]),
      c4: new FormControl('', [Validators.required, Validators.pattern('[0-9]')]),
    });
  }

  autoFocus(event: any, nextField: string) {
    if (event.target.value && nextField) {
      const nextInput = document.querySelector<HTMLInputElement>(`[formControlName="${nextField}"]`);
      if (nextInput) {
        nextInput.focus();
      }
    }
  }

  onSubmit() {
    if (this.otpForm.valid) {
      const code = Object.values(this.otpForm.value).join('');
      console.log("Code OTP saisi :", code);
      // 👉 Ici tu peux envoyer le code au backend pour validation

      this.router.navigate(['password'])
    } else {
      this.otpForm.markAllAsTouched();
    }
  }
}
