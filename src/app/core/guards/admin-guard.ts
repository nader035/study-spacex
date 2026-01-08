import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn() && authService.isAdmin()) {
    return true;
  }
  alert('عذراً، هذه المنطقة مخصصة للمسؤولين فقط! 🛑');
  return router.createUrlTree(['/dashboard']);
};
