import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getAuth, provideAuth } from '@angular/fire/auth';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // 1. تعريف التطبيق الأساسي لفايربيز
    provideFirebaseApp(() => initializeApp(environment.firebase)),

    // 2. تفعيل خدمة الـ Auth (ده اللي كان ناقص ومسبب الخطأ)
    provideAuth(() => getAuth()),

    // 3. تفعيل خدمة الـ Firestore (عشان نستخدم الداتابيز)
    provideFirestore(() => getFirestore()),
  ],
};
