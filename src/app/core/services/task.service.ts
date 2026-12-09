
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface TaskAssignee {
  id: number;
  name: string;
  email: string;
}

export interface AdminTask {
  id: number;
  title: string;
  description: string | null;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Pending' | 'Done' | 'Disabled';
  dueDate: string | null;
  assigneeId: number | null;
  assignee: TaskAssignee | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TasksResponse {
  success: boolean;
  data: AdminTask[];
  meta: TaskPaginationMeta;
}

export interface TaskResponse {
  success: boolean;
  data: AdminTask;
}

export interface TaskSummaryResponse {
  success: boolean;
  data: {
    summary: string;
  };
}

export interface TaskFilters {
  search?: string;
  status?: string;
  state?: string;
  priority?: string;
  assigneeId?: string;
}

export interface CreateTaskData {
  title: string;
  description?: string | null;
  priority: 'Low' | 'Medium' | 'High';
  status?: 'Pending' | 'Done' | 'Disabled';
  dueDate?: string | null;
  assigneeId?: number | null;
}

export interface UpdateTaskData {
  title?: string;
  description?: string | null;
  priority?: 'Low' | 'Medium' | 'High';
  status?: 'Pending' | 'Done' | 'Disabled';
  dueDate?: string | null;
  assigneeId?: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/tasks`;

  // GET ALL TASKS WITH SEARCH AND FILTERS
  getTasks(
    page = 1,
    limit = 10,
    filters: TaskFilters = {}
  ): Observable<TasksResponse> {

    let params = new HttpParams()
      .set('page', page)
      .set('limit', limit);

    if (filters.search?.trim()) {
      params = params.set('search', filters.search.trim());
    }

    if (filters.status && filters.status !== 'All Tasks') {
      params = params.set('status', filters.status);
    }

    if (filters.state && filters.state !== 'All States') {
      params = params.set('state', filters.state);
    }

    if (filters.priority && filters.priority !== 'All') {
      params = params.set('priority', filters.priority);
    }

    if (filters.assigneeId && filters.assigneeId !== 'All') {
      params = params.set('assigneeId', filters.assigneeId);
    }

    return this.http.get<TasksResponse>(this.apiUrl, { params });
  }

  // GENERATE AI TASK SUMMARY
  summarizeTasks(): Observable<TaskSummaryResponse> {
    return this.http.get<TaskSummaryResponse>(
      `${this.apiUrl}/summary/ai`
    );
  }

  // GET TASK BY ID
  getTaskById(id: number): Observable<TaskResponse> {
    return this.http.get<TaskResponse>(`${this.apiUrl}/${id}`);
  }

  // CREATE TASK
  createTask(taskData: CreateTaskData): Observable<TaskResponse> {
    return this.http.post<TaskResponse>(this.apiUrl, taskData);
  }

  // UPDATE TASK
  updateTask(id: number, taskData: UpdateTaskData): Observable<TaskResponse> {
    return this.http.put<TaskResponse>(
      `${this.apiUrl}/${id}`,
      taskData
    );
  }

  // DELETE TASK
  deleteTask(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
