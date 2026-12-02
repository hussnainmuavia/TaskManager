
import {
  Component,
  inject,
  OnInit,
  OnDestroy,
  signal
} from '@angular/core';

import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import { TaskService } from './services/task';
import { Task } from './models/task';
import { Subject, of } from 'rxjs';
import {
  debounceTime,
  switchMap,
  catchError,
  takeUntil,
  tap
} from 'rxjs/operators';

@Component({
  selector: 'my-task-manager',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit, OnDestroy {

  private readonly taskService = inject(TaskService);

  // ==========================================
  // TASK LIST STATE
  // ==========================================

  tasks = signal<Task[]>([]);
  loading = signal(true);
  error = signal('');

  searchTitle = signal('');
  searchCompleted = signal<boolean | undefined>(undefined);
  searchStatus = signal<'all' | 'pending' | 'completed'>('all');
  searching = signal(false);
  searchError = signal('');

  private searchInput$ = new Subject<string>();
  private destroy$ = new Subject<void>();
  private searchChanges$ = new Subject<void>();


  // ==========================================
  // ADD TASK STATE
  // ==========================================

  saving = signal(false);
  formError = signal('');

  taskForm = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(100),
        Validators.pattern(/.*\S.*/)
      ]
    }),
    isCompleted: new FormControl(false, {
      nonNullable: true
    })
  });

  // ==========================================
  // EDIT TASK STATE
  // ==========================================

  editingTaskId = signal<number | null>(null);
  updating = signal(false);
  updateError = signal('');

  editForm = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(100),
        Validators.pattern(/.*\S.*/)
      ]
    }),
    isCompleted: new FormControl(false, {
      nonNullable: true
    })
  });

  // ==========================================
  // COMPONENT LIFECYCLE
  // ==========================================

  ngOnInit(): void {
    this.loadTasks();

    this.searchChanges$
      .pipe(
        debounceTime(300),
        switchMap(() => {
          const title = this.searchTitle();
          const status = this.searchStatus();

          const completed =
            status === 'all'
              ? undefined
              : status === 'completed';

          this.searching.set(true);
          this.searchError.set('');

          return this.taskService.searchTasks(title, completed)
            .pipe(
              catchError(err => {
                console.error('Search failed:', err);
                this.searchError.set('Unable to search tasks');
                return of(null);
              })
            );
        }),
        takeUntil(this.destroy$)
      )
      .subscribe(result => {
        if (result !== null) {
          this.tasks.set(result);
        }
        this.searching.set(false);
      });
  }

onSearchChange(value: string): void {
  this.searchTitle.set(value);
  this.searchChanges$.next();
}

onStatusChange(
  value: 'all' | 'pending' | 'completed'
): void {
  this.searchStatus.set(value);
  this.searchChanges$.next();
}

clearSearch(): void {
  this.searchTitle.set('');
  this.searchStatus.set('all');
  this.searchChanges$.next();
}

ngOnDestroy(): void {
  this.destroy$.next();
  this.destroy$.complete();
}

  // ==========================================
  // GET TASKS
  // ==========================================

  loadTasks(): void {
    this.loading.set(true);
    this.error.set('');

    this.taskService.getTasks().subscribe({
      next: (response: Task[]) => {
        this.tasks.set(response);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load tasks:', err);
        this.error.set('Unable to load tasks');
        this.loading.set(false);
      }
    });
  }

  // ==========================================
  // ADD TASK
  // ==========================================

  addTask(): void {

    if (this.taskForm.invalid || this.saving()) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const request = {
      title: this.taskForm.controls.title.value.trim(),
      isCompleted: this.taskForm.controls.isCompleted.value
    };

    if (!request.title) {
      this.taskForm.controls.title.setErrors({
        required: true
      });
      return;
    }

    this.saving.set(true);
    this.formError.set('');

    this.taskService.addTask(request).subscribe({
      next: (newTask: Task) => {

        this.tasks.update(current => [
          ...current,
          newTask
        ]);

        this.taskForm.reset();
        this.saving.set(false);
      },

      error: (err) => {
        console.error('Failed to add task:', err);
        this.formError.set('Unable to add task');
        this.saving.set(false);
      }
    });
  }

  // ==========================================
  // START EDIT TASK
  // ==========================================

  startEdit(task: Task): void {

    if (this.updating()) {
      return;
    }

    this.editingTaskId.set(task.id);
    this.updateError.set('');

    this.editForm.setValue({
      title: task.title,
      isCompleted: task.isCompleted
    });

    this.editForm.markAsPristine();
    this.editForm.markAsUntouched();
  }

  // ==========================================
  // CANCEL EDIT TASK
  // ==========================================

  cancelEdit(): void {

    if (this.updating()) {
      return;
    }

    this.editingTaskId.set(null);
    this.updateError.set('');
    this.editForm.reset();
  }

  // ==========================================
  // UPDATE TASK
  // ==========================================

  saveEdit(): void {

    const taskId = this.editingTaskId();

    if (
      taskId === null ||
      this.editForm.invalid ||
      this.updating()
    ) {
      this.editForm.markAllAsTouched();
      return;
    }

    const request = {
      title: this.editForm.controls.title.value.trim(),
      isCompleted: this.editForm.controls.isCompleted.value
    };

    if (!request.title) {
      this.editForm.controls.title.setErrors({
        required: true
      });
      return;
    }

    this.updating.set(true);
    this.updateError.set('');

    this.taskService.updateTask(taskId, request).subscribe({

      next: (updatedTask: Task) => {

        this.tasks.update(current =>
          current.map(task =>
            task.id === updatedTask.id
              ? updatedTask
              : task
          )
        );

        this.updating.set(false);
        this.cancelEdit();
      },

      error: (err) => {
        console.error('Failed to update task:', err);
        this.updateError.set('Unable to update task');
        this.updating.set(false);
      }
    });
  }

  deleteEdit(task: Task): void {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`
    );

    if (!confirmed) {
      return;
    }

    this.taskService.deleteTask(task.id).subscribe({
      next: () => {
        this.tasks.update(current =>
          current.filter(t => t.id !== task.id)
        );
      },
      error: (err) => {
        console.error('Delete failed:', err);
        alert('Unable to delete task');
      }
    });
  }

}
