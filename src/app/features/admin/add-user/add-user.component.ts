
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-add-user',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './add-user.html',
  styleUrl: './add-user.css',
})
export class AddUser {
  private http = inject(HttpClient);
  private router = inject(Router);

  loading = signal(false);
  successMessage = signal('');
  errorMessage = signal('');

  form = {
    name: '',
    email: '',
    password: '',
    age: null as number | null
  };

  submitForm(): void {
    this.successMessage.set('');
    this.errorMessage.set('');

    if (
      this.form.name.trim().length < 2 ||
      !this.form.email.trim() ||
      this.form.password.length < 8
    ) {
      this.errorMessage.set('Please complete all required fields correctly.');
      return;
    }

    this.loading.set(true);

    const userData = {
      name: this.form.name.trim(),
      email: this.form.email.trim(),
      password: this.form.password,
      ...(this.form.age !== null ? { age: this.form.age } : {})
    };

    this.http.post(
      `${environment.apiUrl}/users`,
      userData
    ).subscribe({
      next: () => {
        this.loading.set(false);
        this.successMessage.set('User created successfully!');

        setTimeout(() => {
          this.router.navigate(['/admin']);
        }, 1000);
      },
      error: (error) => {
        this.loading.set(false);
        this.errorMessage.set(
          error.error?.message || 'Unable to create user.'
        );
      }
    });
  }

  cancel(): void {
    this.router.navigate(['/admin']);
  }
}
