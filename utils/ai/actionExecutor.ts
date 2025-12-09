import {
  Task,
  addTask,
  updateTask,
  deleteTask,
  getTasks,
  addReminder,
  Reminder,
  editComment,
  deleteComment as deleteTaskComment,
  handleTaskCompletion,
  // Ideas
  Idea,
  addIdea,
  updateIdea,
  deleteIdea,
  getIdeas,
  // Notes
  Note,
  addNote,
  updateNote,
  deleteNote,
  getNotes,
  pinNote,
  // Projects
  Project,
  addProject,
  updateProject,
  deleteProject,
  getProjects,
  // Teams
  Team,
  TeamMember,
  addTeam,
  updateTeam,
  deleteTeam,
  getTeams,
  addTeamMember,
  removeTeamMember,
} from '../storage';

// Action type definitions
export type ActionType =
  // Tasks
  | 'create_task'
  | 'update_task'
  | 'delete_task'
  | 'toggle_complete'
  | 'set_reminder'
  | 'set_focus_of_day'
  | 'add_comment'
  | 'edit_comment'
  | 'delete_comment'
  | 'update_importance'
  | 'set_due_date'
  // Ideas
  | 'create_idea'
  | 'update_idea'
  | 'delete_idea'
  // Notes
  | 'create_note'
  | 'update_note'
  | 'delete_note'
  | 'pin_note'
  // Projects
  | 'create_project'
  | 'update_project'
  | 'delete_project'
  // Teams
  | 'create_team'
  | 'update_team'
  | 'delete_team'
  | 'add_team_member'
  | 'remove_team_member'
  | 'assign_task_to_member';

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

export interface EditCommentActionData extends BaseActionData {
  type: 'edit_comment';
  taskId: string;
  commentId: string;
  newContent: string;
}

export interface DeleteCommentActionData extends BaseActionData {
  type: 'delete_comment';
  taskId: string;
  commentId: string;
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

// ============================================================================
// Idea Action Interfaces
// ============================================================================

export interface CreateIdeaActionData extends BaseActionData {
  type: 'create_idea';
  content: string;
}

export interface UpdateIdeaActionData extends BaseActionData {
  type: 'update_idea';
  ideaId: string;
  content: string;
}

export interface DeleteIdeaActionData extends BaseActionData {
  type: 'delete_idea';
  ideaId: string;
}

// ============================================================================
// Note Action Interfaces
// ============================================================================

export interface CreateNoteActionData extends BaseActionData {
  type: 'create_note';
  content: string;
  noteType?: 'note' | 'memory';
  projectId?: string;
  pinned?: boolean;
}

export interface UpdateNoteActionData extends BaseActionData {
  type: 'update_note';
  noteId: string;
  updates: {
    content?: string;
    pinned?: boolean;
    type?: 'note' | 'memory';
    projectId?: string;
  };
}

export interface DeleteNoteActionData extends BaseActionData {
  type: 'delete_note';
  noteId: string;
}

export interface PinNoteActionData extends BaseActionData {
  type: 'pin_note';
  noteId: string;
  pinned: boolean;
}

// ============================================================================
// Project Action Interfaces
// ============================================================================

export interface CreateProjectActionData extends BaseActionData {
  type: 'create_project';
  name: string;
  description?: string;
  context?: string;
  color?: string;
}

export interface UpdateProjectActionData extends BaseActionData {
  type: 'update_project';
  projectId: string;
  updates: {
    name?: string;
    description?: string;
    context?: string;
    color?: string;
  };
}

export interface DeleteProjectActionData extends BaseActionData {
  type: 'delete_project';
  projectId: string;
}

// ============================================================================
// Team Action Interfaces
// ============================================================================

export interface CreateTeamActionData extends BaseActionData {
  type: 'create_team';
  name: string;
  description?: string;
  color?: string;
  ownerId: string;
}

export interface UpdateTeamActionData extends BaseActionData {
  type: 'update_team';
  teamId: string;
  updates: {
    name?: string;
    description?: string;
    color?: string;
  };
}

export interface DeleteTeamActionData extends BaseActionData {
  type: 'delete_team';
  teamId: string;
}

export interface AddTeamMemberActionData extends BaseActionData {
  type: 'add_team_member';
  teamId: string;
  member: {
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'member';
  };
}

export interface RemoveTeamMemberActionData extends BaseActionData {
  type: 'remove_team_member';
  teamId: string;
  memberId: string;
}

export interface AssignTaskToMemberActionData extends BaseActionData {
  type: 'assign_task_to_member';
  taskId: string;
  assigneeId: string;
  teamId: string;
}

// ============================================================================
// Action Data Union Type
// ============================================================================

export type ActionData =
  // Tasks
  | CreateTaskActionData
  | UpdateTaskActionData
  | DeleteTaskActionData
  | ToggleCompleteActionData
  | SetReminderActionData
  | SetFocusOfDayActionData
  | AddCommentActionData
  | EditCommentActionData
  | DeleteCommentActionData
  | UpdateImportanceActionData
  | SetDueDateActionData
  // Ideas
  | CreateIdeaActionData
  | UpdateIdeaActionData
  | DeleteIdeaActionData
  // Notes
  | CreateNoteActionData
  | UpdateNoteActionData
  | DeleteNoteActionData
  | PinNoteActionData
  // Projects
  | CreateProjectActionData
  | UpdateProjectActionData
  | DeleteProjectActionData
  // Teams
  | CreateTeamActionData
  | UpdateTeamActionData
  | DeleteTeamActionData
  | AddTeamMemberActionData
  | RemoveTeamMemberActionData
  | AssignTaskToMemberActionData;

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
        // Tasks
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
        case 'edit_comment':
          return await this.executeEditComment(action);
        case 'delete_comment':
          return await this.executeDeleteComment(action);
        case 'update_importance':
          return await this.executeUpdateImportance(action);
        case 'set_due_date':
          return await this.executeSetDueDate(action);
        // Ideas
        case 'create_idea':
          return await this.executeCreateIdea(action);
        case 'update_idea':
          return await this.executeUpdateIdea(action);
        case 'delete_idea':
          return await this.executeDeleteIdea(action);
        // Notes
        case 'create_note':
          return await this.executeCreateNote(action);
        case 'update_note':
          return await this.executeUpdateNote(action);
        case 'delete_note':
          return await this.executeDeleteNote(action);
        case 'pin_note':
          return await this.executePinNote(action);
        // Projects
        case 'create_project':
          return await this.executeCreateProject(action);
        case 'update_project':
          return await this.executeUpdateProject(action);
        case 'delete_project':
          return await this.executeDeleteProject(action);
        // Teams
        case 'create_team':
          return await this.executeCreateTeam(action);
        case 'update_team':
          return await this.executeUpdateTeam(action);
        case 'delete_team':
          return await this.executeDeleteTeam(action);
        case 'add_team_member':
          return await this.executeAddTeamMember(action);
        case 'remove_team_member':
          return await this.executeRemoveTeamMember(action);
        case 'assign_task_to_member':
          return await this.executeAssignTaskToMember(action);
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

      // Use handleTaskCompletion for recurring task automation
      const result = await handleTaskCompletion(data.taskId, data.completed);

      const statusText = data.completed ? 'concluída' : 'reaberta';
      let message = `Tarefa "${existingTask.title}" ${statusText} com sucesso`;

      // Add info about recurring task creation
      if (result.recurringTaskCreated && result.newTaskId) {
        message += ` (próxima recorrência criada)`;
      }

      return {
        success: true,
        message,
        data: {
          taskId: data.taskId,
          completed: data.completed,
          recurringTaskCreated: result.recurringTaskCreated,
          newTaskId: result.newTaskId,
        },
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
   * Edit an existing comment
   */
  async executeEditComment(data: EditCommentActionData): Promise<ActionResult> {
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

      // Verify comment exists
      const comment = existingTask.comments?.find((c) => c.id === data.commentId);
      if (!comment) {
        return {
          success: false,
          message: `Comentário não encontrado`,
          error: 'COMMENT_NOT_FOUND',
        };
      }

      await editComment(data.taskId, data.commentId, data.newContent);

      return {
        success: true,
        message: `Comentário editado com sucesso`,
        data: { taskId: data.taskId, commentId: data.commentId, newContent: data.newContent },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao editar comentário',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Delete a comment from a task
   */
  async executeDeleteComment(data: DeleteCommentActionData): Promise<ActionResult> {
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

      // Verify comment exists
      const comment = existingTask.comments?.find((c) => c.id === data.commentId);
      if (!comment) {
        return {
          success: false,
          message: `Comentário não encontrado`,
          error: 'COMMENT_NOT_FOUND',
        };
      }

      await deleteTaskComment(data.taskId, data.commentId);

      return {
        success: true,
        message: `Comentário excluído com sucesso`,
        data: { taskId: data.taskId, commentId: data.commentId },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao excluir comentário',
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

  // ==========================================================================
  // Idea Methods
  // ==========================================================================

  /**
   * Create a new idea
   */
  async executeCreateIdea(data: CreateIdeaActionData): Promise<ActionResult> {
    try {
      const idea: Idea = {
        content: data.content,
        createdAt: new Date().toISOString(),
      };

      const docRef = await addIdea(idea);

      return {
        success: true,
        message: `Ideia salva com sucesso!`,
        data: { ideaId: docRef.id, idea },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao criar ideia',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Update an existing idea
   */
  async executeUpdateIdea(data: UpdateIdeaActionData): Promise<ActionResult> {
    try {
      const ideas = (await getIdeas()) as Idea[];
      const existingIdea = ideas.find((i) => i.id === data.ideaId);

      if (!existingIdea) {
        return {
          success: false,
          message: `Ideia com ID ${data.ideaId} não encontrada`,
          error: 'IDEA_NOT_FOUND',
        };
      }

      await updateIdea(data.ideaId, { content: data.content });

      return {
        success: true,
        message: `Ideia atualizada com sucesso`,
        data: { ideaId: data.ideaId, content: data.content },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao atualizar ideia',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Delete an idea
   */
  async executeDeleteIdea(data: DeleteIdeaActionData): Promise<ActionResult> {
    try {
      const ideas = (await getIdeas()) as Idea[];
      const existingIdea = ideas.find((i) => i.id === data.ideaId);

      if (!existingIdea) {
        return {
          success: false,
          message: `Ideia com ID ${data.ideaId} não encontrada`,
          error: 'IDEA_NOT_FOUND',
        };
      }

      await deleteIdea(data.ideaId);

      return {
        success: true,
        message: `Ideia excluída com sucesso`,
        data: { ideaId: data.ideaId },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao excluir ideia',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  // ==========================================================================
  // Note Methods
  // ==========================================================================

  /**
   * Create a new note
   */
  async executeCreateNote(data: CreateNoteActionData): Promise<ActionResult> {
    try {
      const note: Note = {
        content: data.content,
        createdAt: new Date().toISOString(),
        type: data.noteType || 'note',
        isPinned: data.pinned || false,
        projectId: data.projectId,
        savedByAI: true,
      };

      const docRef = await addNote(note);

      return {
        success: true,
        message: `Nota criada com sucesso`,
        data: { noteId: docRef.id, note },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao criar nota',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Update an existing note
   */
  async executeUpdateNote(data: UpdateNoteActionData): Promise<ActionResult> {
    try {
      const notes = (await getNotes()) as Note[];
      const existingNote = notes.find((n) => n.id === data.noteId);

      if (!existingNote) {
        return {
          success: false,
          message: `Nota com ID ${data.noteId} não encontrada`,
          error: 'NOTE_NOT_FOUND',
        };
      }

      await updateNote(data.noteId, data.updates);

      return {
        success: true,
        message: `Nota atualizada com sucesso`,
        data: { noteId: data.noteId, updates: data.updates },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao atualizar nota',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Delete a note
   */
  async executeDeleteNote(data: DeleteNoteActionData): Promise<ActionResult> {
    try {
      const notes = (await getNotes()) as Note[];
      const existingNote = notes.find((n) => n.id === data.noteId);

      if (!existingNote) {
        return {
          success: false,
          message: `Nota com ID ${data.noteId} não encontrada`,
          error: 'NOTE_NOT_FOUND',
        };
      }

      await deleteNote(data.noteId);

      return {
        success: true,
        message: `Nota excluída com sucesso`,
        data: { noteId: data.noteId },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao excluir nota',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Pin or unpin a note
   */
  async executePinNote(data: PinNoteActionData): Promise<ActionResult> {
    try {
      const notes = (await getNotes()) as Note[];
      const existingNote = notes.find((n) => n.id === data.noteId);

      if (!existingNote) {
        return {
          success: false,
          message: `Nota com ID ${data.noteId} não encontrada`,
          error: 'NOTE_NOT_FOUND',
        };
      }

      await pinNote(data.noteId, data.pinned);

      const statusText = data.pinned ? 'fixada' : 'desafixada';

      return {
        success: true,
        message: `Nota ${statusText} com sucesso`,
        data: { noteId: data.noteId, pinned: data.pinned },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao fixar/desafixar nota',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  // ==========================================================================
  // Project Methods
  // ==========================================================================

  /**
   * Create a new project
   */
  async executeCreateProject(data: CreateProjectActionData): Promise<ActionResult> {
    try {
      const project: Project = {
        name: data.name,
        description: data.description || '',
        createdAt: new Date().toISOString(),
        context: data.context,
        color: data.color || '#3B82F6',
      };

      const docRef = await addProject(project);

      return {
        success: true,
        message: `Projeto "${data.name}" criado com sucesso`,
        data: { projectId: docRef.id, project },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao criar projeto',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Update an existing project
   */
  async executeUpdateProject(data: UpdateProjectActionData): Promise<ActionResult> {
    try {
      const projects = (await getProjects()) as Project[];
      const existingProject = projects.find((p) => p.id === data.projectId);

      if (!existingProject) {
        return {
          success: false,
          message: `Projeto com ID ${data.projectId} não encontrado`,
          error: 'PROJECT_NOT_FOUND',
        };
      }

      await updateProject(data.projectId, data.updates);

      return {
        success: true,
        message: `Projeto "${existingProject.name}" atualizado com sucesso`,
        data: { projectId: data.projectId, updates: data.updates },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao atualizar projeto',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Delete a project
   */
  async executeDeleteProject(data: DeleteProjectActionData): Promise<ActionResult> {
    try {
      const projects = (await getProjects()) as Project[];
      const existingProject = projects.find((p) => p.id === data.projectId);

      if (!existingProject) {
        return {
          success: false,
          message: `Projeto com ID ${data.projectId} não encontrado`,
          error: 'PROJECT_NOT_FOUND',
        };
      }

      await deleteProject(data.projectId);

      return {
        success: true,
        message: `Projeto "${existingProject.name}" excluído com sucesso`,
        data: { projectId: data.projectId },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao excluir projeto',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  // ==========================================================================
  // Team Methods
  // ==========================================================================

  /**
   * Create a new team
   */
  async executeCreateTeam(data: CreateTeamActionData): Promise<ActionResult> {
    try {
      const team: Team = {
        name: data.name,
        description: data.description,
        ownerId: data.ownerId,
        members: [{
          id: data.ownerId,
          email: '',
          name: '',
          role: 'owner',
          joinedAt: new Date().toISOString(),
        }],
        color: data.color || '#3B82F6',
        createdAt: new Date().toISOString(),
      };

      const docRef = await addTeam(team);

      return {
        success: true,
        message: `Equipe "${data.name}" criada com sucesso`,
        data: { teamId: docRef.id, team },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao criar equipe',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Update an existing team
   */
  async executeUpdateTeam(data: UpdateTeamActionData): Promise<ActionResult> {
    try {
      const teams = (await getTeams()) as Team[];
      const existingTeam = teams.find((t) => t.id === data.teamId);

      if (!existingTeam) {
        return {
          success: false,
          message: `Equipe com ID ${data.teamId} não encontrada`,
          error: 'TEAM_NOT_FOUND',
        };
      }

      await updateTeam(data.teamId, data.updates);

      return {
        success: true,
        message: `Equipe "${existingTeam.name}" atualizada com sucesso`,
        data: { teamId: data.teamId, updates: data.updates },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao atualizar equipe',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Delete a team
   */
  async executeDeleteTeam(data: DeleteTeamActionData): Promise<ActionResult> {
    try {
      const teams = (await getTeams()) as Team[];
      const existingTeam = teams.find((t) => t.id === data.teamId);

      if (!existingTeam) {
        return {
          success: false,
          message: `Equipe com ID ${data.teamId} não encontrada`,
          error: 'TEAM_NOT_FOUND',
        };
      }

      await deleteTeam(data.teamId);

      return {
        success: true,
        message: `Equipe "${existingTeam.name}" excluída com sucesso`,
        data: { teamId: data.teamId },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao excluir equipe',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Add a member to a team
   */
  async executeAddTeamMember(data: AddTeamMemberActionData): Promise<ActionResult> {
    try {
      const teams = (await getTeams()) as Team[];
      const team = teams.find((t) => t.id === data.teamId);

      if (!team) {
        return {
          success: false,
          message: `Equipe com ID ${data.teamId} não encontrada`,
          error: 'TEAM_NOT_FOUND',
        };
      }

      const memberExists = team.members.some((m) => m.email === data.member.email);
      if (memberExists) {
        return {
          success: false,
          message: `Membro com email ${data.member.email} já está na equipe`,
          error: 'MEMBER_ALREADY_EXISTS',
        };
      }

      const newMember: TeamMember = {
        ...data.member,
        joinedAt: new Date().toISOString(),
      };

      await addTeamMember(data.teamId, newMember);

      return {
        success: true,
        message: `${data.member.name} adicionado à equipe "${team.name}"`,
        data: { teamId: data.teamId, member: newMember },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao adicionar membro à equipe',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Remove a member from a team
   */
  async executeRemoveTeamMember(data: RemoveTeamMemberActionData): Promise<ActionResult> {
    try {
      const teams = (await getTeams()) as Team[];
      const team = teams.find((t) => t.id === data.teamId);

      if (!team) {
        return {
          success: false,
          message: `Equipe com ID ${data.teamId} não encontrada`,
          error: 'TEAM_NOT_FOUND',
        };
      }

      const member = team.members.find((m) => m.id === data.memberId);
      if (!member) {
        return {
          success: false,
          message: `Membro não encontrado na equipe`,
          error: 'MEMBER_NOT_FOUND',
        };
      }

      if (member.role === 'owner') {
        return {
          success: false,
          message: `Não é possível remover o dono da equipe`,
          error: 'CANNOT_REMOVE_OWNER',
        };
      }

      await removeTeamMember(data.teamId, data.memberId);

      return {
        success: true,
        message: `${member.name} removido da equipe "${team.name}"`,
        data: { teamId: data.teamId, memberId: data.memberId },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao remover membro da equipe',
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Assign a task to a team member
   */
  async executeAssignTaskToMember(data: AssignTaskToMemberActionData): Promise<ActionResult> {
    try {
      const tasks = (await getTasks()) as Task[];
      const task = tasks.find((t) => t.id === data.taskId);

      if (!task) {
        return {
          success: false,
          message: `Tarefa com ID ${data.taskId} não encontrada`,
          error: 'TASK_NOT_FOUND',
        };
      }

      await updateTask(data.taskId, {
        assigneeId: data.assigneeId,
        teamId: data.teamId,
      });

      return {
        success: true,
        message: `Tarefa "${task.title}" atribuída com sucesso`,
        data: { taskId: data.taskId, assigneeId: data.assigneeId, teamId: data.teamId },
      };
    } catch (error) {
      return {
        success: false,
        message: 'Erro ao atribuir tarefa',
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

      case 'edit_comment':
      case 'delete_comment':
        if (!action.taskId || !action.commentId) {
          return { valid: false, error: 'IDs da tarefa e comentário são obrigatórios' };
        }
        if (action.type === 'edit_comment' && (!action.newContent || action.newContent.trim().length === 0)) {
          return { valid: false, error: 'Conteúdo do comentário é obrigatório' };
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

      // Ideas
      case 'create_idea':
        if (!action.content || action.content.trim().length === 0) {
          return { valid: false, error: 'Conteúdo da ideia é obrigatório' };
        }
        break;
      case 'update_idea':
      case 'delete_idea':
        if (!action.ideaId) {
          return { valid: false, error: 'ID da ideia não especificado' };
        }
        break;

      // Notes
      case 'create_note':
        if (!action.content || action.content.trim().length === 0) {
          return { valid: false, error: 'Conteúdo da nota é obrigatório' };
        }
        break;
      case 'update_note':
      case 'delete_note':
      case 'pin_note':
        if (!action.noteId) {
          return { valid: false, error: 'ID da nota não especificado' };
        }
        break;

      // Projects
      case 'create_project':
        if (!action.name || action.name.trim().length === 0) {
          return { valid: false, error: 'Nome do projeto é obrigatório' };
        }
        break;
      case 'update_project':
      case 'delete_project':
        if (!action.projectId) {
          return { valid: false, error: 'ID do projeto não especificado' };
        }
        break;

      // Teams
      case 'create_team':
        if (!action.name || action.name.trim().length === 0) {
          return { valid: false, error: 'Nome da equipe é obrigatório' };
        }
        if (!action.ownerId) {
          return { valid: false, error: 'ID do dono é obrigatório' };
        }
        break;
      case 'update_team':
      case 'delete_team':
        if (!action.teamId) {
          return { valid: false, error: 'ID da equipe não especificado' };
        }
        break;
      case 'add_team_member':
        if (!action.teamId) {
          return { valid: false, error: 'ID da equipe não especificado' };
        }
        if (!action.member || !action.member.email) {
          return { valid: false, error: 'Email do membro é obrigatório' };
        }
        break;
      case 'remove_team_member':
        if (!action.teamId || !action.memberId) {
          return { valid: false, error: 'IDs da equipe e membro são obrigatórios' };
        }
        break;
      case 'assign_task_to_member':
        if (!action.taskId || !action.assigneeId) {
          return { valid: false, error: 'IDs da tarefa e assignee são obrigatórios' };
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
