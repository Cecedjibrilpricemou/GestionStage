import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-email',
  imports: [],
  templateUrl: './email.html',
  styleUrl: './email.css'
})
export class Email {
  private router = inject(Router)
  redirectToOtp() {
    this.router.navigateByUrl('/otp')
  }
}
