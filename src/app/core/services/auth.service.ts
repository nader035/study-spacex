import { computed, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Auth, GoogleAuthProvider, signInWithPopup, signOut, user } from '@angular/fire/auth';
import {
  collection,
  collectionData,
  doc,
  docData,
  Firestore,
  getDoc,
  increment,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from '@angular/fire/firestore';
import { Router } from '@angular/router';
import { AppUser } from '../../models/user.model';
import { switchMap, of, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private router = inject(Router);

  userRank = computed(() => {
    const time = this.userProfile()?.totalStudyTime || 0;

    if (time < 60) {
      return { name: 'Voyager I', level: 'Novice', color: 'text-gray-400', badge: '🌑' };
    } else if (time < 300) {
      // 5 ساعات
      return { name: 'Explorer', level: 'Intermediate', color: 'text-blue-400', badge: '🌍' };
    } else if (time < 900) {
      // 15 ساعة
      return { name: 'Commander', level: 'Advanced', color: 'text-purple-400', badge: '👨‍🚀' };
    } else {
      return { name: 'Galactic Elite', level: 'Expert', color: 'text-amber-400', badge: '⭐' };
    }
  });
  // 1. تتبع حالة المستخدم من Firebase Auth
  private firebaseUser$ = user(this.auth);

  // 2. تحويل البروفايل لمستمع حي (Real-time) يراقب وثيقة المستخدم في Firestore
  // السحر هنا: أي تغيير في الداتابيز سيقوم بتحديث السجنال فوراً في كل التطبيق
  userProfile = toSignal(
    this.firebaseUser$.pipe(
      switchMap((firebaseUser) => {
        if (firebaseUser) {
          const userDocRef = doc(this.firestore, `users/${firebaseUser.uid}`);
          // docData تعيد Observable يبث البيانات في كل مرة تتغير فيها الوثيقة
          return docData(userDocRef) as import('rxjs').Observable<AppUser>;
        } else {
          return of(null);
        }
      })
    ),
    { initialValue: null }
  );

  isLoggedIn = computed(() => !!this.userProfile());
  isAdmin = computed(() => this.userProfile()?.role === 'admin');

  constructor() {}

  async loginWithGoogle() {
    try {
      const credential = await signInWithPopup(this.auth, new GoogleAuthProvider());
      const u = credential.user;

      const userDocRef = doc(this.firestore, `users/${u.uid}`);
      const userSnap = await getDoc(userDocRef);

      // إذا كان المستخدم جديداً، نقوم بإنشاء الوثيقة له
      if (!userSnap.exists()) {
        const newUser: AppUser = {
          uid: u.uid,
          email: u.email!,
          displayName: u.displayName!,
          photoURL: u.photoURL!,
          role: 'user',
          createdAt: Date.now(),
          totalStudyTime: 0,
        };
        await setDoc(userDocRef, newUser);
      }

      // لا نحتاج لعمل .set للسجنال يدوياً هنا، لأن toSignal تتولى المزامنة لايف
      this.router.navigate(['/dashboard']);
    } catch (error) {
      console.error('Login failed:', error);
    }
  }

  // تحديث الوقت (سيظهر التأثير فوراً في Dashboard بفضل docData)
  async updateUserTotalTime(userId: string, minutesToAdd: number) {
    const userRef = doc(this.firestore, `users/${userId}`);
    return updateDoc(userRef, {
      totalStudyTime: increment(minutesToAdd),
    });
  }

  getTopExplorers(): Observable<AppUser[]> {
  const usersRef = collection(this.firestore, 'users');
  // جلب الترتيب بناءً على totalStudyTime تنازلياً، بحد أقصى 5
  const q = query(usersRef, orderBy('totalStudyTime', 'desc'), limit(5));
  return collectionData(q) as Observable<AppUser[]>;
}

  async logout() {
    await signOut(this.auth);
    this.router.navigate(['/login']);
  }
}
