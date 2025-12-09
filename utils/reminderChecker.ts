import { Reminder, getReminders, updateReminder } from './storage';

export interface ReminderNotificationOptions {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  requireInteraction?: boolean;
  data?: any;
}

export class ReminderChecker {
  private checkInterval: NodeJS.Timeout | null = null;
  private notifiedReminders: Set<string> = new Set();
  private permissionGranted: boolean = false;
  private beforeNotifyMinutes = 15; // Notificar 15 minutos antes

  constructor() {
    if (typeof window !== 'undefined') {
      this.checkNotificationPermission();
    }
  }

  /**
   * Verifica se a permissão de notificação foi concedida
   */
  private checkNotificationPermission(): void {
    if ('Notification' in window) {
      this.permissionGranted = Notification.permission === 'granted';
    }
  }

  /**
   * Solicita permissão para notificações do navegador
   */
  async requestNotificationPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      console.warn('Este navegador não suporta notificações.');
      return false;
    }

    if (Notification.permission === 'granted') {
      this.permissionGranted = true;
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      this.permissionGranted = permission === 'granted';
      return this.permissionGranted;
    }

    return false;
  }

  /**
   * Inicia a verificação periódica de lembretes (a cada 60 segundos)
   */
  start(): void {
    if (this.checkInterval) {
      console.warn('ReminderChecker já está em execução.');
      return;
    }

    // Verificação inicial
    this.checkReminders();

    // Verificação a cada 60 segundos
    this.checkInterval = setInterval(() => {
      this.checkReminders();
    }, 60 * 1000);

    console.log('ReminderChecker iniciado - verificando a cada 60 segundos');
  }

  /**
   * Para a verificação periódica
   */
  stop(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
      console.log('ReminderChecker parado');
    }
  }

  /**
   * Verifica lembretes pendentes e dispara notificações
   */
  private async checkReminders(): Promise<void> {
    try {
      const reminders = await getReminders() as Reminder[];
      const now = new Date();

      for (const reminder of reminders) {
        if (reminder.status !== 'pending' || !reminder.id) continue;

        const reminderTime = new Date(reminder.datetime);
        const timeDiffMinutes = (reminderTime.getTime() - now.getTime()) / (1000 * 60);

        // Verificar se é hora de notificar (15 minutos antes ou na hora exata)
        const shouldNotifyBefore = timeDiffMinutes > 0 && timeDiffMinutes <= this.beforeNotifyMinutes;
        const shouldNotifyNow = timeDiffMinutes <= 0 && timeDiffMinutes > -5; // Janela de 5 minutos após o horário

        if (shouldNotifyBefore) {
          await this.handleBeforeNotification(reminder, Math.ceil(timeDiffMinutes));
        } else if (shouldNotifyNow) {
          await this.handleExactTimeNotification(reminder);
        }
      }
    } catch (error) {
      console.error('Erro ao verificar lembretes:', error);
    }
  }

  /**
   * Notifica 15 minutos antes do lembrete
   */
  private async handleBeforeNotification(reminder: Reminder, minutesLeft: number): Promise<void> {
    const notifId = `${reminder.id}-before`;

    if (this.notifiedReminders.has(notifId)) {
      return; // Já notificado
    }

    const success = await this.showNotification({
      title: `Lembrete em ${minutesLeft} minuto${minutesLeft > 1 ? 's' : ''}`,
      body: reminder.title,
      icon: '/icons/bell.png',
      tag: notifId,
      requireInteraction: false,
      data: {
        reminderId: reminder.id,
        type: 'before',
        url: '/reminders'
      }
    });

    if (success) {
      this.notifiedReminders.add(notifId);
      console.log(`Notificação "antes" enviada para: ${reminder.title}`);
    }
  }

  /**
   * Notifica na hora exata do lembrete
   */
  private async handleExactTimeNotification(reminder: Reminder): Promise<void> {
    const notifId = `${reminder.id}-exact`;

    if (this.notifiedReminders.has(notifId)) {
      return; // Já notificado
    }

    const success = await this.showNotification({
      title: 'Lembrete Agora!',
      body: reminder.title + (reminder.description ? `\n${reminder.description}` : ''),
      icon: '/icons/bell.png',
      badge: '/icons/badge.png',
      tag: notifId,
      requireInteraction: true, // Requer interação do usuário
      data: {
        reminderId: reminder.id,
        type: 'exact',
        url: '/reminders'
      }
    });

    if (success) {
      this.notifiedReminders.add(notifId);

      // Atualiza o status do lembrete para 'triggered'
      if (reminder.id) {
        await this.markReminderAsTriggered(reminder);
      }

      console.log(`Notificação "exata" enviada para: ${reminder.title}`);
    }
  }

  /**
   * Marca o lembrete como triggered e lida com recorrência
   */
  private async markReminderAsTriggered(reminder: Reminder): Promise<void> {
    if (!reminder.id) return;

    try {
      if (reminder.recurrence && reminder.recurrence !== 'none') {
        // Se tem recorrência, criar próximo lembrete e marcar este como triggered
        const nextDatetime = this.calculateNextRecurrence(
          new Date(reminder.datetime),
          reminder.recurrence
        );

        // Atualizar lembrete atual para triggered
        await updateReminder(reminder.id, { status: 'triggered' });

        // Criar novo lembrete recorrente
        const { addReminder } = await import('./storage');
        await addReminder({
          ...reminder,
          id: undefined, // Novo ID será gerado
          datetime: nextDatetime.toISOString(),
          status: 'pending',
          createdAt: new Date().toISOString()
        });

        console.log(`Próximo lembrete recorrente criado para: ${nextDatetime.toLocaleString()}`);
      } else {
        // Sem recorrência, apenas marcar como triggered
        await updateReminder(reminder.id, { status: 'triggered' });
      }
    } catch (error) {
      console.error('Erro ao marcar lembrete como triggered:', error);
    }
  }

  /**
   * Calcula a próxima data baseado na recorrência
   */
  private calculateNextRecurrence(currentDate: Date, recurrence: Reminder['recurrence']): Date {
    const nextDate = new Date(currentDate);

    switch (recurrence) {
      case 'daily':
        nextDate.setDate(nextDate.getDate() + 1);
        break;
      case 'weekly':
        nextDate.setDate(nextDate.getDate() + 7);
        break;
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1);
        break;
      case 'yearly':
        nextDate.setFullYear(nextDate.getFullYear() + 1);
        break;
      default:
        break;
    }

    return nextDate;
  }

  /**
   * Exibe notificação do navegador
   */
  private async showNotification(options: ReminderNotificationOptions): Promise<boolean> {
    if (!this.permissionGranted) {
      console.warn('Permissão de notificação não concedida');
      return false;
    }

    try {
      const notification = new Notification(options.title, {
        body: options.body,
        icon: options.icon,
        badge: options.badge,
        tag: options.tag,
        requireInteraction: options.requireInteraction,
        data: options.data
      });

      // Handler para quando o usuário clica na notificação
      notification.onclick = (event) => {
        event.preventDefault();
        window.focus();

        if (options.data?.url) {
          window.location.href = options.data.url;
        }

        notification.close();
      };

      return true;
    } catch (error) {
      console.error('Erro ao exibir notificação:', error);
      return false;
    }
  }

  /**
   * Função de snooze - adia um lembrete por X minutos
   */
  async snoozeReminder(reminderId: string, snoozeMinutes: number = 10): Promise<void> {
    try {
      const reminders = await getReminders() as Reminder[];
      const reminder = reminders.find(r => r.id === reminderId);

      if (!reminder) {
        console.error('Lembrete não encontrado para snooze');
        return;
      }

      const currentTime = new Date(reminder.datetime);
      const newTime = new Date(currentTime.getTime() + snoozeMinutes * 60 * 1000);

      await updateReminder(reminderId, {
        datetime: newTime.toISOString(),
        status: 'pending' // Volta para pending
      });

      // Remove das notificações já enviadas para permitir nova notificação
      this.notifiedReminders.delete(`${reminderId}-before`);
      this.notifiedReminders.delete(`${reminderId}-exact`);

      console.log(`Lembrete adiado por ${snoozeMinutes} minutos: ${reminder.title}`);

      // Mostrar notificação de confirmação
      if (this.permissionGranted) {
        await this.showNotification({
          title: 'Lembrete Adiado',
          body: `"${reminder.title}" foi adiado por ${snoozeMinutes} minutos`,
          icon: '/icons/bell.png',
          tag: `snooze-${reminderId}`,
          requireInteraction: false
        });
      }
    } catch (error) {
      console.error('Erro ao adiar lembrete:', error);
    }
  }

  /**
   * Limpa o histórico de notificações enviadas (útil para testes)
   */
  clearNotificationHistory(): void {
    this.notifiedReminders.clear();
    console.log('Histórico de notificações limpo');
  }

  /**
   * Obtém estatísticas do checker
   */
  getStatistics() {
    return {
      isRunning: this.checkInterval !== null,
      permissionGranted: this.permissionGranted,
      notifiedCount: this.notifiedReminders.size,
      beforeNotifyMinutes: this.beforeNotifyMinutes
    };
  }
}

// Instância singleton
let reminderCheckerInstance: ReminderChecker | null = null;

/**
 * Obtém ou cria a instância singleton do ReminderChecker
 */
export function getReminderChecker(): ReminderChecker {
  if (!reminderCheckerInstance) {
    reminderCheckerInstance = new ReminderChecker();
  }
  return reminderCheckerInstance;
}

export default ReminderChecker;
