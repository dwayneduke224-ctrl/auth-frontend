
import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, map } from 'rxjs';
import { environment } from '../../../environments/environment';

// USER INTERFACE
export interface User {
  id: number;
  name: string;
  email: string;
  age?: number;
  gender?: 'Male' | 'Female' | null;
  role: 'Admin' | 'User';
  isActive: boolean;
  isVerified?: boolean;
  createdAt: string;
}

// AUTH INTERFACES
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  age?: number;
  gender: 'Male' | 'Female';
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = environment.apiUrl;

  // SIGNALS
  private currentUserSignal = signal<User | null>(this.getStoredUser());
  private tokenSignal = signal<string | null>(this.getStoredToken());
  private loadingSignal = signal<boolean>(false);
  private errorSignal = signal<string | null>(null);

  // COMPUTED SIGNALS
  isLoggedIn = computed(() => !!this.tokenSignal() && !!this.currentUserSignal());
  currentUser = computed(() => this.currentUserSignal());
  currentToken = computed(() => this.tokenSignal());
  isLoading = computed(() => this.loadingSignal());
  error = computed(() => this.errorSignal());

  // LOGIN
  login(credentials: LoginRequest): Observable<AuthResponse> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return this.http.post<ApiResponse<AuthResponse>>(
      `${this.apiUrl}/auth/login`,
      credentials
    ).pipe(
      tap({
        next: (response) => {
          if (response.success && response.data) {
            this.handleLoginSuccess(response.data);
          }
        },
        error: (error) => {
          this.loadingSignal.set(false);
          this.errorSignal.set(
            error.error?.error?.message || 'Login failed'
          );
        }
      }),
      map(response => {
        this.loadingSignal.set(false);
        return response.data!;
      })
    );
  }

  // REGISTER
  register(data: RegisterRequest): Observable<{ message: string }> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return this.http.post<ApiResponse<{ message: string; userId: number }>>(
      `${this.apiUrl}/auth/register`,
      data
    ).pipe(
      tap({
        error: (error) => {
          this.loadingSignal.set(false);
          this.errorSignal.set(
            error.error?.error?.message || 'Registration failed'
          );
        }
      }),
      map(response => {
        this.loadingSignal.set(false);
        return {
          message: response.data?.message || 'Registration successful'
        };
      })
    );
  }

  // VERIFY EMAIL
  verifyEmail(token: string): Observable<{ message: string }> {
    return this.http.get<ApiResponse<null>>(
      `${this.apiUrl}/auth/verify-email?token=${token}`
    ).pipe(
      map(response => ({
        message: response.message || 'Email verified successfully'
      }))
    );
  }

  // FORGOT PASSWORD
  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<ApiResponse<null>>(
      `${this.apiUrl}/auth/forgot-password`,
      { email }
    ).pipe(
      map(response => ({
        message: response.message || 'Reset link sent'
      }))
    );
  }

  // RESET PASSWORD
  resetPassword(
    token: string,
    newPassword: string
  ): Observable<{ message: string }> {
    return this.http.post<ApiResponse<null>>(
      `${this.apiUrl}/auth/reset-password`,
      { token, newPassword }
    ).pipe(
      map(response => ({
        message: response.message || 'Password reset successful'
      }))
    );
  }

  // GET CURRENT USER
  getCurrentUser(): Observable<User> {
    return this.http.get<ApiResponse<User>>(
      `${this.apiUrl}/auth/me`
    ).pipe(
      map(response => {
        if (!response.success || !response.data) {
          throw new Error('Unable to retrieve current user.');
        }

        return response.data;
      }),
      tap(user => {
        this.currentUserSignal.set(user);
        localStorage.setItem('current_user', JSON.stringify(user));
      })
    );
  }

  // LOGOUT
  logout(): void {
    this.currentUserSignal.set(null);
    this.tokenSignal.set(null);

    localStorage.removeItem('auth_token');
    localStorage.removeItem('current_user');

    this.router.navigate(['/auth/login']);
  }

  // CLEAR ERROR
  clearError(): void {
    this.errorSignal.set(null);
  }

  // PRIVATE HELPERS
  private handleLoginSuccess(authData: AuthResponse): void {
    this.tokenSignal.set(authData.token);
    this.currentUserSignal.set(authData.user);

    localStorage.setItem('auth_token', authData.token);
    localStorage.setItem('current_user', JSON.stringify(authData.user));
  }

  private getStoredToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  private getStoredUser(): User | null {
    const stored = localStorage.getItem('current_user');

    if (!stored) {
      return null;
    }

    try {
      return JSON.parse(stored) as User;
    } catch {
      localStorage.removeItem('current_user');
      return null;
    }
  }
}
