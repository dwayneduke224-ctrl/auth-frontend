
import {
  Component,
  signal,
  computed,
  inject,
  OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  UserService,
  AdminUser,
  CreateUserData
} from '../../../core/services/user.service';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="users-page">

      <!-- NAVBAR -->
      <header class="navbar">
        <div class="navbar-brand">
          <h2>User Management</h2>
        </div>

        <nav class="navbar-links">
          <a routerLink="/admin">Overview</a>
          <a routerLink="/admin/tasks">Tasks</a>
          <a routerLink="/admin/users" class="active">User Management</a>
        </nav>

        <div class="navbar-user">
          @if (currentUser(); as user) {
            <span>{{ user.name }} · {{ user.role }}</span>
          }

          <button class="logout-btn" (click)="logout()">
            Logout
          </button>
        </div>
      </header>

      <!-- MAIN CONTENT -->
      <main class="main-content">

        <section class="users-card">

          <!-- CARD HEADER -->
          <div class="card-header">
            <div>
              <h2>Directory &amp; Role Controls</h2>

              <p class="summary">
                {{ users().length }} total ·
                {{ adminCount() }} Admin ·
                {{ disabledCount() }} Disabled
              </p>
            </div>

            <div class="header-actions">
              <button
                class="add-btn"
                (click)="toggleAddForm()">
                {{ showAddForm() ? 'Close Form' : 'Add User' }}
              </button>

              <button
                class="refresh-btn"
                (click)="loadUsers()"
                [disabled]="loading()">
                {{ loading() ? 'Refreshing...' : 'Refresh List' }}
              </button>
            </div>
          </div>

          <!-- SUCCESS MESSAGE -->
          @if (successMessage()) {
            <div class="success-message">
              {{ successMessage() }}
            </div>
          }

          <!-- ERROR MESSAGE -->
          @if (errorMessage()) {
            <div class="error-message">
              {{ errorMessage() }}
            </div>
          }

          <!-- CREATE USER FORM -->
          @if (showAddForm()) {
            <div class="create-panel">

              <h3>Create New User</h3>

              <p class="form-description">
                New users added here are automatically verified and ready to sign in.
              </p>

              <form (ngSubmit)="createUser()">

                <div class="form-grid">

                  <div class="form-group">
                    <label>Full Name</label>
                    <input
                      type="text"
                      name="name"
                      [(ngModel)]="newUser.name"
                      placeholder="Enter full name"
                      required
                      minlength="2"
                      maxlength="100">
                  </div>

                  <div class="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      name="email"
                      [(ngModel)]="newUser.email"
                      placeholder="Enter email address"
                      required>
                  </div>

                  <div class="form-group">
                    <label>Password</label>
                    <input
                      type="password"
                      name="password"
                      [(ngModel)]="newUser.password"
                      placeholder="At least 8 characters"
                      required
                      minlength="8">
                  </div>

                  <div class="form-group">
                    <label>Role</label>
                    <select
                      name="role"
                      [(ngModel)]="newUser.role">
                      <option value="User">User</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>

                  <div class="form-group">
                    <label>Age (Optional)</label>
                    <input
                      type="number"
                      name="age"
                      [(ngModel)]="newUser.age"
                      placeholder="Enter age"
                      min="13"
                      max="120">
                  </div>

                </div>

                <div class="form-actions">
                  <button
                    type="submit"
                    class="create-btn"
                    [disabled]="creating()">
                    {{ creating() ? 'Creating...' : 'Create User' }}
                  </button>

                  <button
                    type="button"
                    class="cancel-btn"
                    (click)="toggleAddForm()">
                    Cancel
                  </button>
                </div>

              </form>
            </div>
          }

          <!-- SEARCH AND FILTERS -->
          <div class="directory-toolbar">

            <div class="search-section">
              <input
                type="text"
                placeholder="Search by name or email..."
                [ngModel]="searchTerm()"
                (ngModelChange)="searchTerm.set($event)">
            </div>

            <div class="filter-buttons">

              <button
                [class.selected]="activeFilter() === 'All'"
                (click)="activeFilter.set('All')">
                All
              </button>

              <button
                [class.selected]="activeFilter() === 'Admins'"
                (click)="activeFilter.set('Admins')">
                Admins
              </button>

              <button
                [class.selected]="activeFilter() === 'Users'"
                (click)="activeFilter.set('Users')">
                Users
              </button>

              <button
                [class.selected]="activeFilter() === 'Disabled'"
                (click)="activeFilter.set('Disabled')">
                Disabled
              </button>

            </div>

          </div>

          <!-- USERS TABLE -->
          <div class="table-container">

            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>User</th>
                  <th>Status</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                @for (user of filteredUsers(); track user.id) {
                  <tr>

                    <td class="user-id">
                      #{{ user.id }}
                    </td>

                    <td>
                      <div class="user-name">
                        {{ user.name }}

                        @if (isCurrentUser(user)) {
                          <span class="you-label">(You)</span>
                        }
                      </div>

                      <div class="user-email">
                        {{ user.email }}
                      </div>
                    </td>

                    <td>
                      @if (!user.isActive) {
                        <span class="status disabled">
                          Disabled
                        </span>
                      } @else if (user.isVerified) {
                        <span class="status active">
                          Verified · Active
                        </span>
                      } @else {
                        <span class="status pending">
                          Unverified · Active
                        </span>
                      }
                    </td>

                    <td>
                      <select
                        class="role-select"
                        [ngModel]="user.role"
                        (ngModelChange)="changeRole(user, $event)"
                        [disabled]="isCurrentUser(user) || updatingUserId() === user.id">

                        <option value="Admin">Admin</option>
                        <option value="User">User</option>

                      </select>
                    </td>

                    <td class="joined-date">
                      {{ user.createdAt | date:'MMM d, y' }}
                    </td>

                    <td>
                      @if (isCurrentUser(user)) {
                        <span class="protected-label">
                          Protected
                        </span>
                      } @else {
                        <button
                          class="status-action"
                          [class.enable-action]="!user.isActive"
                          (click)="toggleStatus(user)"
                          [disabled]="updatingUserId() === user.id">

                          @if (updatingUserId() === user.id) {
                            Updating...
                          } @else {
                            {{ user.isActive ? 'Disable' : 'Enable' }}
                          }

                        </button>
                      }
                    </td>

                  </tr>
                }

                @if (filteredUsers().length === 0 && !loading()) {
                  <tr>
                    <td colspan="6" class="empty-message">
                      No users found.
                    </td>
                  </tr>
                }

              </tbody>
            </table>

            @if (loading()) {
              <div class="loading-message">
                Loading users...
              </div>
            }

          </div>

        </section>

      </main>
    </div>
  `,

  styles: [`
    * {
      box-sizing: border-box;
    }

    .users-page {
      min-height: 100vh;
      background: #f8fafc;
      color: #1e293b;
      font-family: Arial, sans-serif;
    }

    /* NAVBAR */
    .navbar {
      min-height: 72px;
      background: #ffffff;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: flex-start;
      padding: 0 5%;
      gap: 35px;
    }

    .navbar-brand h2 {
      font-size: 19px;
      margin: 0;
      font-weight: 700;
      white-space: nowrap;
    }

    .navbar-links {
      display: flex;
      align-items: center;
      gap: 28px;
      height: 72px;
    }

    .navbar-links a {
      height: 72px;
      display: flex;
      align-items: center;
      text-decoration: none;
      color: #64748b;
      font-size: 14px;
      font-weight: 500;
      border-bottom: 3px solid transparent;
    }

    .navbar-links a:hover,
    .navbar-links a.active {
      color: #2563eb;
    }

    .navbar-links a.active {
      border-bottom-color: #2563eb;
    }

    .navbar-user {
      display: flex;
      align-items: center;
      gap: 16px;
      font-size: 13px;
      white-space: nowrap;
      margin-left: auto;
    }

    .logout-btn {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 9px 15px;
      cursor: pointer;
      font-weight: 600;
      color: #334155;
    }

    .logout-btn:hover {
      background: #f1f5f9;
    }

    /* MAIN */
    .main-content {
      max-width: 1100px;
      margin: 0 auto;
      padding: 45px 20px;
    }

    .users-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 25px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
    }

    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 25px;
    }

    .card-header h2 {
      font-size: 20px;
      margin: 0 0 8px;
      font-weight: 700;
    }

    .summary {
      margin: 0;
      font-size: 13px;
      color: #64748b;
    }

    .header-actions {
      display: flex;
      gap: 10px;
    }

    .header-actions button,
    .form-actions button {
      border: none;
      border-radius: 6px;
      padding: 10px 16px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }

    .add-btn,
    .create-btn {
      background: #4f46e5;
      color: white;
    }

    .add-btn:hover,
    .create-btn:hover {
      background: #4338ca;
    }

    .refresh-btn {
      background: #f1f5f9;
      color: #334155;
    }

    button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    /* MESSAGES */
    .success-message,
    .error-message {
      padding: 12px 15px;
      border-radius: 6px;
      margin-bottom: 18px;
      font-size: 13px;
    }

    .success-message {
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #a7f3d0;
    }

    .error-message {
      background: #fef2f2;
      color: #b91c1c;
      border: 1px solid #fecaca;
    }

    /* CREATE FORM */
    .create-panel {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 22px;
    }

    .create-panel h3 {
      font-size: 16px;
      margin: 0 0 7px;
    }

    .form-description {
      color: #64748b;
      font-size: 12px;
      margin: 0 0 20px;
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 15px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .form-group label {
      font-size: 12px;
      font-weight: 600;
      color: #475569;
    }

    .form-group input,
    .form-group select {
      width: 100%;
      min-width: 0;
      padding: 10px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: #ffffff;
      font-size: 13px;
      outline: none;
    }

    .form-group input:focus,
    .form-group select:focus,
    .search-section input:focus {
      border-color: #6366f1;
    }

    .form-actions {
      display: flex;
      gap: 10px;
      margin-top: 20px;
    }

    .cancel-btn {
      background: #e2e8f0;
      color: #334155;
    }

    /* SEARCH AND FILTERS */
    .directory-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;
      margin-bottom: 18px;
    }

    .search-section {
      flex: 1;
      min-width: 180px;
      margin-bottom: 0;
    }

    .search-section input {
      width: 100%;
      padding: 11px 13px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      outline: none;
      font-size: 13px;
    }

    .filter-buttons {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 0;
    }

    .filter-buttons button {
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: #64748b;
      padding: 8px 15px;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 600;
    }

    .filter-buttons button:hover {
      background: #f8fafc;
    }

    .filter-buttons button.selected {
      background: #eef2ff;
      border-color: #c7d2fe;
      color: #4338ca;
    }

    /* TABLE */
    .table-container {
      width: 100%;
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      white-space: nowrap;
    }

    thead {
      background: #f8fafc;
    }

    th {
      color: #64748b;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      padding: 13px 12px;
      border-bottom: 1px solid #e2e8f0;
    }

    td {
      padding: 15px 12px;
      border-bottom: 1px solid #f1f5f9;
      font-size: 13px;
      vertical-align: middle;
    }

    tbody tr:hover {
      background: #fafafa;
    }

    .user-id {
      color: #64748b;
    }

    .user-name {
      font-weight: 700;
      color: #1e293b;
      margin-bottom: 5px;
    }

    .you-label {
      color: #64748b;
      font-weight: 400;
      margin-left: 3px;
    }

    .user-email {
      color: #64748b;
      font-size: 12px;
    }

    .status {
      display: inline-block;
      padding: 5px 8px;
      border-radius: 5px;
      font-size: 11px;
      font-weight: 600;
    }

    .status.active {
      background: #ecfdf5;
      color: #047857;
    }

    .status.disabled {
      background: #fef2f2;
      color: #b91c1c;
    }

    .status.pending {
      background: #fffbeb;
      color: #b45309;
    }

    .role-select {
      padding: 7px 9px;
      border: 1px solid #cbd5e1;
      border-radius: 5px;
      background: #ffffff;
      color: #334155;
      font-size: 12px;
    }

    .role-select:disabled {
      background: #f1f5f9;
      cursor: not-allowed;
    }

    .joined-date {
      color: #64748b;
      font-size: 12px;
    }

    .protected-label {
      color: #64748b;
      font-size: 12px;
      font-weight: 600;
    }

    .status-action {
      border: 1px solid #fecaca;
      color: #b91c1c;
      background: #fff;
      padding: 7px 10px;
      border-radius: 5px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }

    .status-action.enable-action {
      border-color: #a7f3d0;
      color: #047857;
    }

    .empty-message,
    .loading-message {
      text-align: center;
      padding: 25px;
      color: #64748b;
      font-size: 13px;
    }

    /* TABLET */
    @media (max-width: 850px) {
      .navbar {
        flex-wrap: wrap;
        padding: 15px 20px;
        gap: 12px;
      }

      .navbar-links {
        order: 3;
        width: 100%;
        height: 45px;
        gap: 20px;
      }

      .navbar-links a {
        height: 45px;
      }

      .navbar-user {
        margin-left: auto;
      }

      .form-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .directory-toolbar {
        align-items: stretch;
        flex-direction: column;
      }

      .filter-buttons {
        justify-content: flex-start;
      }
    }

    /* MOBILE */
    @media (max-width: 550px) {
      .main-content {
        padding: 20px 10px;
      }

      .users-card {
        padding: 15px;
      }

      .card-header {
        align-items: flex-start;
        flex-direction: column;
      }

      .header-actions {
        width: 100%;
      }

      .form-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class Users implements OnInit {

  private userService = inject(UserService);
  private authService = inject(AuthService);

  currentUser = this.authService.currentUser;

  users = signal<AdminUser[]>([]);
  loading = signal(false);
  creating = signal(false);
  updatingUserId = signal<number | null>(null);

  showAddForm = signal(false);
  successMessage = signal('');
  errorMessage = signal('');

  searchTerm = signal('');
  activeFilter = signal('All');

  newUser: {
    name: string;
    email: string;
    password: string;
    role: 'Admin' | 'User';
    age: number | null;
  } = {
    name: '',
    email: '',
    password: '',
    role: 'User',
    age: null
  };

  adminCount = computed(() =>
    this.users().filter(user => user.role === 'Admin').length
  );

  disabledCount = computed(() =>
    this.users().filter(user => !user.isActive).length
  );

  filteredUsers = computed(() => {
    const search = this.searchTerm().toLowerCase().trim();
    const filter = this.activeFilter();

    return this.users().filter(user => {
      const matchesSearch =
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search);

      const matchesFilter =
        filter === 'All' ||
        (filter === 'Admins' && user.role === 'Admin') ||
        (filter === 'Users' && user.role === 'User') ||
        (filter === 'Disabled' && !user.isActive);

      return matchesSearch && matchesFilter;
    });
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.errorMessage.set('');

    this.userService.getUsers(1, 100).subscribe({
      next: response => {
        this.users.set(response.data);
        this.loading.set(false);
      },
      error: error => {
        this.loading.set(false);
        this.errorMessage.set(
          error.error?.message || 'Unable to load users.'
        );
      }
    });
  }

  isCurrentUser(user: AdminUser): boolean {
    const current = this.currentUser();

    return !!current && String(current.id) === String(user.id);
  }

  toggleAddForm(): void {
    this.showAddForm.update(value => !value);
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  createUser(): void {
    if (
      !this.newUser.name.trim() ||
      !this.newUser.email.trim() ||
      !this.newUser.password
    ) {
      this.errorMessage.set('Please complete all required fields.');
      return;
    }

    const data: CreateUserData = {
      name: this.newUser.name.trim(),
      email: this.newUser.email.trim(),
      password: this.newUser.password,
      role: this.newUser.role
    };

    if (this.newUser.age !== null) {
      data.age = this.newUser.age;
    }

    this.creating.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.userService.createUser(data).subscribe({
      next: () => {
        const createdName = data.name;
        const createdRole = data.role;

        this.creating.set(false);
        this.showAddForm.set(false);

        this.newUser = {
          name: '',
          email: '',
          password: '',
          role: 'User',
          age: null
        };

        this.successMessage.set(
          `Created ${createdRole} account for ${createdName}.`
        );

        this.loadUsers();
      },
      error: error => {
        this.creating.set(false);
        this.errorMessage.set(
          error.error?.message || 'Unable to create user.'
        );
      }
    });
  }

  changeRole(user: AdminUser, role: 'Admin' | 'User'): void {
    if (this.isCurrentUser(user) || user.role === role) {
      return;
    }

    const previousRole = user.role;
    this.updatingUserId.set(user.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.userService.updateUser(user.id, { role }).subscribe({
      next: response => {
        this.users.update(list =>
          list.map(item =>
            item.id === user.id ? response.data : item
          )
        );

        this.updatingUserId.set(null);
        this.successMessage.set(
          `${user.name}'s role changed to ${role}.`
        );
      },
      error: error => {
        this.updatingUserId.set(null);
        this.users.update(list =>
          list.map(item =>
            item.id === user.id
              ? { ...item, role: previousRole }
              : item
          )
        );

        this.errorMessage.set(
          error.error?.message || 'Unable to update user role.'
        );
        this.loadUsers();
      }
    });
  }

  toggleStatus(user: AdminUser): void {
    if (this.isCurrentUser(user)) {
      return;
    }

    const newStatus = !user.isActive;

    this.updatingUserId.set(user.id);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.userService.updateUser(user.id, {
      isActive: newStatus
    }).subscribe({
      next: response => {
        this.users.update(list =>
          list.map(item =>
            item.id === user.id ? response.data : item
          )
        );

        this.updatingUserId.set(null);
        this.successMessage.set(
          `${user.name} has been ${newStatus ? 'enabled' : 'disabled'}.`
        );
      },
      error: error => {
        this.updatingUserId.set(null);
        this.errorMessage.set(
          error.error?.message || 'Unable to update user status.'
        );
        this.loadUsers();
      }
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
