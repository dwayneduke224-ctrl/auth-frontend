
import {
  Component,
  signal,
  computed,
  inject,
  OnInit,
  effect
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  TaskService,
  AdminTask,
  TaskFilters
} from '../../../core/services/task.service';

import {
  UserService,
  AdminUser
} from '../../../core/services/user.service';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './tasks.html',
  styleUrl: './tasks.css',
})
export class Tasks implements OnInit {

  private taskService = inject(TaskService);
  private userService = inject(UserService);
  private authService = inject(AuthService);

  currentUser = this.authService.currentUser;

  tasks = signal<AdminTask[]>([]);
  users = signal<AdminUser[]>([]);

  // PAGINATION
  currentPage = signal(1);
  totalPages = signal(1);
  totalTaskCount = signal(0);

  loading = signal(false);
  saving = signal(false);

  errorMessage = signal('');
  successMessage = signal('');

  // AI SUMMARY
  aiSummaryLoading = signal(false);
  aiSummary = signal('');
  aiSummaryError = signal('');
  showAiSummary = signal(false);

  // FORMATTED AI SUMMARY
  formattedAiSummary = computed(() =>
    this.formatMarkdown(this.aiSummary())
  );

  // SEARCH AND FILTERS
  searchTerm = signal('');
  selectedFilter = signal('All Tasks');
  selectedState = signal('All States');
  selectedPriority = signal('All');
  selectedAssignee = signal('All');

  showTaskForm = signal(false);
  editingTaskId = signal<number | null>(null);

  taskForm = {
    title: '',
    priority: 'Medium' as 'Low' | 'Medium' | 'High',
    dueDate: '',
    assignee: '',
    description: ''
  };

  // TASK COUNTS
  totalTasks = computed(() => this.totalTaskCount());

  pendingTasks = computed(() =>
    this.tasks().filter(task => task.status === 'Pending').length
  );

  doneTasks = computed(() =>
    this.tasks().filter(task => task.status === 'Done').length
  );

  disabledTasks = computed(() =>
    this.tasks().filter(task => task.status === 'Disabled').length
  );

  filteredTasks = computed(() => this.tasks());

  // INITIALIZE FILTERS
  constructor() {
    effect(() => {
      this.searchTerm();
      this.selectedFilter();
      this.selectedState();
      this.selectedPriority();
      this.selectedAssignee();

      this.loadTasks(1);
    });
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  // FORMAT GEMINI MARKDOWN
  private formatMarkdown(markdown: string): string {
    if (!markdown) {
      return '';
    }

    // Escape HTML before applying formatting.
    const escaped = markdown
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');

    // Format inline bold and italic text.
    const formatInline = (text: string): string => {
      return text
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/__(.+?)__/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/_(.+?)_/g, '<em>$1</em>');
    };

    const lines = escaped.split(/\r?\n/);

    let html = '';
    let listType: 'ul' | 'ol' | null = null;

    const closeList = (): void => {
      if (listType) {
        html += `</${listType}>`;
        listType = null;
      }
    };

    for (const line of lines) {
      const trimmed = line.trim();

      if (!trimmed) {
        closeList();
        continue;
      }

      // Headings
      const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);

      if (heading) {
        closeList();

        const level = Math.min(heading[1].length + 1, 6);
        html += `<h${level}>${formatInline(heading[2])}</h${level}>`;
        continue;
      }

      // Bullet list
      const bullet = trimmed.match(/^[-*•]\s+(.+)$/);

      if (bullet) {
        if (listType !== 'ul') {
          closeList();
          html += '<ul>';
          listType = 'ul';
        }

        html += `<li>${formatInline(bullet[1])}</li>`;
        continue;
      }

      // Numbered list
      const numbered = trimmed.match(/^\d+[.)]\s+(.+)$/);

      if (numbered) {
        if (listType !== 'ol') {
          closeList();
          html += '<ol>';
          listType = 'ol';
        }

        html += `<li>${formatInline(numbered[1])}</li>`;
        continue;
      }

      closeList();

      // Normal paragraph
      html += `<p>${formatInline(trimmed)}</p>`;
    }

    closeList();

    return html;
  }

  // LOGOUT
  logout(): void {
    this.authService.logout();
  }

  // GENERATE AI TASK SUMMARY
  generateTaskSummary(): void {
    if (this.aiSummaryLoading()) {
      return;
    }

    this.aiSummaryLoading.set(true);
    this.aiSummaryError.set('');
    this.aiSummary.set('');
    this.showAiSummary.set(false);

    this.taskService.summarizeTasks().subscribe({
      next: (response) => {
        this.aiSummary.set(response.data.summary);
        this.showAiSummary.set(true);
        this.aiSummaryLoading.set(false);
      },
      error: (error) => {
        console.error('Error generating AI summary:', error);

        this.aiSummaryError.set(
          error.error?.message ||
          'Unable to generate AI summary. Please try again.'
        );

        this.aiSummaryLoading.set(false);
      }
    });
  }

  // CLOSE AI SUMMARY
  closeAiSummary(): void {
    this.showAiSummary.set(false);
    this.aiSummaryError.set('');
  }

  // LOAD TASKS
  loadTasks(page = this.currentPage()): void {

    const filters: TaskFilters = {
      search: this.searchTerm(),
      status: this.selectedFilter(),
      state: this.selectedState(),
      priority: this.selectedPriority(),
      assigneeId: this.selectedAssignee()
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
        console.error('Error loading tasks:', error);
        this.errorMessage.set('Unable to load tasks.');
        this.loading.set(false);
      }
    });
  }

  // PAGINATION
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

  // LOAD USERS
  loadUsers(): void {
    this.userService.getUsers(1, 100).subscribe({
      next: (response) => {
        this.users.set(response.data);
      },
      error: (error) => {
        console.error('Error loading users:', error);
      }
    });
  }

  // CREATE TASK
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
      dueDate: this.taskForm.dueDate || null,
      assigneeId: this.taskForm.assignee
        ? Number(this.taskForm.assignee)
        : null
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

  // START EDIT TASK
  startEdit(task: AdminTask): void {
    this.editingTaskId.set(task.id);

    this.taskForm = {
      title: task.title,
      priority: task.priority,
      dueDate: task.dueDate
        ? task.dueDate.split('T')[0]
        : '',
      assignee: task.assigneeId
        ? String(task.assigneeId)
        : '',
      description: task.description ?? ''
    };

    this.errorMessage.set('');
    this.successMessage.set('');
    this.showTaskForm.set(true);
  }

  // UPDATE TASK
  updateTask(): void {
    const taskId = this.editingTaskId();

    if (taskId === null) {
      return;
    }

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
      dueDate: this.taskForm.dueDate || null,
      assigneeId: this.taskForm.assignee
        ? Number(this.taskForm.assignee)
        : null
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

  // DELETE TASK
  deleteTask(task: AdminTask): void {
    const confirmed = confirm(
      `Are you sure you want to delete "${task.title}"?`
    );

    if (!confirmed) {
      return;
    }

    this.errorMessage.set('');
    this.successMessage.set('');

    this.taskService.deleteTask(task.id).subscribe({
      next: () => {
        this.successMessage.set('Task deleted successfully!');
        this.loadTasks();
      },
      error: (error) => {
        console.error('Error deleting task:', error);
        this.errorMessage.set(
          error.error?.message || 'Unable to delete task.'
        );
      }
    });
  }

  // UPDATE TASK STATUS
  updateTaskStatus(
    task: AdminTask,
    status: 'Pending' | 'Done' | 'Disabled'
  ): void {
    this.errorMessage.set('');
    this.successMessage.set('');

    this.taskService.updateTask(task.id, { status }).subscribe({
      next: () => {
        this.successMessage.set('Task status updated successfully!');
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

  // RESET FORM
  resetForm(): void {
    this.taskForm = {
      title: '',
      priority: 'Medium',
      dueDate: '',
      assignee: '',
      description: ''
    };

    this.editingTaskId.set(null);
    this.showTaskForm.set(false);
  }
}
