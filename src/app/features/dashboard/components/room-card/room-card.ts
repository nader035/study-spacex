import { Component, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { RoomService } from '../../../../core/services/room.service';

@Component({
  selector: 'app-room-card',
  imports: [],
  templateUrl: './room-card.html',
  styleUrl: './room-card.css',
})
export class RoomCard {
  room = input.required<any>();
  private router = inject(Router);

  onJoinRoom() {
    this.router.navigate(['/room', this.room().id]);
  }
}
