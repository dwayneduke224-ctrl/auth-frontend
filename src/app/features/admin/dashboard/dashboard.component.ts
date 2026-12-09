
import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { UserService, AdminUser } from '../../../core/services/user.service';
import { TaskService, AdminTask } from '../../../core/services/task.service';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private authService = inject(AuthService);
  private userService = inject(UserService);
  private taskService = inject(TaskService);

  currentUser = this.authService.currentUser;

  users = signal<AdminUser[]>([]);
  tasks = signal<AdminTask[]>([]);

  totalUsers = signal(0);
  activeUsers = signal(0);
  adminCount = signal(0);

  totalTasks = signal(0);
  pendingTasks = signal(0);
  doneTasks = signal(0);
  disabledTasks = signal(0);

  loading = signal(false);
  errorMessage = signal('');

  sessionMessage = signal('');
  sessionVerified = signal(false);

  ngOnInit(): void {
    // Refresh logged-in user information, including age
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        console.log('Current user loaded:', user);
      },
      error: (error) => {
        console.error('Failed to refresh current user:', error);
      }
    });

    this.loadUsers();
    this.loadTasks();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.userService.getUsers().subscribe({
      next: (response) => {
        this.users.set(response.data);
        this.totalUsers.set(response.meta.total);

        this.activeUsers.set(
          response.data.filter(user => user.isActive).length
        );

        this.adminCount.set(
          response.data.filter(user => user.role === 'Admin').length
        );

        this.loading.set(false);
      },
      error: (error) => {
        console.error('Failed to load users:', error);
        this.errorMessage.set(
          'Unable to load users. Please check your connection.'
        );
        this.loading.set(false);
      }
    });
  }

  loadTasks(): void {
    this.taskService.getTasks(1, 100).subscribe({
      next: (response) => {
        this.tasks.set(response.data);

        this.totalTasks.set(response.meta.total);

        this.pendingTasks.set(
          response.data.filter(task => task.status === 'Pending').length
        );

        this.doneTasks.set(
          response.data.filter(task => task.status === 'Done').length
        );

        this.disabledTasks.set(
          response.data.filter(task => task.status === 'Disabled').length
        );
      },
      error: (error) => {
        console.error('Failed to load tasks:', error);
      }
    });
  }

  verifySession(): void {
    this.sessionMessage.set('Verifying session...');

    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        this.sessionVerified.set(true);
        this.sessionMessage.set(
          `Session verified for ${user.email}`
        );
      },
      error: (error) => {
        this.sessionVerified.set(false);
        this.sessionMessage.set('Session verification failed.');
        console.error('Session verification failed:', error);
      }
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
