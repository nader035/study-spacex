import { inject, Injectable } from '@angular/core';
import {
  addDoc,
  collection,
  collectionData,
  deleteDoc,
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
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class RoomService {
  private firestore = inject(Firestore);

  async createRoom(room: any) {
    const roomsRef = collection(this.firestore, 'rooms');
    return addDoc(roomsRef, {
      ...room,
      createdAt: Date.now(),
      membersCount: 0,
    });
  }

  getRooms(): Observable<any[]> {
    const roomsRef = collection(this.firestore, 'rooms');
    return collectionData(roomsRef, { idField: 'id' });
  }

  getRoomById(id: string): Observable<any> {
    const roomRef = doc(this.firestore, `rooms/${id}`);
    return docData(roomRef, { idField: 'id' });
  }

  async joinRoomPresence(roomId: string, user: any) {
    const presenceRef = doc(this.firestore, `rooms/${roomId}/participants/${user.uid}`);
    const roomRef = doc(this.firestore, `rooms/${roomId}`);

    const docSnap = await getDoc(presenceRef);

    if (!docSnap.exists()) {
      await setDoc(presenceRef, {
        uid: user.uid,
        displayName: user.displayName,
        photoURL: user.photoURL,
        status: 'online',
        studyTime: '00:00:00',
        lastActive: Date.now(),
      });

      // زيادة العداد
      return updateDoc(roomRef, { membersCount: increment(1) });
    }
    return Promise.resolve();
  }

  async updateParticipantStatus(roomId: string, userId: string, data: any) {
    const presenceRef = doc(this.firestore, `rooms/${roomId}/participants/${userId}`);
    return updateDoc(presenceRef, {
      ...data,
      lastActive: Date.now(),
    });
  }

  // --- التعديل هنا لحل مشكلة الـ -1 ---
  async leaveRoomPresence(roomId: string, userId: string) {
    const presenceRef = doc(this.firestore, `rooms/${roomId}/participants/${userId}`);
    const roomRef = doc(this.firestore, `rooms/${roomId}`);

    const docSnap = await getDoc(presenceRef);
    
    if (docSnap.exists()) {
      // 1. نمسح وجود المستخدم أولاً
      await deleteDoc(presenceRef);
      
      // 2. نتأكد من قيمة العداد الحالية قبل ما ننقص
      const roomSnap = await getDoc(roomRef);
      const currentCount = roomSnap.data()?.['membersCount'] || 0;

      if (currentCount > 0) {
        return updateDoc(roomRef, { membersCount: increment(-1) });
      }
    }
    return Promise.resolve();
  }

  getParticipants(roomId: string): Observable<any[]> {
    const participantsRef = collection(this.firestore, `rooms/${roomId}/participants`);
    return collectionData(participantsRef, { idField: 'uid' });
  }

  // --- Chat ---
  async sendMessage(roomId: string, text: string, user: any) {
    const messagesRef = collection(this.firestore, `rooms/${roomId}/messages`);
    return addDoc(messagesRef, {
      text,
      senderId: user.uid,
      senderName: user.displayName,
      senderPhoto: user.photoURL,
      timestamp: Date.now(),
    });
  }

  getMessages(roomId: string): Observable<any[]> {
    const messagesRef = collection(this.firestore, `rooms/${roomId}/messages`);
    const q = query(messagesRef, orderBy('timestamp', 'asc'), limit(50));
    return collectionData(q, { idField: 'id' });
  }
}