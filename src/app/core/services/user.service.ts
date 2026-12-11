
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: 'Admin' | 'User';
  gender?: 'Male' | 'Female' | null;
  isActive: boolean;
  isVerified: boolean;
  age?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UsersResponse {
  success: boolean;
  data: AdminUser[];
  meta: PaginationMeta;
}

export interface UserResponse {
  success: boolean;
  data: AdminUser;
}

export interface CreateUserData {
  name: string;
  email: string;
  password: string;
  age?: number;
  gender?: 'Male' | 'Female';
  role: 'Admin' | 'User';
}

export interface UpdateUserData {
  name?: string;
  email?: string;
  age?: number;
  gender?: 'Male' | 'Female' | null;
  isActive?: boolean;
  role?: 'Admin' | 'User';
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/users`;

  getUsers(page = 1, limit = 10): Observable<UsersResponse> {
    const params = new HttpParams()
      .set('page', page)
      .set('limit', limit);

    return this.http.get<UsersResponse>(this.apiUrl, { params });
  }

  getUserById(id: number): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.apiUrl}/${id}`);
  }

  createUser(userData: CreateUserData): Observable<UserResponse> {
    return this.http.post<UserResponse>(this.apiUrl, userData);
  }

  updateUser(id: number, userData: UpdateUserData): Observable<UserResponse> {
    return this.http.put<UserResponse>(
      `${this.apiUrl}/${id}`,
      userData
    );
  }

  deleteUser(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
