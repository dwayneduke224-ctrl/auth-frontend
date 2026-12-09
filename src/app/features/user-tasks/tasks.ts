
import {
  Component,
  signal,
  computed,
  inject,
  effect
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  TaskService,
  AdminTask,
  TaskFilters
} from '../../core/services/task.service';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-user-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './tasks.html',
  styleUrl: './tasks.css'
})
export class UserTasks {

  private taskService = inject(TaskService);
  private authService = inject(AuthService);

  currentUser = this.authService.currentUser;

  tasks = signal<AdminTask[]>([]);

  currentPage = signal(1);
  totalPages = signal(1);
  totalTaskCount = signal(0);

  loading = signal(false);
  saving = signal(false);
  summarizing = signal(false);

  errorMessage = signal('');
  successMessage = signal('');

  aiSummary = signal('');

  searchTerm = signal('');
  selectedFilter = signal('All Tasks');
  selectedPriority = signal('All');

  showTaskForm = signal(false);
  editingTaskId = signal<number | null>(null);

  taskForm = {
    title: '',
    priority: 'Medium' as 'Low' | 'Medium' | 'High',
    dueDate: '',
    description: ''
  };

  totalTasks = computed(() => this.totalTaskCount());

  pendingTasks = computed(() =>
    this.tasks().filter(task => task.status === 'Pending').length
  );

  doneTasks = computed(() =>
    this.tasks().filter(task => task.status === 'Done').length
  );

  filteredTasks = computed(() => this.tasks());

  constructor() {
    effect(() => {
      this.searchTerm();
      this.selectedFilter();
      this.selectedPriority();

      this.loadTasks(1);
    });
  }

  logout(): void {
    this.authService.logout();
  }

  loadTasks(page = this.currentPage()): void {
    const filters: TaskFilters = {
      search: this.searchTerm(),
      status: this.selectedFilter(),
      state: 'Active',
      priority: this.selectedPriority()
    };

    this.loading.set(true);
    this.errorMessage.set('');

    this.taskService.getTasks(page, 10, filters).subscribe({
      next: (response) => {
        this.tasks.set(response.data);
        this.currentPage.set(response.meta.page);
        this.totalPages.set(response.meta.totalPages);
        this.totalTaskCount.set(response.meta.total);
        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error loading assigned tasks:', error);
        this.errorMessage.set(
          error.error?.message || 'Unable to load your tasks.'
        );
        this.loading.set(false);
      }
    });
  }

  previousPage(): void {
    if (this.currentPage() > 1) {
      this.loadTasks(this.currentPage() - 1);
    }
  }

  nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.loadTasks(this.currentPage() + 1);
    }
  }

  startCreate(): void {
    this.resetForm();
    this.errorMessage.set('');
    this.successMessage.set('');
    this.showTaskForm.set(true);
  }

  startEdit(task: AdminTask): void {
    this.editingTaskId.set(task.id);

    this.taskForm = {
      title: task.title,
      priority: task.priority,
      dueDate: task.dueDate
        ? task.dueDate.split('T')[0]
        : '',
      description: task.description ?? ''
    };

    this.errorMessage.set('');
    this.successMessage.set('');
    this.showTaskForm.set(true);
  }

  createTask(): void {
    if (!this.taskForm.title.trim()) {
      this.errorMessage.set('Task title is required.');
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const taskData = {
      title: this.taskForm.title.trim(),
      description: this.taskForm.description.trim() || null,
      priority: this.taskForm.priority,
      dueDate: this.taskForm.dueDate || null
    };

    this.taskService.createTask(taskData).subscribe({
      next: () => {
        this.saving.set(false);
        this.successMessage.set('Task created successfully!');
        this.resetForm();
        this.loadTasks(1);
      },
      error: (error) => {
        console.error('Error creating task:', error);
        this.errorMessage.set(
          error.error?.message || 'Unable to create task.'
        );
        this.saving.set(false);
      }
    });
  }

  updateTask(): void {
    const taskId = this.editingTaskId();

    if (taskId === null) return;

    if (!this.taskForm.title.trim()) {
      this.errorMessage.set('Task title is required.');
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const taskData = {
      title: this.taskForm.title.trim(),
      description: this.taskForm.description.trim() || null,
      priority: this.taskForm.priority,
      dueDate: this.taskForm.dueDate || null
    };

    this.taskService.updateTask(taskId, taskData).subscribe({
      next: () => {
        this.saving.set(false);
        this.successMessage.set('Task updated successfully!');
        this.resetForm();
        this.loadTasks();
      },
      error: (error) => {
        console.error('Error updating task:', error);
        this.errorMessage.set(
          error.error?.message || 'Unable to update task.'
        );
        this.saving.set(false);
      }
    });
  }

  private formatAiSummary(summary: string): string {
    let formatted = summary
      .replace(/\r\n?/g, '\n')
      .replace(/\\n/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .trim();

    formatted = formatted.replace(
      /\s*(\d+\.\s*(?:Your Overall Task Progress|Overdue Tasks|Upcoming Tasks|Completed Tasks|Tasks That Need Attention|Personal Recommendations))/gi,
      '\n\n$1\n'
    );

    formatted = formatted.replace(
      /\s*(Total number of tasks:|Pending counts:|Done counts:|Disabled counts:|High priority counts:|Medium priority counts:|Low priority counts:)/gi,
      '\n$1'
    );

    formatted = formatted.replace(
      /\s*(ID:\s*\d+,?\s*Title:)/gi,
      '\n$1'
    );

    return formatted
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  summarizeWithAI(): void {
    this.summarizing.set(true);
    this.errorMessage.set('');
    this.aiSummary.set('');

    this.taskService.summarizeTasks().subscribe({
      next: (response) => {
        this.aiSummary.set(
          this.formatAiSummary(response.data.summary)
        );
        this.summarizing.set(false);
      },
      error: (error) => {
        console.error('Error generating AI summary:', error);
        this.errorMessage.set(
          error.error?.message || 'Unable to generate AI task summary.'
        );
        this.summarizing.set(false);
      }
    });
  }

  closeSummary(): void {
    this.aiSummary.set('');
  }

  markDone(task: AdminTask): void {
    if (task.status !== 'Pending') return;

    this.errorMessage.set('');
    this.successMessage.set('');

    this.taskService.updateTask(task.id, {
      status: 'Done'
    }).subscribe({
      next: () => {
        this.successMessage.set('Task marked as Done!');
        this.loadTasks();
      },
      error: (error) => {
        console.error('Error updating task status:', error);
        this.errorMessage.set(
          error.error?.message || 'Unable to update task status.'
        );
      }
    });
  }

  // REOPEN COMPLETED TASK
  reopenTask(task: AdminTask): void {
    if (task.status !== 'Done') return;

    this.errorMessage.set('');
    this.successMessage.set('');

    this.taskService.updateTask(task.id, {
      status: 'Pending'
    }).subscribe({
      next: () => {
        this.successMessage.set('Task reopened successfully!');
        this.loadTasks();
      },
      error: (error) => {
        console.error('Error reopening task:', error);
        this.errorMessage.set(
          error.error?.message || 'Unable to reopen task.'
        );
      }
    });
  }

  resetForm(): void {
    this.taskForm = {
      title: '',
      priority: 'Medium',
      dueDate: '',
      description: ''
    };

    this.editingTaskId.set(null);
    this.showTaskForm.set(false);
  }
}
