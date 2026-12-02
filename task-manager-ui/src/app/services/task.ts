
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Task } from '../models/task';
import { CreateTaskRequest } from '../models/create-task-request';
import { required } from '@angular/forms/signals';
import { UpdateTaskRequest } from '../models/update-task-request';


@Injectable({
  providedIn: 'root'
})
export class TaskService {

  private http = inject(HttpClient);

//  private apiUrl = 'http://localhost:5228/api/tasks';
  private apiUrl =
  'https://task-manager-learning-api.azurewebsites.net/api/tasks';
  

  getTasks(): Observable<Task[]> {
    return this.http.get<Task[]>(this.apiUrl);
  }

  addTask(request: CreateTaskRequest): Observable<Task> {
    return this.http.post<Task>(this.apiUrl, request);
  }

  updateTaskX (request : CreateTaskRequest) : Observable<Task> {
    var postCall = this.http.post<Task>(this.apiUrl, request)
    return postCall
  }

  updateTask(
    id: number,
    request: UpdateTaskRequest
  ): Observable<Task> {

    return this.http.put<Task>(
      `${this.apiUrl}/${id}`,
      request
    );
  }


  searchTasks(
    title: string,
    completed?: boolean
  ): Observable<Task[]> {

    const params: Record<string, string> = {};

    if (title.trim()) {
      params['title'] = title.trim();
    }

    if (completed !== undefined) {
      params['completed'] = String(completed);
    }

    return this.http.get<Task[]>(
      `${this.apiUrl}/search`,
      { params }
    );
  }


deleteTask(id: number): Observable<void> {
  return this.http.delete<void>(
    `${this.apiUrl}/${id}`
  );
}

}

