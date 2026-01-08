import { Routes } from '@angular/router';
import { Dashboard } from './features/dashboard/dashboard';
import { Login } from './features/auth/login/login';
import { authGuard } from './core/guards/auth-guard';
import { Room } from './features/room/room';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
  {
    path: 'room/:id',
    component: Room,
    canActivate: [authGuard],
  },
  {
    path: '**',
    component: Login,
  },
];
