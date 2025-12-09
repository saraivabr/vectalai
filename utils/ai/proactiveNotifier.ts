import { Task } from '../storage';

interface Reminder {
  id: string;
  title: string;
  dueDate: Date;
  recurrence?: string;
}

interface Habit {
  id: string;
  title: string;
  streak: number;
  lastCompleted?: Date;
  frequency?: 'daily' | 'weekly';
}

export interface UserPreferences {
  workingHours?: {
    start: number; // Hour (0-23)
    end: number;   // Hour (0-23)
  };
  maxNotificationsPerHour?: number;
  enabledChannels?: NotificationChannel[];
  quietHours?: {
    start: number;
    end: number;
  };
  notificationTypes?: {
    overdue?: boolean;
    deadline?: boolean;
    digest?: boolean;
    review?: boolean;
    streak?: boolean;
    reminder?: boolean;
    celebration?: boolean;
    weeklyReview?: boolean;
    idleAlert?: boolean;
    milestone?: boolean;
  };
}

export type NotificationChannel = 'in-app' | 'email' | 'push';

export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';

export type NotificationType =
  | 'overdue'
  | 'deadline'
  | 'digest'
  | 'review'
  | 'streak'
  | 'reminder'
  | 'celebration'
  | 'weeklyReview'
  | 'idleAlert'
  | 'milestone';

export interface ProactiveNotification {
  id: string;
  type: NotificationType;
  priority: NotificationPriority;
  title: string;
  message: string;
  data: any;
  timestamp: Date;
  channels: NotificationChannel[];
  snoozedUntil?: Date;
  actionUrl?: string;
}

export interface NotificationInteraction {
  notificationId: string;
  action: 'clicked' | 'dismissed' | 'snoozed' | 'completed';
  timestamp: Date;
  effectivenessScore?: number; // 0-1, did it lead to action?
}

export interface NotificationContext {
  tasks: Task[];
  habits: Habit[];
  reminders: Reminder[];
  userPreferences: UserPreferences;
  lastActivityTimestamp?: Date;
  completedTasksCount?: number;
}

export class ProactiveNotifier {
  private notificationHistory: Set<string> = new Set();
  private lastDigestDate: Date | null = null;
  private lastReviewDate: Date | null = null;
  private lastWeeklyReviewDate: Date | null = null;
  private notificationsSentThisHour: Date[] = [];
  private interactionHistory: NotificationInteraction[] = [];
  private snoozedNotifications: Map<string, Date> = new Map();
  private celebrationMilestones = [5, 10, 25, 50, 100, 250, 500, 1000];

  /**
   * Verifica se está em horário apropriado para notificações
   */
  private isAppropriateTime(preferences?: UserPreferences): boolean {
    const now = new Date();
    const hour = now.getHours();

    // Verifica quiet hours
    if (preferences?.quietHours) {
      const { start, end } = preferences.quietHours;
      if (start < end) {
        if (hour >= start && hour < end) return false;
      } else {
        // Quiet hours cross midnight
        if (hour >= start || hour < end) return false;
      }
    }

    // Verifica working hours
    const workingHours = preferences?.workingHours || { start: 6, end: 23 };
    return hour >= workingHours.start && hour < workingHours.end;
  }

  /**
   * Verifica se está em horário de trabalho
   */
  private isWorkingHours(preferences?: UserPreferences): boolean {
    const hour = new Date().getHours();
    const workingHours = preferences?.workingHours || { start: 9, end: 18 };
    return hour >= workingHours.start && hour < workingHours.end;
  }

  /**
   * Verifica se atingiu o limite de notificações por hora
   */
  private hasReachedHourlyLimit(preferences?: UserPreferences): boolean {
    const now = new Date();
    const maxPerHour = preferences?.maxNotificationsPerHour || 5;

    // Remove notificações enviadas há mais de 1 hora
    this.notificationsSentThisHour = this.notificationsSentThisHour.filter(
      timestamp => now.getTime() - timestamp.getTime() < 60 * 60 * 1000
    );

    return this.notificationsSentThisHour.length >= maxPerHour;
  }

  /**
   * Registra envio de notificação para controle de rate limiting
   */
  private recordNotificationSent(): void {
    this.notificationsSentThisHour.push(new Date());
  }

  /**
   * Verifica se tipo de notificação está habilitado nas preferências
   */
  private isNotificationTypeEnabled(
    type: NotificationType,
    preferences?: UserPreferences
  ): boolean {
    if (!preferences?.notificationTypes) return true;
    return preferences.notificationTypes[type] !== false;
  }

  /**
   * Determina canais de notificação baseado em preferências e prioridade
   */
  private getNotificationChannels(
    priority: NotificationPriority,
    preferences?: UserPreferences
  ): NotificationChannel[] {
    const enabledChannels = preferences?.enabledChannels || ['in-app'];
    const channels: NotificationChannel[] = ['in-app']; // Sempre inclui in-app

    // Adiciona outros canais baseado na prioridade
    if (priority === 'urgent' || priority === 'high') {
      if (enabledChannels.includes('push')) {
        channels.push('push');
      }
    }

    if (priority === 'urgent') {
      if (enabledChannels.includes('email')) {
        channels.push('email');
      }
    }

    return Array.from(new Set(channels)); // Remove duplicatas
  }

  /**
   * Gera ID único para notificação (para deduplicação)
   */
  private generateNotificationId(type: string, itemId: string, date?: Date): string {
    const dateStr = date ? date.toISOString().split('T')[0] : '';
    return `${type}-${itemId}-${dateStr}`;
  }

  /**
   * Verifica se notificação já foi enviada recentemente
   */
  private isDuplicate(notificationId: string): boolean {
    return this.notificationHistory.has(notificationId);
  }

  /**
   * Marca notificação como enviada
   */
  private markAsSent(notificationId: string): void {
    this.notificationHistory.add(notificationId);

    // Limpa histórico antigo (mantém apenas últimas 24h)
    setTimeout(() => {
      this.notificationHistory.delete(notificationId);
    }, 24 * 60 * 60 * 1000);
  }

  /**
   * Verifica todas as condições e retorna notificações pendentes
   */
  checkForNotifications(context: NotificationContext): ProactiveNotification[] {
    const { tasks, habits, reminders, userPreferences, lastActivityTimestamp, completedTasksCount } = context;
    const notifications: ProactiveNotification[] = [];
    const now = new Date();
    const hour = now.getHours();
    const dayOfWeek = now.getDay();

    // Verifica rate limiting
    if (this.hasReachedHourlyLimit(userPreferences)) {
      // Retorna apenas notificações urgentes
      return this.getUrgentNotifications(context).slice(0, 2);
    }

    // Revisão semanal (Domingos, 10h-12h)
    if (dayOfWeek === 0 && hour >= 10 && hour < 12) {
      if (this.isNotificationTypeEnabled('weeklyReview', userPreferences)) {
        const weeklyId = this.generateNotificationId('weeklyReview', 'weekly', now);
        if (!this.isDuplicate(weeklyId) &&
            (!this.lastWeeklyReviewDate || !this.isSameWeek(this.lastWeeklyReviewDate, now))) {
          const weeklyReview = this.getWeeklyReview(tasks, habits);
          if (weeklyReview) {
            notifications.push(weeklyReview);
            this.markAsSent(weeklyId);
            this.lastWeeklyReviewDate = now;
          }
        }
      }
    }

    // Digest matinal (7h - 9h, uma vez por dia)
    if (hour >= 7 && hour < 9) {
      if (this.isNotificationTypeEnabled('digest', userPreferences)) {
        const digestId = this.generateNotificationId('digest', 'daily', now);
        if (!this.isDuplicate(digestId) &&
            (!this.lastDigestDate || !this.isSameDay(this.lastDigestDate, now))) {
          const digest = this.getDailyDigest(tasks, habits, userPreferences);
          if (digest) {
            notifications.push(digest);
            this.markAsSent(digestId);
            this.lastDigestDate = now;
          }
        }
      }
    }

    // Revisão de fim de dia (19h - 21h, uma vez por dia)
    if (hour >= 19 && hour < 21) {
      if (this.isNotificationTypeEnabled('review', userPreferences)) {
        const reviewId = this.generateNotificationId('review', 'daily', now);
        if (!this.isDuplicate(reviewId) &&
            (!this.lastReviewDate || !this.isSameDay(this.lastReviewDate, now))) {
          const review = this.getEndOfDayReview(tasks, userPreferences);
          if (review) {
            notifications.push(review);
            this.markAsSent(reviewId);
            this.lastReviewDate = now;
          }
        }
      }
    }

    // Notificações de tarefas atrasadas (sempre, se houver)
    if (this.isAppropriateTime(userPreferences)) {
      if (this.isNotificationTypeEnabled('overdue', userPreferences)) {
        notifications.push(...this.getOverdueNotifications(tasks, userPreferences));
      }
    }

    // Avisos de prazos próximos (sempre, se houver)
    if (this.isAppropriateTime(userPreferences)) {
      if (this.isNotificationTypeEnabled('deadline', userPreferences)) {
        notifications.push(...this.getUpcomingDeadlines(tasks, 24, userPreferences)); // 24 horas
        notifications.push(...this.getUpcomingDeadlines(tasks, 2, userPreferences)); // 2 horas
      }
    }

    // Alertas de sequências de hábitos
    if (this.isAppropriateTime(userPreferences)) {
      if (this.isNotificationTypeEnabled('streak', userPreferences)) {
        notifications.push(...this.getStreakAlerts(habits, userPreferences));
      }
    }

    // Lembretes
    if (this.isAppropriateTime(userPreferences)) {
      if (this.isNotificationTypeEnabled('reminder', userPreferences)) {
        notifications.push(...this.getReminderNotifications(reminders, userPreferences));
      }
    }

    // Celebrações de marcos
    if (this.isNotificationTypeEnabled('celebration', userPreferences)) {
      const celebration = this.getCelebrationNotification(completedTasksCount, userPreferences);
      if (celebration) {
        notifications.push(celebration);
      }
    }

    // Alerta de inatividade (apenas em horário de trabalho)
    if (this.isWorkingHours(userPreferences)) {
      if (this.isNotificationTypeEnabled('idleAlert', userPreferences)) {
        const idleAlert = this.getIdleAlert(lastActivityTimestamp, userPreferences);
        if (idleAlert) {
          notifications.push(idleAlert);
        }
      }
    }

    // Marcos de projetos
    if (this.isNotificationTypeEnabled('milestone', userPreferences)) {
      notifications.push(...this.getProjectMilestones(tasks, userPreferences));
    }

    // Filtra notificações em snooze
    const activeNotifications = notifications.filter(n => !this.isNotificationSnoozed(n.id));

    // Agrupa notificações similares
    const batchedNotifications = this.batchSimilarNotifications(activeNotifications);

    // Ordena por prioridade
    return batchedNotifications.sort((a, b) => {
      const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  /**
   * Retorna apenas notificações urgentes (para quando atingir rate limit)
   */
  private getUrgentNotifications(context: NotificationContext): ProactiveNotification[] {
    const { tasks, habits, reminders, userPreferences } = context;
    const notifications: ProactiveNotification[] = [];

    // Apenas tarefas muito atrasadas
    const veryOverdue = tasks.filter(t => {
      if (!t.dueDate || t.completed) return false;
      const days = this.getDaysDifference(new Date(t.dueDate), new Date());
      return days > 3;
    });

    if (veryOverdue.length > 0) {
      notifications.push(...this.getOverdueNotifications(veryOverdue, userPreferences));
    }

    // Lembretes atrasados
    notifications.push(...this.getReminderNotifications(reminders, userPreferences)
      .filter(n => n.priority === 'urgent'));

    return notifications;
  }

  /**
   * Retorna notificações de tarefas atrasadas
   */
  getOverdueNotifications(tasks: Task[], preferences?: UserPreferences): ProactiveNotification[] {
    const notifications: ProactiveNotification[] = [];
    const now = new Date();

    const overdueTasks = tasks.filter(task => {
      if (!task.dueDate || task.completed) return false;
      const dueDate = new Date(task.dueDate);
      return dueDate < now;
    });

    if (overdueTasks.length === 0) return notifications;

    // Agrupa por nível de urgência
    const veryOverdue = overdueTasks.filter(t => {
      const days = this.getDaysDifference(new Date(t.dueDate!), now);
      return days > 3;
    });

    const recentlyOverdue = overdueTasks.filter(t => {
      const days = this.getDaysDifference(new Date(t.dueDate!), now);
      return days <= 3;
    });

    // Tarefas muito atrasadas (urgente)
    if (veryOverdue.length > 0) {
      const notifId = this.generateNotificationId('overdue-very', 'batch', now);
      if (!this.isDuplicate(notifId)) {
        const priority: NotificationPriority = 'urgent';
        notifications.push({
          id: notifId,
          type: 'overdue',
          priority,
          title: `${veryOverdue.length} tarefa${veryOverdue.length > 1 ? 's' : ''} muito atrasada${veryOverdue.length > 1 ? 's' : ''}`,
          message: veryOverdue.length === 1
            ? `"${veryOverdue[0].title}" está ${this.getDaysDifference(new Date(veryOverdue[0].dueDate!), now)} dias atrasada`
            : `Você tem ${veryOverdue.length} tarefas com mais de 3 dias de atraso`,
          data: { tasks: veryOverdue },
          timestamp: now,
          channels: this.getNotificationChannels(priority, preferences),
          actionUrl: '/tasks'
        });
        this.markAsSent(notifId);
        this.recordNotificationSent();
      }
    }

    // Tarefas recentemente atrasadas (alta prioridade)
    if (recentlyOverdue.length > 0) {
      const notifId = this.generateNotificationId('overdue-recent', 'batch', now);
      if (!this.isDuplicate(notifId)) {
        const priority: NotificationPriority = 'high';
        notifications.push({
          id: notifId,
          type: 'overdue',
          priority,
          title: `${recentlyOverdue.length} tarefa${recentlyOverdue.length > 1 ? 's' : ''} atrasada${recentlyOverdue.length > 1 ? 's' : ''}`,
          message: recentlyOverdue.length === 1
            ? `"${recentlyOverdue[0].title}" está atrasada`
            : `${recentlyOverdue.length} tarefas precisam de atenção`,
          data: { tasks: recentlyOverdue },
          timestamp: now,
          channels: this.getNotificationChannels(priority, preferences),
          actionUrl: '/tasks'
        });
        this.markAsSent(notifId);
        this.recordNotificationSent();
      }
    }

    return notifications;
  }

  /**
   * Retorna avisos de prazos próximos
   */
  getUpcomingDeadlines(tasks: Task[], hoursAhead: number, preferences?: UserPreferences): ProactiveNotification[] {
    const notifications: ProactiveNotification[] = [];
    const now = new Date();
    const futureTime = new Date(now.getTime() + hoursAhead * 60 * 60 * 1000);

    const upcomingTasks = tasks.filter(task => {
      if (!task.dueDate || task.completed) return false;
      const dueDate = new Date(task.dueDate);
      return dueDate > now && dueDate <= futureTime;
    });

    upcomingTasks.forEach(task => {
      const notifId = this.generateNotificationId(`deadline-${hoursAhead}h`, task.id, now);
      if (!this.isDuplicate(notifId)) {
        const priority: NotificationPriority = hoursAhead <= 2 ? 'high' : 'medium';
        const timeLabel = hoursAhead <= 2 ? `${hoursAhead} hora${hoursAhead > 1 ? 's' : ''}` : '24 horas';

        notifications.push({
          id: notifId,
          type: 'deadline',
          priority,
          title: `Prazo em ${timeLabel}`,
          message: `"${task.title}" vence ${this.formatTimeRemaining(task.dueDate!)}`,
          data: { task },
          timestamp: now,
          channels: this.getNotificationChannels(priority, preferences),
          actionUrl: `/tasks?focus=${task.id}`
        });
        this.markAsSent(notifId);
        this.recordNotificationSent();
      }
    });

    return notifications;
  }

  /**
   * Retorna resumo diário matinal
   */
  getDailyDigest(tasks: Task[], habits: Habit[], preferences?: UserPreferences): ProactiveNotification | null {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

    const todayTasks = tasks.filter(t => {
      if (!t.dueDate || t.completed) return false;
      const dueDate = new Date(t.dueDate);
      return dueDate >= today && dueDate < tomorrow;
    });

    const focusTask = tasks.find(t => t.isFocusOfDay && !t.completed);
    const incompleteTasks = tasks.filter(t => !t.completed);
    const activeHabits = habits.filter(h => h.streak > 0);

    const summary: string[] = [];

    if (focusTask) {
      summary.push(`Foco do dia: "${focusTask.title}"`);
    }

    if (todayTasks.length > 0) {
      summary.push(`${todayTasks.length} tarefa${todayTasks.length > 1 ? 's' : ''} para hoje`);
    }

    if (activeHabits.length > 0) {
      summary.push(`${activeHabits.length} hábito${activeHabits.length > 1 ? 's' : ''} ativo${activeHabits.length > 1 ? 's' : ''}`);
    }

    if (summary.length === 0) {
      summary.push('Nenhuma tarefa agendada para hoje');
    }

    const priority: NotificationPriority = 'low';
    return {
      id: this.generateNotificationId('digest', 'daily', now),
      type: 'digest',
      priority,
      title: 'Bom dia! Aqui está seu resumo',
      message: summary.join(' • '),
      data: { todayTasks, focusTask, totalTasks: incompleteTasks.length, habits: activeHabits },
      timestamp: now,
      channels: this.getNotificationChannels(priority, preferences),
      actionUrl: '/tasks'
    };
  }

  /**
   * Retorna revisão de fim de dia
   */
  getEndOfDayReview(tasks: Task[], preferences?: UserPreferences): ProactiveNotification | null {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

    const completedToday = tasks.filter(t => {
      if (!t.completed) return false;
      // Assumindo que não temos campo updatedAt, usamos a lógica de hoje
      return true; // Idealmente, filtrar por data de conclusão
    });

    const pendingToday = tasks.filter(t => {
      if (!t.dueDate || t.completed) return false;
      const dueDate = new Date(t.dueDate);
      return dueDate >= today && dueDate < tomorrow;
    });

    const summary: string[] = [];

    if (completedToday.length > 0) {
      summary.push(`${completedToday.length} tarefa${completedToday.length > 1 ? 's' : ''} concluída${completedToday.length > 1 ? 's' : ''} hoje`);
    } else {
      summary.push('Nenhuma tarefa concluída hoje');
    }

    if (pendingToday.length > 0) {
      summary.push(`${pendingToday.length} tarefa${pendingToday.length > 1 ? 's' : ''} ainda pendente${pendingToday.length > 1 ? 's' : ''}`);
    }

    const priority: NotificationPriority = 'low';
    return {
      id: this.generateNotificationId('review', 'daily', now),
      type: 'review',
      priority,
      title: 'Revisão do dia',
      message: summary.join(' • '),
      data: { completed: completedToday, pending: pendingToday },
      timestamp: now,
      channels: this.getNotificationChannels(priority, preferences),
      actionUrl: '/tasks'
    };
  }

  /**
   * Retorna alertas de manutenção de sequências
   */
  getStreakAlerts(habits: Habit[], preferences?: UserPreferences): ProactiveNotification[] {
    const notifications: ProactiveNotification[] = [];
    const now = new Date();

    habits.forEach(habit => {
      // Alerta de sequência em risco (não completou hoje, mas tinha sequência > 3)
      if (habit.streak > 3) {
        const lastCompleted = habit.lastCompleted ? new Date(habit.lastCompleted) : null;
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        if (!lastCompleted || lastCompleted < today) {
          const notifId = this.generateNotificationId('streak-risk', habit.id, now);
          if (!this.isDuplicate(notifId)) {
            const priority: NotificationPriority = 'medium';
            notifications.push({
              id: notifId,
              type: 'streak',
              priority,
              title: 'Sequência em risco!',
              message: `"${habit.title}" - ${habit.streak} dias de sequência. Complete hoje para não perder!`,
              data: { habit },
              timestamp: now,
              channels: this.getNotificationChannels(priority, preferences),
              actionUrl: '/habits'
            });
            this.markAsSent(notifId);
            this.recordNotificationSent();
          }
        }
      }

      if (!habit.lastCompleted || habit.streak === 0) return;

      const lastCompleted = new Date(habit.lastCompleted);
      const hoursSinceCompleted = (now.getTime() - lastCompleted.getTime()) / (1000 * 60 * 60);

      // Alerta para hábitos diários não completados hoje
      if (habit.frequency === 'daily' || !habit.frequency) {
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (lastCompleted < today && hoursSinceCompleted < 24) {
          const notifId = this.generateNotificationId('streak-daily', habit.id, now);
          if (!this.isDuplicate(notifId)) {
            const priority: NotificationPriority = 'medium';
            notifications.push({
              id: notifId,
              type: 'streak',
              priority,
              title: 'Mantenha sua sequência!',
              message: `"${habit.title}" - ${habit.streak} dias de sequência. Complete hoje para não perder!`,
              data: { habit },
              timestamp: now,
              channels: this.getNotificationChannels(priority, preferences),
              actionUrl: '/habits'
            });
            this.markAsSent(notifId);
            this.recordNotificationSent();
          }
        }
      }

      // Alerta urgente: sequência prestes a quebrar (< 4 horas restantes)
      if (hoursSinceCompleted > 20 && hoursSinceCompleted < 24) {
        const notifId = this.generateNotificationId('streak-urgent', habit.id, now);
        if (!this.isDuplicate(notifId)) {
          const hoursLeft = Math.ceil(24 - hoursSinceCompleted);
          const priority: NotificationPriority = 'high';
          notifications.push({
            id: notifId,
            type: 'streak',
            priority,
            title: 'Última chance!',
            message: `"${habit.title}" - ${habit.streak} dias. Apenas ${hoursLeft}h para manter sua sequência!`,
            data: { habit },
            timestamp: now,
            channels: this.getNotificationChannels(priority, preferences),
            actionUrl: '/habits'
          });
          this.markAsSent(notifId);
          this.recordNotificationSent();
        }
      }
    });

    return notifications;
  }

  /**
   * Retorna notificações de lembretes
   */
  private getReminderNotifications(reminders: Reminder[], preferences?: UserPreferences): ProactiveNotification[] {
    const notifications: ProactiveNotification[] = [];
    const now = new Date();

    reminders.forEach(reminder => {
      if (!reminder.dueDate) return;

      const dueDate = new Date(reminder.dueDate);
      const minutesUntilDue = (dueDate.getTime() - now.getTime()) / (1000 * 60);

      // Notifica quando faltam 15 minutos ou menos
      if (minutesUntilDue > 0 && minutesUntilDue <= 15) {
        const notifId = this.generateNotificationId('reminder', reminder.id, now);
        if (!this.isDuplicate(notifId)) {
          const priority: NotificationPriority = 'high';
          notifications.push({
            id: notifId,
            type: 'reminder',
            priority,
            title: 'Lembrete',
            message: `"${reminder.title}" ${minutesUntilDue < 1 ? 'agora' : `em ${Math.ceil(minutesUntilDue)} minutos`}`,
            data: { reminder },
            timestamp: now,
            channels: this.getNotificationChannels(priority, preferences),
            actionUrl: '/reminders'
          });
          this.markAsSent(notifId);
          this.recordNotificationSent();
        }
      }

      // Notifica lembretes atrasados
      if (minutesUntilDue < 0 && minutesUntilDue > -60) {
        const notifId = this.generateNotificationId('reminder-overdue', reminder.id, now);
        if (!this.isDuplicate(notifId)) {
          const priority: NotificationPriority = 'urgent';
          notifications.push({
            id: notifId,
            type: 'reminder',
            priority,
            title: 'Lembrete atrasado',
            message: `"${reminder.title}" era para ${Math.abs(Math.floor(minutesUntilDue))} minutos atrás`,
            data: { reminder },
            timestamp: now,
            channels: this.getNotificationChannels(priority, preferences),
            actionUrl: '/reminders'
          });
          this.markAsSent(notifId);
          this.recordNotificationSent();
        }
      }
    });

    return notifications;
  }

  /**
   * Retorna notificação de celebração de marco
   */
  getCelebrationNotification(completedCount?: number, preferences?: UserPreferences): ProactiveNotification | null {
    if (!completedCount) return null;

    const now = new Date();
    const milestone = this.celebrationMilestones.find(m => m === completedCount);

    if (!milestone) return null;

    const notifId = this.generateNotificationId('celebration', `milestone-${milestone}`, now);
    if (this.isDuplicate(notifId)) return null;

    const messages = {
      5: { title: 'Primeiras 5 tarefas!', message: 'Ótimo começo! Você completou suas primeiras 5 tarefas. Continue assim!' },
      10: { title: 'Marca de 10 tarefas!', message: 'Parabéns! Você já completou 10 tarefas. Você está construindo um ótimo hábito!' },
      25: { title: 'Incrível! 25 tarefas!', message: 'Que produtividade! 25 tarefas completadas. Você está arrasando!' },
      50: { title: 'Meio centenário!', message: 'Uau! 50 tarefas completadas. Você é uma máquina de produtividade!' },
      100: { title: 'Centenário épico!', message: 'Parabéns! 100 tarefas completadas. Você é um verdadeiro mestre da produtividade!' },
      250: { title: 'Lenda! 250 tarefas!', message: 'Impressionante! 250 tarefas completadas. Você alcançou status de lenda!' },
      500: { title: 'Meia-milha épica!', message: 'Extraordinário! 500 tarefas completadas. Você é inspirador!' },
      1000: { title: 'MILÉSIMO MARCO!', message: 'INCRÍVEL! 1000 tarefas completadas! Você é absolutamente excepcional!' }
    };

    const celebrationMessage = messages[milestone as keyof typeof messages] || {
      title: `${milestone} tarefas!`,
      message: `Parabéns! Você completou ${milestone} tarefas!`
    };

    this.markAsSent(notifId);
    this.recordNotificationSent();

    const priority: NotificationPriority = milestone >= 100 ? 'high' : 'medium';
    return {
      id: notifId,
      type: 'celebration',
      priority,
      title: celebrationMessage.title,
      message: celebrationMessage.message,
      data: { milestone, completedCount },
      timestamp: now,
      channels: this.getNotificationChannels(priority, preferences),
      actionUrl: '/tasks'
    };
  }

  /**
   * Retorna revisão semanal (domingos)
   */
  getWeeklyReview(tasks: Task[], habits: Habit[]): ProactiveNotification | null {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Tarefas completadas na semana (aproximação)
    const completedThisWeek = tasks.filter(t => t.completed).length;
    const pendingTasks = tasks.filter(t => !t.completed).length;

    // Hábitos ativos
    const activeHabits = habits.filter(h => h.streak > 0);
    const bestStreak = habits.length > 0
      ? Math.max(...habits.map(h => h.streak))
      : 0;

    const summary: string[] = [];

    if (completedThisWeek > 0) {
      summary.push(`${completedThisWeek} tarefa${completedThisWeek > 1 ? 's' : ''} completada${completedThisWeek > 1 ? 's' : ''} esta semana`);
    } else {
      summary.push('Nenhuma tarefa completada esta semana');
    }

    if (pendingTasks > 0) {
      summary.push(`${pendingTasks} tarefa${pendingTasks > 1 ? 's' : ''} pendente${pendingTasks > 1 ? 's' : ''}`);
    }

    if (activeHabits.length > 0) {
      summary.push(`${activeHabits.length} hábito${activeHabits.length > 1 ? 's' : ''} ativo${activeHabits.length > 1 ? 's' : ''}`);
      if (bestStreak > 0) {
        summary.push(`melhor sequência: ${bestStreak} dias`);
      }
    }

    const priority: NotificationPriority = 'low';
    return {
      id: this.generateNotificationId('weeklyReview', 'weekly', now),
      type: 'weeklyReview',
      priority,
      title: 'Revisão Semanal',
      message: summary.join(' • '),
      data: { completedThisWeek, pendingTasks, activeHabits, bestStreak },
      timestamp: now,
      channels: ['in-app'],
      actionUrl: '/tasks'
    };
  }

  /**
   * Retorna alerta de inatividade
   */
  getIdleAlert(lastActivityTimestamp?: Date, preferences?: UserPreferences): ProactiveNotification | null {
    if (!lastActivityTimestamp) return null;

    const now = new Date();
    const hoursSinceActivity = (now.getTime() - lastActivityTimestamp.getTime()) / (1000 * 60 * 60);

    // Alerta após 2 horas de inatividade durante horário de trabalho
    if (hoursSinceActivity >= 2 && hoursSinceActivity < 3) {
      const notifId = this.generateNotificationId('idleAlert', 'inactivity', now);
      if (this.isDuplicate(notifId)) return null;

      this.markAsSent(notifId);
      this.recordNotificationSent();

      const priority: NotificationPriority = 'low';
      return {
        id: notifId,
        type: 'idleAlert',
        priority,
        title: 'Que tal retomar suas tarefas?',
        message: `Você está inativo há ${Math.floor(hoursSinceActivity)} horas. Que tal dar uma olhada nas suas tarefas pendentes?`,
        data: { hoursSinceActivity },
        timestamp: now,
        channels: this.getNotificationChannels(priority, preferences),
        actionUrl: '/tasks'
      };
    }

    return null;
  }

  /**
   * Retorna notificações de marcos de projetos
   */
  getProjectMilestones(tasks: Task[], preferences?: UserPreferences): ProactiveNotification[] {
    const notifications: ProactiveNotification[] = [];
    const now = new Date();

    // Agrupa tarefas por projeto
    const tasksByProject = tasks.reduce((acc, task) => {
      if (!task.projectId) return acc;
      if (!acc[task.projectId]) acc[task.projectId] = [];
      acc[task.projectId].push(task);
      return acc;
    }, {} as Record<string, Task[]>);

    // Verifica marcos para cada projeto
    Object.entries(tasksByProject).forEach(([projectId, projectTasks]) => {
      const totalTasks = projectTasks.length;
      const completedTasks = projectTasks.filter(t => t.completed).length;

      if (totalTasks === 0) return;

      const completionRate = (completedTasks / totalTasks) * 100;

      // Notifica quando projeto atinge 25%, 50%, 75%, 100%
      const milestones = [25, 50, 75, 100];
      milestones.forEach(milestone => {
        if (completionRate >= milestone && completionRate < milestone + 5) {
          const notifId = this.generateNotificationId('milestone', `${projectId}-${milestone}`, now);
          if (!this.isDuplicate(notifId)) {
            const priority: NotificationPriority = milestone === 100 ? 'high' : 'medium';
            const title = milestone === 100
              ? 'Projeto concluído!'
              : `Projeto ${milestone}% completo`;
            const message = milestone === 100
              ? `Parabéns! Você completou todas as tarefas do projeto!`
              : `Você alcançou ${milestone}% de conclusão. Continue assim!`;

            notifications.push({
              id: notifId,
              type: 'milestone',
              priority,
              title,
              message,
              data: { projectId, completionRate, completedTasks, totalTasks },
              timestamp: now,
              channels: this.getNotificationChannels(priority, preferences),
              actionUrl: `/tasks?project=${projectId}`
            });
            this.markAsSent(notifId);
            this.recordNotificationSent();
          }
        }
      });
    });

    return notifications;
  }

  /**
   * Agrupa notificações similares para evitar spam
   */
  private batchSimilarNotifications(notifications: ProactiveNotification[]): ProactiveNotification[] {
    // Por enquanto, retorna as notificações como estão
    // Implementação futura: agrupar notificações do mesmo tipo
    return notifications;
  }

  /**
   * Verifica se notificação está em snooze
   */
  private isNotificationSnoozed(notificationId: string): boolean {
    const snoozedUntil = this.snoozedNotifications.get(notificationId);
    if (!snoozedUntil) return false;

    const now = new Date();
    if (now >= snoozedUntil) {
      this.snoozedNotifications.delete(notificationId);
      return false;
    }

    return true;
  }

  /**
   * Coloca notificação em snooze
   */
  snoozeNotification(notificationId: string, minutes: number): void {
    const snoozedUntil = new Date(Date.now() + minutes * 60 * 1000);
    this.snoozedNotifications.set(notificationId, snoozedUntil);
  }

  /**
   * Registra interação com notificação
   */
  recordInteraction(interaction: NotificationInteraction): void {
    this.interactionHistory.push(interaction);

    // Mantém apenas últimos 1000 registros
    if (this.interactionHistory.length > 1000) {
      this.interactionHistory = this.interactionHistory.slice(-1000);
    }
  }

  /**
   * Calcula taxa de efetividade de notificações
   */
  getNotificationEffectiveness(type?: NotificationType): number {
    const relevantInteractions = type
      ? this.interactionHistory.filter(i => {
          const notif = this.notificationHistory.has(i.notificationId);
          return notif; // Simplificado - precisaria armazenar tipo junto
        })
      : this.interactionHistory;

    if (relevantInteractions.length === 0) return 0;

    const effectiveActions = relevantInteractions.filter(
      i => i.action === 'clicked' || i.action === 'completed'
    ).length;

    return effectiveActions / relevantInteractions.length;
  }

  /**
   * Stub para envio de email (preparação para futuro)
   */
  private async sendEmailNotification(notification: ProactiveNotification): Promise<void> {
    // TODO: Implementar envio de email via serviço (SendGrid, AWS SES, etc)
    console.log('[Email Stub] Notification would be sent:', notification.title);
  }

  /**
   * Stub para envio de push notification (preparação para futuro)
   */
  private async sendPushNotification(notification: ProactiveNotification): Promise<void> {
    // TODO: Implementar push notifications (Firebase Cloud Messaging, OneSignal, etc)
    console.log('[Push Stub] Notification would be sent:', notification.title);
  }

  /**
   * Envia notificação pelos canais apropriados
   */
  async deliverNotification(notification: ProactiveNotification): Promise<void> {
    for (const channel of notification.channels) {
      switch (channel) {
        case 'in-app':
          // In-app é gerenciado pela aplicação
          break;
        case 'email':
          await this.sendEmailNotification(notification);
          break;
        case 'push':
          await this.sendPushNotification(notification);
          break;
      }
    }
  }

  /**
   * Formata notificação para exibição
   */
  formatNotification(notification: ProactiveNotification): string {
    const priorityEmoji = {
      low: 'ℹ️',
      medium: '⚠️',
      high: '🔔',
      urgent: '🚨'
    };

    return `${priorityEmoji[notification.priority]} **${notification.title}**\n${notification.message}`;
  }

  /**
   * Helpers
   */
  private isSameDay(date1: Date, date2: Date): boolean {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
  }

  private isSameWeek(date1: Date, date2: Date): boolean {
    const oneDay = 24 * 60 * 60 * 1000;
    const firstDayOfWeek = (date: Date) => {
      const day = date.getDay();
      const diff = date.getDate() - day + (day === 0 ? -6 : 1); // Ajusta para segunda-feira
      return new Date(date.setDate(diff));
    };

    const week1 = firstDayOfWeek(new Date(date1));
    const week2 = firstDayOfWeek(new Date(date2));

    return Math.abs(week1.getTime() - week2.getTime()) < oneDay;
  }

  private getDaysDifference(date1: Date, date2: Date): number {
    const diff = Math.abs(date2.getTime() - date1.getTime());
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  }

  private formatTimeRemaining(dueDate: string | Date): string {
    const now = new Date();
    const due = new Date(dueDate);
    const diff = due.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours < 1) {
      return `em ${minutes} minuto${minutes !== 1 ? 's' : ''}`;
    } else if (hours < 24) {
      return `em ${hours} hora${hours !== 1 ? 's' : ''}`;
    } else {
      const days = Math.floor(hours / 24);
      return `em ${days} dia${days !== 1 ? 's' : ''}`;
    }
  }

  /**
   * Limpa todo o histórico de notificações (útil para testes)
   */
  clearHistory(): void {
    this.notificationHistory.clear();
    this.lastDigestDate = null;
    this.lastReviewDate = null;
    this.lastWeeklyReviewDate = null;
    this.notificationsSentThisHour = [];
    this.interactionHistory = [];
    this.snoozedNotifications.clear();
  }

  /**
   * Exporta estatísticas de notificações
   */
  getStatistics() {
    const totalSent = this.notificationHistory.size;
    const effectiveness = this.getNotificationEffectiveness();
    const totalInteractions = this.interactionHistory.length;
    const snoozedCount = this.snoozedNotifications.size;

    const actionCounts = this.interactionHistory.reduce((acc, interaction) => {
      acc[interaction.action] = (acc[interaction.action] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalNotificationsSent: totalSent,
      effectivenessRate: effectiveness,
      totalInteractions,
      snoozedNotifications: snoozedCount,
      interactionsByAction: actionCounts,
      notificationsThisHour: this.notificationsSentThisHour.length
    };
  }
}

export default ProactiveNotifier;
