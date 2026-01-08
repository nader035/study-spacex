import { Component, computed, inject, OnDestroy, OnInit, signal, effect, HostListener } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RoomService } from '../../core/services/room.service';
import { AuthService } from '../../core/services/auth.service';
import { CommonModule, DatePipe } from '@angular/common';

@Component({
  selector: 'app-room',
  standalone: true,
  imports: [RouterLink, CommonModule, DatePipe],
  templateUrl: './room.html',
  styleUrl: './room.css',
})
export class Room implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private roomService = inject(RoomService);
  auth = inject(AuthService); // تأكد إن AuthService فيه فنكشن updateUserTotalTime

  roomId = this.route.snapshot.paramMap.get('id') || '';
  room = toSignal(this.roomService.getRoomById(this.roomId));
  participants = toSignal(this.roomService.getParticipants(this.roomId), { initialValue: [] });

  // سجنالات الدردشة
  messages = toSignal(this.roomService.getMessages(this.roomId), { initialValue: [] });
  newMessage = signal('');

  // سجنالات التايمر
  seconds = signal(0);
  minutes = signal(0);
  hours = signal(0);
  isRunning = signal(false);
  timerInterval: any;

  // سجنال التزامن للوقت الفعلي
  now = signal(Date.now());
  refreshInterval: any;

  constructor() {
    // مراقبة وصول الرسائل للتأكد من المزامنة
    effect(() => {
      console.log('Signals connectivity: Active', this.messages()?.length);
    });
  }

  // عرض الوقت المنسق للمستخدم الحالي
  displayTime = computed(() => {
    return this.formatTime(this.hours(), this.minutes(), this.seconds());
  });

  ngOnInit() {
    const user = this.auth.userProfile();
    if (user) this.roomService.joinRoomPresence(this.roomId, user);

    // تحديث 'now' كل ثانية لضمان انسيابية عدادات المشاركين الآخرين
    this.refreshInterval = setInterval(() => this.now.set(Date.now()), 1000);
  }

  toggleTimer() {
    this.isRunning() ? this.stopTimer() : this.startTimer();
  }

  private async startTimer() {
    this.isRunning.set(true);
    const startTime = Date.now();

    // تحديث حالة الحضور عند البدء
    await this.roomService.updateParticipantStatus(this.roomId, this.auth.userProfile()!.uid, {
      isRunning: true,
      startedAt: startTime,
      lastTotalSeconds: this.hours() * 3600 + this.minutes() * 60 + this.seconds(),
    });

    this.timerInterval = setInterval(() => {
      this.seconds.update((s) => s + 1);
      if (this.seconds() >= 60) {
        this.seconds.set(0);
        this.minutes.update((m) => m + 1);
      }
      if (this.minutes() >= 60) {
        this.minutes.set(0);
        this.hours.update((h) => h + 1);
      }
    }, 1000);
  }

  private async stopTimer() {
    if (this.timerInterval) clearInterval(this.timerInterval);
    this.isRunning.set(false);

    // --- الجزء المخصص لتحديث الـ Total Study Time في البروفايل ---
    const sessionMinutes = (this.hours() * 60) + this.minutes();
    const user = this.auth.userProfile();

    if (sessionMinutes > 0 && user) {
      // استدعاء الخدمة لإضافة الدقائق المكتسبة لإجمالي وقت المستخدم
      await this.auth.updateUserTotalTime(user.uid, sessionMinutes);
    }
    // -------------------------------------------------------

    // تحديث حالة الغرفة عند التوقف
    await this.roomService.updateParticipantStatus(this.roomId, user!.uid, {
      isRunning: false,
      startedAt: null,
      lastTotalSeconds: this.hours() * 3600 + this.minutes() * 60 + this.seconds(),
    });
  }

  async resetTimer() {
    // إيقاف التايمر أولاً لحفظ الوقت الحالي قبل التصفير
    await this.stopTimer();
    this.seconds.set(0);
    this.minutes.set(0);
    this.hours.set(0);

    await this.roomService.updateParticipantStatus(this.roomId, this.auth.userProfile()!.uid, {
      isRunning: false,
      startedAt: null,
      lastTotalSeconds: 0,
    });
  }

  // حساب الوقت لأعضاء الفريق بناءً على الـ Timestamp
  calculateMemberTime(member: any): string {
    if (!member.isRunning || !member.startedAt) {
      return this.secondsToHMS(member.lastTotalSeconds || 0);
    }
    // المعادلة: $Elapsed = (Now - StartedAt) + PreviousSeconds$
    const elapsedSinceStart = Math.floor((this.now() - member.startedAt) / 1000);
    const total = elapsedSinceStart + (member.lastTotalSeconds || 0);
    return this.secondsToHMS(total);
  }

  private secondsToHMS(totalSeconds: number): string {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return this.formatTime(h, m, s);
  }

  private formatTime(h: number, m: number, s: number) {
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  async sendSignal() {
    const msg = this.newMessage().trim();
    const user = this.auth.userProfile();

    if (msg && user) {
      this.newMessage.set('');
      await this.roomService.sendMessage(this.roomId, msg, user);
    }
  }

  @HostListener('window:beforeunload')
  async onExit() {
    await this.handleLeave();
  }

  ngOnDestroy() {
    this.handleLeave();
    if (this.timerInterval) clearInterval(this.timerInterval);
    if (this.refreshInterval) clearInterval(this.refreshInterval);
  }

  private async handleLeave() {
    const user = this.auth.userProfile();
    if (user && this.roomId) {
      await this.roomService.leaveRoomPresence(this.roomId, user.uid);
    }
  }
}