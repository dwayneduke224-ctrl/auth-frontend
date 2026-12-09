
import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { adminGuard } from './core/guards/admin.guard';
import { userGuard } from './core/guards/user.guard';

export const routes: Routes = [
  {
    path: 'auth',
    canActivate: [guestGuard],
    children: [
      {
        path: 'login',
        loadComponent: () =>
          import('./features/auth/login/login.component')
            .then(m => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () =>
          import('./features/auth/register/register.component')
            .then(m => m.RegisterComponent)
      },
      {
        path: 'forgot-password',
        loadComponent: () =>
          import('./features/auth/forgot-password/forgot-password.component')
            .then(m => m.ForgotPasswordComponent)
      },
    ]
  },
  {
    path: 'reset-password',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password.component')
        .then(m => m.ResetPasswordComponent)
  },
  {
    path: 'verify-email',
    loadComponent: () =>
      import('./features/auth/verify-email/verify-email.component')
        .then(m => m.VerifyEmailComponent)
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/dashboard.component')
        .then(m => m.DashboardComponent)
  },
  {
    path: 'tasks',
    canActivate: [userGuard],
    loadComponent: () =>
      import('./features/user-tasks/tasks')
        .then(m => m.UserTasks)
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/dashboard/dashboard.component')
        .then(m => m.Dashboard)
  },
  {
    path: 'admin/users',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/users/users')
        .then(m => m.Users)
  },
  {
    path: 'admin/add-user',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/add-user/add-user.component')
        .then(m => m.AddUser)
  },
  {
    path: 'admin/view-user/:id',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/view-user/view-user.component')
        .then(m => m.ViewUser)
  },
  {
    path: 'admin/edit-user/:id',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/edit-user/edit-user.component')
        .then(m => m.EditUser)
  },
  {
    path: 'admin/tasks',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/tasks/tasks')
        .then(m => m.Tasks)
  },
  {
    path: '',
    redirectTo: '/dashboard',
    pathMatch: 'full'
  },
  {
    path: '**',
    redirectTo: '/dashboard'
  }
];
