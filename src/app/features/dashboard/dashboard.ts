import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { NgClass, CommonModule } from '@angular/common'; // أضفنا CommonModule للـ Pipes
import { toSignal } from '@angular/core/rxjs-interop';
import { RoomService } from '../../core/services/room.service';
import { RoomCard } from './components/room-card/room-card';
import { Router, RouterLink } from '@angular/router'; // أضفنا RouterLink

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [NgClass, RoomCard, RouterLink, CommonModule], // تأكد من وجود RouterLink هنا
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  // 1. Injections
  auth = inject(AuthService); 
  roomService = inject(RoomService);
  router = inject(Router);

  // 2. Signals for Data
  // جلب الغرف المتاحة لايف
  rooms = toSignal(this.roomService.getRooms(), { initialValue: [] });
  
  // جلب قائمة المتصدرين (Leaderboard)
  topExplorers = toSignal(this.auth.getTopExplorers(), { initialValue: [] });

  // 3. Computed Properties
  // تحويل الدقائق لساعات لعرضها في الـ Command Center
  totalHours = computed(() => {
    const mins = this.auth.userProfile()?.totalStudyTime || 0;
    return (mins / 60).toFixed(1);
  });

  // 4. Modal Logic
  isModalOpen = signal(false);

  toggleModal() {
    this.isModalOpen.set(!this.isModalOpen());
  }

  // 5. Actions
  async onSaveRoom(event: Event) {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);

    const newRoom = {
      name: formData.get('name'),
      description: formData.get('description'),
      maxMembers: Number(formData.get('maxMembers')),
      category: formData.get('category'),
      createdBy: this.auth.userProfile()?.uid,
    };

    try {
      await this.roomService.createRoom(newRoom);
      form.reset(); // تصفير الفورم بعد النجاح
      this.toggleModal(); // إغلاق النافذة
    } catch (error) {
      console.error('Failed to launch orbit:', error);
    }
  }

  logout() {
    this.auth.logout();
  }
}