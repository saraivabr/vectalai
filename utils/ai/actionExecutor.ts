import {
  Task,
  addTask,
  updateTask,
  deleteTask,
  getTasks,
  addReminder,
  Reminder,
} from '../storage';

// Action type definitions
export type ActionType =
  | 'create_task'
  | 'update_task'
  | 'delete_task'
  | 'toggle_complete'
  | 'set_reminder'
  | 'set_focus_of_day'
  | 'add_comment'
  | 'update_importance'
  | 'set_due_date';

export interface BaseActionData {
  type: ActionType;
}

export interface CreateTaskActionData extends BaseActionData {
  type: 'create_task';
  title: string;
  description?: string;
  dueDate?: string;
  importance?: 'Min' | 'Low' | 'Med' | 'High' | 'Max';
  projectId?: string;
  recurring?: boolean;
  recurringDetails?: string;
  checklist?: Array<{ content: string; completed: boolean }>;
}

export interface UpdateTaskActionData extends BaseActionData {
  type: 'update_task';
  taskId: string;
  updates: Partial<Task>;
}

export interface DeleteTaskActionData extends BaseActionData {
  type: 'delete_task';
  taskId: string;
}

export interface ToggleCompleteActionData extends BaseActionData {
  type: 'toggle_complete';
  taskId: string;
  completed: boolean;
}

export interface SetReminderActionData extends BaseActionData {
  type: 'set_reminder';
  title: string;
  description?: string;
  datetime: string;
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  notificationType: 'push' | 'email' | 'both';
  linkedTaskId?: string;
  linkedProjectId?: string;
  userId: string;
}

export interface SetFocusOfDayActionData extends BaseActionData {
  type: 'set_focus_of_day';
  taskId: string;
}

export interface AddCommentActionData extends BaseActionData {
  type: 'add_comment';
  taskId: string;
  comment: string;
}

export interface UpdateImportanceActionData extends BaseActionData {
  type: 'update_importance';
  taskId: string;
  importance: 'Min' | 'Low' | 'Med' | 'High' | 'Max';
}

export interface SetDueDateActionData extends BaseActionData {
  type: 'set_due_date';
  taskId: string;
  dueDate: string;
}

export type ActionData =
  | CreateTaskActionData
  | UpdateTaskActionData
  | DeleteTaskActionData
  | ToggleCompleteActionData
  | SetReminderActionData
  | SetFocusOfDayActionData
  | AddCommentActionData
  | UpdateImportanceActionData
  | SetDueDateActionData;

// Action result types
export interface ActionResult {
  success: boolean;
  message: string;
  data?: any;
  error?: string;
}

export interface BulkActionResult {
  totalActions: number;
  successCount: number;
  failureCount: number;
  results: ActionResult[];
  summary: string;
}

/**
 * ActionExecutor class - Executes AI-parsed actions with validation and error handling
 */
export class ActionExecutor {
  /**
   * Execute a single action
   */
  async executeAction(action: ActionData): Promise<ActionResult> {
    try {
      // Validate action before execution
      const validation = this.validateAction(action);
      if (!validation.valid) {
        return {
          success: false,
          message: validation.error || 'Ação inválida',
          error: validation.error,
        };
      }

      // Route to specific action executor
      switch (action.type) {
        case 'create_task':
          return await this.executeCreateTask(action);
        case 'update_task':
          return await this.executeUpdateTask(action);
        case 'delete_task':
          return await this.executeDeleteTask(action);
        case 'toggle_complete':
          return await this.executeToggleComplete(action);
        case 'set_reminder':
          return await this.executeSetReminder(action);
        case 'set_focus_of_day':
          return await this.executeSetFocusOfDay(action);
        case 'add_comment':
          return await this.executeAddComment(action);
        case 'update_importance':
          return await this.executeUpdateImportance(action);
        case 'set_due_date':
          return await this.executeSetDueDate(action);
        default:
          return {
            success: false,
            message: `Tipo de ação desconhecido: ${(action as any).type}`,
            error: 'UNKNOWN_ACTION_TYPE',
          };
      }
    } catch (error) {
      console.error('Error executing action:', error);
      return {
        success: false,
        message: 'Erro ao executar ação',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Execute multiple actions in sequence
   */
  async executeBulkActions(actions: ActionData[]): Promise<BulkActionResult> {
    const results: ActionResult[] = [];
    let successCount = 0;
    let failureCount = 0;

    for (const action of actions) {
      const result = await this.executeAction(action);
      results.push(result);

      if (result.success) {
        successCount++;
      } else {
        failureCount++;
      }
    }

    const summary = this.generateBulkSummary(successCount, failureCount, actions.length);

    return {
      totalActions: actions.length,
      successCount,
      failureCount,
      results,
      summary,
    };
  }

  /**
   * Create a new task
   */
  async executeCreateTask(data: CreateTaskActionData): Promise<ActionResult> {
    try {
      const task: Task = {
        id: '', // Will be set by Firestore
        title: data.title,
        completed: false,
        createdAt: new Date().toISOString(),
        description: data.description,
        dueDate: data.dueDate,
        importance: data.importance || 'Med',
        projectId: data.projectId,
        recurring: data.recurring,
        recurringDetails: data.recurringDetails,
        checklist: data.checklist?.map((item, index) => ({
          id: `checklist-${Date.now()}-${index}`,
          content: item.content,
          completed: item.completed || false,
        })),
      };

      const docRef = await addTask(task);

      return {
        success: true,
        message: `Tarefa "${data.title}" criada com sucesso`,
        data: { taskId: docRef.id, task },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao criar tarefa',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Update an existing task
   */
  async executeUpdateTask(data: UpdateTaskActionData): Promise<ActionResult> {
    try {
      // Verify task exists
      const tasks = (await getTasks()) as Task[];
      const existingTask = tasks.find((t) => t.id === data.taskId);

      if (!existingTask) {
        return {
          success: false,
          message: `Tarefa com ID ${data.taskId} não encontrada`,
          error: 'TASK_NOT_FOUND',
        };
      }

      await updateTask(data.taskId, data.updates);

      return {
        success: true,
        message: `Tarefa "${existingTask.title}" atualizada com sucesso`,
        data: { taskId: data.taskId, updates: data.updates },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao atualizar tarefa',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Delete a task
   */
  async executeDeleteTask(data: DeleteTaskActionData): Promise<ActionResult> {
    try {
      // Verify task exists
      const tasks = (await getTasks()) as Task[];
      const existingTask = tasks.find((t) => t.id === data.taskId);

      if (!existingTask) {
        return {
          success: false,
          message: `Tarefa com ID ${data.taskId} não encontrada`,
          error: 'TASK_NOT_FOUND',
        };
      }

      await deleteTask(data.taskId);

      return {
        success: true,
        message: `Tarefa "${existingTask.title}" excluída com sucesso`,
        data: { taskId: data.taskId },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao excluir tarefa',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Toggle task completion status
   */
  async executeToggleComplete(data: ToggleCompleteActionData): Promise<ActionResult> {
    try {
      // Verify task exists
      const tasks = (await getTasks()) as Task[];
      const existingTask = tasks.find((t) => t.id === data.taskId);

      if (!existingTask) {
        return {
          success: false,
          message: `Tarefa com ID ${data.taskId} não encontrada`,
          error: 'TASK_NOT_FOUND',
        };
      }

      await updateTask(data.taskId, { completed: data.completed });

      const statusText = data.completed ? 'concluída' : 'reaberta';

      return {
        success: true,
        message: `Tarefa "${existingTask.title}" ${statusText} com sucesso`,
        data: { taskId: data.taskId, completed: data.completed },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao alterar status da tarefa',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Create a reminder
   */
  async executeSetReminder(data: SetReminderActionData): Promise<ActionResult> {
    try {
      const reminder: Reminder = {
        title: data.title,
        description: data.description,
        datetime: data.datetime,
        recurrence: data.recurrence || 'none',
        notificationType: data.notificationType,
        linkedTaskId: data.linkedTaskId,
        linkedProjectId: data.linkedProjectId,
        userId: data.userId,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      const docRef = await addReminder(reminder);

      return {
        success: true,
        message: `Lembrete "${data.title}" criado com sucesso`,
        data: { reminderId: docRef.id, reminder },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao criar lembrete',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Set a task as focus of the day
   */
  async executeSetFocusOfDay(data: SetFocusOfDayActionData): Promise<ActionResult> {
    try {
      // Verify task exists
      const tasks = (await getTasks()) as Task[];
      const existingTask = tasks.find((t) => t.id === data.taskId);

      if (!existingTask) {
        return {
          success: false,
          message: `Tarefa com ID ${data.taskId} não encontrada`,
          error: 'TASK_NOT_FOUND',
        };
      }

      // Clear previous focus of day
      for (const task of tasks) {
        if (task.isFocusOfDay && task.id !== data.taskId) {
          await updateTask(task.id, { isFocusOfDay: false });
        }
      }

      // Set new focus
      await updateTask(data.taskId, { isFocusOfDay: true });

      return {
        success: true,
        message: `Tarefa "${existingTask.title}" definida como foco do dia`,
        data: { taskId: data.taskId },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao definir foco do dia',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Add a comment to a task
   */
  async executeAddComment(data: AddCommentActionData): Promise<ActionResult> {
    try {
      // Verify task exists
      const tasks = (await getTasks()) as Task[];
      const existingTask = tasks.find((t) => t.id === data.taskId);

      if (!existingTask) {
        return {
          success: false,
          message: `Tarefa com ID ${data.taskId} não encontrada`,
          error: 'TASK_NOT_FOUND',
        };
      }

      const newComment = {
        id: `comment-${Date.now()}`,
        content: data.comment,
        createdAt: new Date().toISOString(),
      };

      const updatedComments = [...(existingTask.comments || []), newComment];

      await updateTask(data.taskId, { comments: updatedComments });

      return {
        success: true,
        message: `Comentário adicionado à tarefa "${existingTask.title}"`,
        data: { taskId: data.taskId, comment: newComment },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao adicionar comentário',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Update task importance
   */
  async executeUpdateImportance(data: UpdateImportanceActionData): Promise<ActionResult> {
    try {
      // Verify task exists
      const tasks = (await getTasks()) as Task[];
      const existingTask = tasks.find((t) => t.id === data.taskId);

      if (!existingTask) {
        return {
          success: false,
          message: `Tarefa com ID ${data.taskId} não encontrada`,
          error: 'TASK_NOT_FOUND',
        };
      }

      await updateTask(data.taskId, { importance: data.importance });

      const importanceLabels = {
        Min: 'Mínima',
        Low: 'Baixa',
        Med: 'Média',
        High: 'Alta',
        Max: 'Máxima',
      };

      return {
        success: true,
        message: `Importância da tarefa "${existingTask.title}" alterada para ${
          importanceLabels[data.importance]
        }`,
        data: { taskId: data.taskId, importance: data.importance },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao atualizar importância',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Set or update task due date
   */
  async executeSetDueDate(data: SetDueDateActionData): Promise<ActionResult> {
    try {
      // Verify task exists
      const tasks = (await getTasks()) as Task[];
      const existingTask = tasks.find((t) => t.id === data.taskId);

      if (!existingTask) {
        return {
          success: false,
          message: `Tarefa com ID ${data.taskId} não encontrada`,
          error: 'TASK_NOT_FOUND',
        };
      }

      await updateTask(data.taskId, { dueDate: data.dueDate });

      const formattedDate = new Date(data.dueDate).toLocaleDateString('pt-BR');

      return {
        success: true,
        message: `Data de vencimento da tarefa "${existingTask.title}" definida para ${formattedDate}`,
        data: { taskId: data.taskId, dueDate: data.dueDate },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao definir data de vencimento',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Validate action data before execution
   */
  private validateAction(action: ActionData): { valid: boolean; error?: string } {
    // Common validations
    if (!action.type) {
      return { valid: false, error: 'Tipo de ação não especificado' };
    }

    // Type-specific validations
    switch (action.type) {
      case 'create_task':
        if (!action.title || action.title.trim().length === 0) {
          return { valid: false, error: 'Título da tarefa é obrigatório' };
        }
        if (action.title.length > 200) {
          return { valid: false, error: 'Título da tarefa muito longo (máximo 200 caracteres)' };
        }
        if (action.dueDate && !this.isValidDate(action.dueDate)) {
          return { valid: false, error: 'Data de vencimento inválida' };
        }
        break;

      case 'update_task':
      case 'delete_task':
      case 'toggle_complete':
      case 'set_focus_of_day':
      case 'add_comment':
      case 'update_importance':
      case 'set_due_date':
        if (!action.taskId) {
          return { valid: false, error: 'ID da tarefa não especificado' };
        }
        break;

      case 'set_reminder':
        if (!action.title || action.title.trim().length === 0) {
          return { valid: false, error: 'Título do lembrete é obrigatório' };
        }
        if (!action.datetime || !this.isValidDate(action.datetime)) {
          return { valid: false, error: 'Data e hora do lembrete inválida' };
        }
        if (!action.userId) {
          return { valid: false, error: 'ID do usuário não especificado' };
        }
        break;
    }

    return { valid: true };
  }

  /**
   * Check if a date string is valid
   */
  private isValidDate(dateString: string): boolean {
    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date.getTime());
  }

  /**
   * Generate summary for bulk actions
   */
  private generateBulkSummary(
    successCount: number,
    failureCount: number,
    total: number
  ): string {
    if (failureCount === 0) {
      return `Todas as ${total} ações foram executadas com sucesso`;
    }

    if (successCount === 0) {
      return `Todas as ${total} ações falharam`;
    }

    return `${successCount} de ${total} ações executadas com sucesso, ${failureCount} falharam`;
  }
}

// Export singleton instance
export const actionExecutor = new ActionExecutor();
