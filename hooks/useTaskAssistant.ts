import { useState, useEffect, useCallback, useRef } from 'react';
import { useRefresh } from '../contexts/RefreshContext';
import { useSession } from '../contexts/SessionContext';
import {
  getTasks,
  getProjects,
  getUserContext,
  addTask,
  updateTask,
  deleteTask,
  addProject,
  updateProject,
  addNote,
  Task,
  Project,
  UserContext,
} from '../utils/storage';
import { sendAgentMessage } from '../utils/ai';
import { auth } from '../utils/firebase';

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  actions?: ExecutedAction[];
}

export interface ExecutedAction {
  id: string;
  type: 'create_task' | 'update_task' | 'delete_task' | 'create_project' | 'update_project' | 'create_note';
  description: string;
  timestamp: string;
  data?: any;
  success: boolean;
  error?: string;
}

export interface ProactiveSuggestion {
  id: string;
  type: 'task_reminder' | 'productivity_tip' | 'task_suggestion' | 'workflow_optimization';
  title: string;
  description: string;
  actionable: boolean;
  action?: () => Promise<void>;
  timestamp: string;
}

export interface ProactiveNotification {
  id: string;
  type: 'overdue_task' | 'approaching_deadline' | 'idle_reminder' | 'achievement';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high';
  timestamp: string;
  dismissed: boolean;
}

interface UseTaskAssistantReturn {
  messages: AssistantMessage[];
  isLoading: boolean;
  suggestions: ProactiveSuggestion[];
  notifications: ProactiveNotification[];
  executedActions: ExecutedAction[];
  sendMessage: (message: string) => Promise<void>;
  clearConversation: () => void;
  getProactiveSuggestions: () => Promise<void>;
  dismissNotification: (id: string) => void;
}

const IDLE_TIMEOUT = 5 * 60 * 1000; // 5 minutes
const PROACTIVE_CHECK_INTERVAL = 10 * 60 * 1000; // 10 minutes

export const useTaskAssistant = (): UseTaskAssistantReturn => {
  const { triggerRefresh } = useRefresh();
  const { sessionId } = useSession();

  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<ProactiveSuggestion[]>([]);
  const [notifications, setNotifications] = useState<ProactiveNotification[]>([]);
  const [executedActions, setExecutedActions] = useState<ExecutedAction[]>([]);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [userContext, setUserContext] = useState<UserContext | null>(null);

  const lastActivityRef = useRef<number>(Date.now());
  const proactiveTimerRef = useRef<NodeJS.Timeout>();
  const idleTimerRef = useRef<NodeJS.Timeout>();

  // Load conversation history from sessionStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = sessionStorage.getItem(`assistant_messages_${sessionId}`);
      if (stored) {
        try {
          setMessages(JSON.parse(stored));
        } catch (e) {
          console.error('Failed to parse stored messages:', e);
        }
      }

      const storedActions = sessionStorage.getItem(`assistant_actions_${sessionId}`);
      if (storedActions) {
        try {
          setExecutedActions(JSON.parse(storedActions));
        } catch (e) {
          console.error('Failed to parse stored actions:', e);
        }
      }
    }
  }, [sessionId]);

  // Save conversation to sessionStorage
  useEffect(() => {
    if (typeof window !== 'undefined' && messages.length > 0) {
      sessionStorage.setItem(`assistant_messages_${sessionId}`, JSON.stringify(messages));
    }
  }, [messages, sessionId]);

  // Save executed actions to sessionStorage
  useEffect(() => {
    if (typeof window !== 'undefined' && executedActions.length > 0) {
      sessionStorage.setItem(`assistant_actions_${sessionId}`, JSON.stringify(executedActions));
    }
  }, [executedActions, sessionId]);

  // Fetch tasks, projects, and user context on mount
  const fetchData = useCallback(async () => {
    try {
      const userId = auth.currentUser?.uid;
      if (!userId) {
        console.warn('No authenticated user found');
        return;
      }

      const [fetchedTasks, fetchedProjects, fetchedContext] = await Promise.all([
        getTasks() as Promise<Task[]>,
        getProjects() as Promise<Project[]>,
        getUserContext(userId),
      ]);

      setTasks(fetchedTasks);
      setProjects(fetchedProjects);
      setUserContext(fetchedContext);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Build context string for AI
  const buildContext = useCallback((): string => {
    let context = 'Current system state:\n\n';

    if (userContext) {
      context += `User: ${userContext.name || 'User'}\n`;
      if (userContext.workingHours) {
        context += `Working Hours: ${userContext.workingHours}\n`;
      }
      if (userContext.preferences) {
        context += `Preferences: ${JSON.stringify(userContext.preferences)}\n`;
      }
      context += '\n';
    }

    context += `Tasks (${tasks.length}):\n`;
    tasks.slice(0, 10).forEach((task) => {
      context += `- [${task.completed ? 'x' : ' '}] ${task.title}`;
      if (task.dueDate) {
        context += ` (Due: ${new Date(task.dueDate).toLocaleDateString()})`;
      }
      if (task.importance) {
        context += ` [${task.importance}]`;
      }
      context += '\n';
    });

    if (tasks.length > 10) {
      context += `... and ${tasks.length - 10} more tasks\n`;
    }

    context += `\nProjects (${projects.length}):\n`;
    projects.slice(0, 5).forEach((project) => {
      context += `- ${project.name}: ${project.description}\n`;
    });

    if (projects.length > 5) {
      context += `... and ${projects.length - 5} more projects\n`;
    }

    context += '\nYou are a proactive task management assistant. You can:\n';
    context += '1. Create, update, and delete tasks\n';
    context += '2. Manage projects\n';
    context += '3. Provide productivity suggestions\n';
    context += '4. Analyze task patterns and priorities\n';
    context += '5. Set reminders and deadlines\n\n';
    context += 'When performing actions, use this format:\n';
    context += '[ACTION:CREATE_TASK] {"title": "...", "importance": "High", "dueDate": "..."}\n';
    context += '[ACTION:UPDATE_TASK] {"id": "...", "completed": true}\n';
    context += '[ACTION:DELETE_TASK] {"id": "..."}\n';
    context += '[ACTION:CREATE_PROJECT] {"name": "...", "description": "..."}\n';
    context += '[ACTION:CREATE_NOTE] {"content": "..."}\n';

    return context;
  }, [tasks, projects, userContext]);

  // Parse and execute actions from AI response
  const parseAndExecuteActions = useCallback(async (response: string): Promise<ExecutedAction[]> => {
    const actions: ExecutedAction[] = [];
    const actionRegex = /\[ACTION:(\w+)\]\s*({[^}]+})/g;
    let match;

    while ((match = actionRegex.exec(response)) !== null) {
      const [, actionType, actionDataStr] = match;

      try {
        const actionData = JSON.parse(actionDataStr);
        const action: ExecutedAction = {
          id: `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: actionType.toLowerCase() as ExecutedAction['type'],
          description: '',
          timestamp: new Date().toISOString(),
          data: actionData,
          success: false,
        };

        switch (actionType) {
          case 'CREATE_TASK': {
            const newTask: Task = {
              id: '',
              title: actionData.title,
              completed: false,
              createdAt: new Date().toISOString(),
              importance: actionData.importance || 'Med',
              dueDate: actionData.dueDate,
              description: actionData.description,
              projectId: actionData.projectId,
            };
            await addTask(newTask);
            action.success = true;
            action.description = `Created task: ${newTask.title}`;
            break;
          }

          case 'UPDATE_TASK': {
            const { id, ...updates } = actionData;
            await updateTask(id, updates);
            action.success = true;
            action.description = `Updated task: ${id}`;
            break;
          }

          case 'DELETE_TASK': {
            await deleteTask(actionData.id);
            action.success = true;
            action.description = `Deleted task: ${actionData.id}`;
            break;
          }

          case 'CREATE_PROJECT': {
            const newProject: Project = {
              name: actionData.name,
              description: actionData.description,
              createdAt: new Date().toISOString(),
              context: actionData.context,
              color: actionData.color,
            };
            await addProject(newProject);
            action.success = true;
            action.description = `Created project: ${newProject.name}`;
            break;
          }

          case 'UPDATE_PROJECT': {
            const { id, ...updates } = actionData;
            await updateProject(id, updates);
            action.success = true;
            action.description = `Updated project: ${id}`;
            break;
          }

          case 'CREATE_NOTE': {
            await addNote({
              content: actionData.content,
              createdAt: new Date().toISOString(),
              savedByAI: true,
            });
            action.success = true;
            action.description = `Created note`;
            break;
          }

          default:
            action.error = `Unknown action type: ${actionType}`;
        }

        actions.push(action);
      } catch (error) {
        actions.push({
          id: `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          type: actionType.toLowerCase() as ExecutedAction['type'],
          description: `Failed to execute ${actionType}`,
          timestamp: new Date().toISOString(),
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    if (actions.length > 0) {
      // Refresh data after executing actions
      await fetchData();
      triggerRefresh();
    }

    return actions;
  }, [fetchData, triggerRefresh]);

  // Send message to assistant
  const sendMessage = useCallback(async (message: string) => {
    if (!message.trim() || isLoading) return;

    setIsLoading(true);
    lastActivityRef.current = Date.now();

    const userMessage: AssistantMessage = {
      id: `msg_${Date.now()}_user`,
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);

    try {
      const context = buildContext();
      const response = await sendAgentMessage(message, context, 'agent');

      // Parse and execute actions
      const actions = await parseAndExecuteActions(response);

      // Remove action markers from response for display
      const cleanResponse = response.replace(/\[ACTION:\w+\]\s*{[^}]+}/g, '').trim();

      const assistantMessage: AssistantMessage = {
        id: `msg_${Date.now()}_assistant`,
        role: 'assistant',
        content: cleanResponse,
        timestamp: new Date().toISOString(),
        actions: actions.length > 0 ? actions : undefined,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setExecutedActions((prev) => [...prev, ...actions]);
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: AssistantMessage = {
        id: `msg_${Date.now()}_error`,
        role: 'assistant',
        content: 'Desculpe, ocorreu um erro ao processar sua mensagem. Por favor, tente novamente.',
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, buildContext, parseAndExecuteActions]);

  // Clear conversation
  const clearConversation = useCallback(() => {
    setMessages([]);
    setExecutedActions([]);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(`assistant_messages_${sessionId}`);
      sessionStorage.removeItem(`assistant_actions_${sessionId}`);
    }
  }, [sessionId]);

  // Generate proactive suggestions
  const getProactiveSuggestions = useCallback(async () => {
    const now = new Date();
    const newSuggestions: ProactiveSuggestion[] = [];

    // Check for overdue tasks
    const overdueTasks = tasks.filter(
      (t) => !t.completed && t.dueDate && new Date(t.dueDate) < now
    );

    if (overdueTasks.length > 0) {
      newSuggestions.push({
        id: `suggestion_overdue_${Date.now()}`,
        type: 'task_reminder',
        title: 'Tarefas Atrasadas',
        description: `Você tem ${overdueTasks.length} tarefa(s) atrasada(s). Deseja priorizá-las?`,
        actionable: true,
        timestamp: new Date().toISOString(),
        action: async () => {
          const message = 'Mostre-me minhas tarefas atrasadas e ajude-me a priorizá-las';
          await sendMessage(message);
        },
      });
    }

    // Check for tasks due soon (next 24 hours)
    const upcomingTasks = tasks.filter((t) => {
      if (!t.dueDate || t.completed) return false;
      const dueDate = new Date(t.dueDate);
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      return dueDate >= now && dueDate <= tomorrow;
    });

    if (upcomingTasks.length > 0) {
      newSuggestions.push({
        id: `suggestion_upcoming_${Date.now()}`,
        type: 'task_reminder',
        title: 'Tarefas Próximas',
        description: `${upcomingTasks.length} tarefa(s) vencem nas próximas 24 horas`,
        actionable: true,
        timestamp: new Date().toISOString(),
        action: async () => {
          const message = 'Quais tarefas vencem em breve?';
          await sendMessage(message);
        },
      });
    }

    // Productivity tip based on task completion rate
    const completedToday = tasks.filter((t) => {
      if (!t.completed) return false;
      const createdDate = new Date(t.createdAt);
      return createdDate.toDateString() === now.toDateString();
    });

    if (completedToday.length >= 5) {
      newSuggestions.push({
        id: `suggestion_productivity_${Date.now()}`,
        type: 'productivity_tip',
        title: 'Ótimo Progresso!',
        description: `Você completou ${completedToday.length} tarefas hoje. Continue assim!`,
        actionable: false,
        timestamp: new Date().toISOString(),
      });
    }

    // Suggest task creation if no tasks for today
    const tasksForToday = tasks.filter((t) => {
      if (t.completed) return false;
      if (!t.dueDate) return false;
      return new Date(t.dueDate).toDateString() === now.toDateString();
    });

    if (tasksForToday.length === 0 && tasks.filter((t) => !t.completed).length < 3) {
      newSuggestions.push({
        id: `suggestion_create_${Date.now()}`,
        type: 'task_suggestion',
        title: 'Planeje seu Dia',
        description: 'Você não tem tarefas agendadas para hoje. Que tal planejar suas atividades?',
        actionable: true,
        timestamp: new Date().toISOString(),
        action: async () => {
          const message = 'Ajude-me a planejar minhas tarefas para hoje';
          await sendMessage(message);
        },
      });
    }

    setSuggestions(newSuggestions);
  }, [tasks, sendMessage]);

  // Generate proactive notifications
  const generateProactiveNotifications = useCallback(() => {
    const now = new Date();
    const newNotifications: ProactiveNotification[] = [];

    // Check for overdue tasks
    const overdueTasks = tasks.filter(
      (t) => !t.completed && t.dueDate && new Date(t.dueDate) < now
    );

    if (overdueTasks.length > 0) {
      newNotifications.push({
        id: `notification_overdue_${Date.now()}`,
        type: 'overdue_task',
        title: 'Tarefas Atrasadas',
        message: `${overdueTasks.length} tarefa(s) estão atrasadas`,
        priority: 'high',
        timestamp: new Date().toISOString(),
        dismissed: false,
      });
    }

    // Check for approaching deadlines (next 2 hours)
    const approachingTasks = tasks.filter((t) => {
      if (!t.dueDate || t.completed) return false;
      const dueDate = new Date(t.dueDate);
      const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);
      return dueDate >= now && dueDate <= twoHoursLater;
    });

    if (approachingTasks.length > 0) {
      newNotifications.push({
        id: `notification_approaching_${Date.now()}`,
        type: 'approaching_deadline',
        title: 'Prazo Próximo',
        message: `${approachingTasks.length} tarefa(s) vencem em breve`,
        priority: 'medium',
        timestamp: new Date().toISOString(),
        dismissed: false,
      });
    }

    // Idle reminder if no activity for IDLE_TIMEOUT
    const timeSinceActivity = Date.now() - lastActivityRef.current;
    if (timeSinceActivity >= IDLE_TIMEOUT && tasks.filter((t) => !t.completed).length > 0) {
      newNotifications.push({
        id: `notification_idle_${Date.now()}`,
        type: 'idle_reminder',
        title: 'Continue Progredindo',
        message: 'Você está inativo há um tempo. Que tal continuar suas tarefas?',
        priority: 'low',
        timestamp: new Date().toISOString(),
        dismissed: false,
      });
    }

    setNotifications((prev) => {
      const existingIds = prev.map((n) => n.type);
      const filtered = newNotifications.filter((n) => !existingIds.includes(n.type));
      return [...prev, ...filtered];
    });
  }, [tasks]);

  // Dismiss notification
  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, dismissed: true } : n))
    );
  }, []);

  // Setup proactive checking
  useEffect(() => {
    // Initial check
    getProactiveSuggestions();
    generateProactiveNotifications();

    // Periodic checks
    proactiveTimerRef.current = setInterval(() => {
      getProactiveSuggestions();
      generateProactiveNotifications();
    }, PROACTIVE_CHECK_INTERVAL);

    return () => {
      if (proactiveTimerRef.current) {
        clearInterval(proactiveTimerRef.current);
      }
    };
  }, [getProactiveSuggestions, generateProactiveNotifications]);

  // Track user activity
  useEffect(() => {
    const handleActivity = () => {
      lastActivityRef.current = Date.now();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('mousemove', handleActivity);
      window.addEventListener('keydown', handleActivity);
      window.addEventListener('click', handleActivity);

      return () => {
        window.removeEventListener('mousemove', handleActivity);
        window.removeEventListener('keydown', handleActivity);
        window.removeEventListener('click', handleActivity);
      };
    }
  }, []);

  return {
    messages,
    isLoading,
    suggestions,
    notifications: notifications.filter((n) => !n.dismissed),
    executedActions,
    sendMessage,
    clearConversation,
    getProactiveSuggestions,
    dismissNotification,
  };
};
