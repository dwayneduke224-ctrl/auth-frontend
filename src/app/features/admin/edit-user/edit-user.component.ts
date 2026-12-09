
import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService, AdminUser } from '../../../core/services/user.service';

@Component({
  selector: 'app-edit-user',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './edit-user.html',
  styleUrl: './edit-user.css',
})
export class EditUser implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private userService = inject(UserService);

  loading = signal(true);
  saving = signal(false);
  errorMessage = signal('');
  successMessage = signal('');

  userId = 0;

  form = {
    name: '',
    email: '',
    age: null as number | null,
    isActive: true
  };

  ngOnInit(): void {
    this.userId = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(this.userId) || this.userId <= 0) {
      this.errorMessage.set('Invalid user ID.');
      this.loading.set(false);
      return;
    }

    this.userService.getUserById(this.userId).subscribe({
      next: (response) => {
        const user: AdminUser = response.data;

        this.form = {
          name: user.name,
          email: user.email,
          age: user.age ?? null,
          isActive: user.isActive
        };

        this.loading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(
          error.error?.message || 'Unable to load user information.'
        );
        this.loading.set(false);
      }
    });
  }

  submitForm(): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    if (
      this.form.name.trim().length < 2 ||
      !this.form.email.trim()
    ) {
      this.errorMessage.set('Please enter a valid name and email.');
      return;
    }

    this.saving.set(true);
const updatedData = {
  name: this.form.name.trim(),
  email: this.form.email.trim(),
  ...(this.form.age !== null && this.form.age !== undefined
    ? { age: Number(this.form.age) }
    : {}),
  isActive: this.form.isActive
};
    this.userService.updateUser(this.userId, updatedData).subscribe({
      next: () => {
        this.saving.set(false);
        this.successMessage.set('User updated successfully!');

        setTimeout(() => {
          this.router.navigate(['/admin']);
        }, 1000);
      },
      error: (error) => {
        this.saving.set(false);
        this.errorMessage.set(
          error.error?.message || 'Unable to update user.'
        );
      }
    });
  }

  cancel(): void {
    this.router.navigate(['/admin']);
  }
}
