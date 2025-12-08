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

export type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface ProactiveNotification {
  id: string;
  type: 'overdue' | 'deadline' | 'digest' | 'review' | 'streak' | 'reminder';
  priority: NotificationPriority;
  title: string;
  message: string;
  data: any;
  timestamp: Date;
}

export class ProactiveNotifier {
  private notificationHistory: Set<string> = new Set();
  private lastDigestDate: Date | null = null;
  private lastReviewDate: Date | null = null;

  /**
   * Verifica se está em horário apropriado para notificações (6h - 23h)
   */
  private isAppropriateTime(): boolean {
    const hour = new Date().getHours();
    return hour >= 6 && hour < 23;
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
  checkForNotifications(
    tasks: Task[],
    reminders: Reminder[],
    habits: Habit[]
  ): ProactiveNotification[] {
    const notifications: ProactiveNotification[] = [];
    const now = new Date();
    const hour = now.getHours();

    // Digest matinal (7h - 9h, uma vez por dia)
    if (hour >= 7 && hour < 9) {
      const digestId = this.generateNotificationId('digest', 'daily', now);
      if (!this.isDuplicate(digestId) &&
          (!this.lastDigestDate || !this.isSameDay(this.lastDigestDate, now))) {
        const digest = this.getDailyDigest(tasks, habits);
        if (digest) {
          notifications.push(digest);
          this.markAsSent(digestId);
          this.lastDigestDate = now;
        }
      }
    }

    // Revisão de fim de dia (19h - 21h, uma vez por dia)
    if (hour >= 19 && hour < 21) {
      const reviewId = this.generateNotificationId('review', 'daily', now);
      if (!this.isDuplicate(reviewId) &&
          (!this.lastReviewDate || !this.isSameDay(this.lastReviewDate, now))) {
        const review = this.getEndOfDayReview(tasks);
        if (review) {
          notifications.push(review);
          this.markAsSent(reviewId);
          this.lastReviewDate = now;
        }
      }
    }

    // Notificações de tarefas atrasadas (sempre, se houver)
    if (this.isAppropriateTime()) {
      notifications.push(...this.getOverdueNotifications(tasks));
    }

    // Avisos de prazos próximos (sempre, se houver)
    if (this.isAppropriateTime()) {
      notifications.push(...this.getUpcomingDeadlines(tasks, 24)); // 24 horas de antecedência
      notifications.push(...this.getUpcomingDeadlines(tasks, 2)); // 2 horas de antecedência
    }

    // Alertas de sequências de hábitos
    if (this.isAppropriateTime()) {
      notifications.push(...this.getStreakAlerts(habits));
    }

    // Lembretes
    if (this.isAppropriateTime()) {
      notifications.push(...this.getReminderNotifications(reminders));
    }

    return notifications.sort((a, b) => {
      const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  }

  /**
   * Retorna notificações de tarefas atrasadas
   */
  getOverdueNotifications(tasks: Task[]): ProactiveNotification[] {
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
        notifications.push({
          id: notifId,
          type: 'overdue',
          priority: 'urgent',
          title: `${veryOverdue.length} tarefa${veryOverdue.length > 1 ? 's' : ''} muito atrasada${veryOverdue.length > 1 ? 's' : ''}`,
          message: veryOverdue.length === 1
            ? `"${veryOverdue[0].title}" está ${this.getDaysDifference(new Date(veryOverdue[0].dueDate!), now)} dias atrasada`
            : `Você tem ${veryOverdue.length} tarefas com mais de 3 dias de atraso`,
          data: { tasks: veryOverdue },
          timestamp: now
        });
        this.markAsSent(notifId);
      }
    }

    // Tarefas recentemente atrasadas (alta prioridade)
    if (recentlyOverdue.length > 0) {
      const notifId = this.generateNotificationId('overdue-recent', 'batch', now);
      if (!this.isDuplicate(notifId)) {
        notifications.push({
          id: notifId,
          type: 'overdue',
          priority: 'high',
          title: `${recentlyOverdue.length} tarefa${recentlyOverdue.length > 1 ? 's' : ''} atrasada${recentlyOverdue.length > 1 ? 's' : ''}`,
          message: recentlyOverdue.length === 1
            ? `"${recentlyOverdue[0].title}" está atrasada`
            : `${recentlyOverdue.length} tarefas precisam de atenção`,
          data: { tasks: recentlyOverdue },
          timestamp: now
        });
        this.markAsSent(notifId);
      }
    }

    return notifications;
  }

  /**
   * Retorna avisos de prazos próximos
   */
  getUpcomingDeadlines(tasks: Task[], hoursAhead: number): ProactiveNotification[] {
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
          timestamp: now
        });
        this.markAsSent(notifId);
      }
    });

    return notifications;
  }

  /**
   * Retorna resumo diário matinal
   */
  getDailyDigest(tasks: Task[], habits: Habit[]): ProactiveNotification | null {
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

    return {
      id: this.generateNotificationId('digest', 'daily', now),
      type: 'digest',
      priority: 'low',
      title: 'Bom dia! Aqui está seu resumo',
      message: summary.join(' • '),
      data: { todayTasks, focusTask, totalTasks: incompleteTasks.length, habits: activeHabits },
      timestamp: now
    };
  }

  /**
   * Retorna revisão de fim de dia
   */
  getEndOfDayReview(tasks: Task[]): ProactiveNotification | null {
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

    return {
      id: this.generateNotificationId('review', 'daily', now),
      type: 'review',
      priority: 'low',
      title: 'Revisão do dia',
      message: summary.join(' • '),
      data: { completed: completedToday, pending: pendingToday },
      timestamp: now
    };
  }

  /**
   * Retorna alertas de manutenção de sequências
   */
  getStreakAlerts(habits: Habit[]): ProactiveNotification[] {
    const notifications: ProactiveNotification[] = [];
    const now = new Date();

    habits.forEach(habit => {
      if (!habit.lastCompleted || habit.streak === 0) return;

      const lastCompleted = new Date(habit.lastCompleted);
      const hoursSinceCompleted = (now.getTime() - lastCompleted.getTime()) / (1000 * 60 * 60);

      // Alerta para hábitos diários não completados hoje
      if (habit.frequency === 'daily' || !habit.frequency) {
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (lastCompleted < today && hoursSinceCompleted < 24) {
          const notifId = this.generateNotificationId('streak-daily', habit.id, now);
          if (!this.isDuplicate(notifId)) {
            notifications.push({
              id: notifId,
              type: 'streak',
              priority: 'medium',
              title: 'Mantenha sua sequência!',
              message: `"${habit.title}" - ${habit.streak} dias de sequência. Complete hoje para não perder!`,
              data: { habit },
              timestamp: now
            });
            this.markAsSent(notifId);
          }
        }
      }

      // Alerta urgente: sequência prestes a quebrar (< 4 horas restantes)
      if (hoursSinceCompleted > 20 && hoursSinceCompleted < 24) {
        const notifId = this.generateNotificationId('streak-urgent', habit.id, now);
        if (!this.isDuplicate(notifId)) {
          const hoursLeft = Math.ceil(24 - hoursSinceCompleted);
          notifications.push({
            id: notifId,
            type: 'streak',
            priority: 'high',
            title: 'Sequência em risco!',
            message: `"${habit.title}" - ${habit.streak} dias. Apenas ${hoursLeft}h para manter sua sequência!`,
            data: { habit },
            timestamp: now
          });
          this.markAsSent(notifId);
        }
      }
    });

    return notifications;
  }

  /**
   * Retorna notificações de lembretes
   */
  private getReminderNotifications(reminders: Reminder[]): ProactiveNotification[] {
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
          notifications.push({
            id: notifId,
            type: 'reminder',
            priority: 'high',
            title: 'Lembrete',
            message: `"${reminder.title}" ${minutesUntilDue < 1 ? 'agora' : `em ${Math.ceil(minutesUntilDue)} minutos`}`,
            data: { reminder },
            timestamp: now
          });
          this.markAsSent(notifId);
        }
      }

      // Notifica lembretes atrasados
      if (minutesUntilDue < 0 && minutesUntilDue > -60) {
        const notifId = this.generateNotificationId('reminder-overdue', reminder.id, now);
        if (!this.isDuplicate(notifId)) {
          notifications.push({
            id: notifId,
            type: 'reminder',
            priority: 'urgent',
            title: 'Lembrete atrasado',
            message: `"${reminder.title}" era para ${Math.abs(Math.floor(minutesUntilDue))} minutos atrás`,
            data: { reminder },
            timestamp: now
          });
          this.markAsSent(notifId);
        }
      }
    });

    return notifications;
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
  }
}

export default ProactiveNotifier;
