
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const userGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const user = authService.currentUser();

  if (!authService.isLoggedIn()) {
    return router.createUrlTree(['/auth/login']);
  }

  if (user?.role === 'User') {
    return true;
  }

  if (user?.role === 'Admin') {
    return router.createUrlTree(['/admin']);
  }

  return router.createUrlTree(['/dashboard']);
};
