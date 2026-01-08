export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'admin' | 'user';
  lastSeen?: number;
  totalStudyTime: number;
  createdAt: number;
}
