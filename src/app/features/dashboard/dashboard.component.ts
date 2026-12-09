
import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  private authService = inject(AuthService);

  currentUser = this.authService.currentUser;

  sessionMessage = signal('');
  sessionVerified = signal(false);

  ngOnInit(): void {
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        console.log('Current user loaded:', user);
      },
      error: (error) => {
        console.error('Failed to refresh current user:', error);
      }
    });
  }

  verifySession(): void {
    this.sessionMessage.set('Verifying session...');

    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        this.sessionVerified.set(true);
        this.sessionMessage.set(`Session verified for ${user.email}`);
      },
      error: (error) => {
        this.sessionVerified.set(false);
        this.sessionMessage.set('Session verification failed.');
        console.error('Session verification failed:', error);
      }
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
