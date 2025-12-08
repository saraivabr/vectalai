import { Task, Project } from '../storage';

interface UserContext {
  name?: string;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  hasOverdueTasks?: boolean;
  hasFocusTask?: boolean;
}

interface SuggestionItem {
  text: string;
  action?: string;
}

/**
 * ResponseGenerator - Intelligent response generation for the AI assistant
 * Generates context-aware, personalized responses in Portuguese (Brazil)
 */
export class ResponseGenerator {
  private readonly taskCreatedTemplates = [
    'Tarefa criada com sucesso! ✓',
    'Pronto! Tarefa adicionada à sua lista.',
    'Feito! Sua tarefa foi criada.',
    'Tarefa registrada com sucesso! ✓',
    'Tudo certo! Tarefa criada.'
  ];

  private readonly errorTemplates = {
    general: [
      'Ops! Algo deu errado. Pode tentar novamente?',
      'Desculpe, não consegui processar isso. Tente de novo?',
      'Hmm, tive um problema aqui. Vamos tentar outra vez?'
    ],
    notFound: [
      'Não encontrei essa informação.',
      'Hmm, não achei o que você procura.',
      'Não localizei isso nos seus dados.'
    ],
    validation: [
      'Parece que faltam algumas informações. Pode completar?',
      'Preciso de mais detalhes para fazer isso.',
      'Algumas informações estão faltando.'
    ]
  };

  private readonly greetingTemplates = {
    morning: [
      'Bom dia! ☀️',
      'Olá! Bom dia!',
      'Bom dia! Pronto para um dia produtivo?'
    ],
    afternoon: [
      'Boa tarde! 👋',
      'Olá! Boa tarde!',
      'Boa tarde! Como posso ajudar?'
    ],
    evening: [
      'Boa noite! 🌙',
      'Olá! Boa noite!',
      'Boa noite! Vamos organizar o que falta?'
    ],
    night: [
      'Boa noite! 🌙',
      'Olá! Trabalhando até tarde?',
      'Boa noite! Posso ajudar?'
    ]
  };

  /**
   * Main response generator - routes to specific generators based on intent
   */
  generateResponse(
    intent: string,
    data?: any,
    context?: Partial<UserContext>
  ): string {
    switch (intent) {
      case 'task_created':
        return this.generateTaskCreatedResponse(data);
      case 'task_list':
        return this.generateTaskListResponse(data);
      case 'error':
        return this.generateErrorResponse(data);
      case 'suggestion':
        return this.generateSuggestionResponse(data);
      case 'confirmation':
        return this.generateConfirmationRequest(data);
      case 'greeting':
        return this.generateGreeting(context, data);
      default:
        return 'Como posso ajudar?';
    }
  }

  /**
   * Generate task creation confirmation
   */
  generateTaskCreatedResponse(task?: Task): string {
    const baseResponse = this.randomTemplate(this.taskCreatedTemplates);

    if (!task) {
      return baseResponse;
    }

    let details = '';
    if (task.dueDate) {
      const dueDate = new Date(task.dueDate);
      const today = new Date();
      const isToday = dueDate.toDateString() === today.toDateString();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const isTomorrow = dueDate.toDateString() === tomorrow.toDateString();

      if (isToday) {
        details = ' Para hoje.';
      } else if (isTomorrow) {
        details = ' Para amanhã.';
      } else {
        details = ` Para ${this.formatDate(dueDate)}.`;
      }
    }

    if (task.isFocusOfDay) {
      details += ' Definida como foco do dia! 🎯';
    }

    return baseResponse + details;
  }

  /**
   * Generate formatted task list response
   */
  generateTaskListResponse(tasks: Task[]): string {
    if (!tasks || tasks.length === 0) {
      return 'Você não tem tarefas pendentes. Hora de relaxar! 🎉';
    }

    const completed = tasks.filter(t => t.completed).length;
    const pending = tasks.length - completed;

    let response = '';

    if (pending === 0) {
      response = `Todas as ${tasks.length} tarefas concluídas! Excelente trabalho! ✓\n\n`;
    } else {
      response = `Você tem ${pending} tarefa${pending > 1 ? 's' : ''} pendente${pending > 1 ? 's' : ''}`;
      if (completed > 0) {
        response += ` e ${completed} concluída${completed > 1 ? 's' : ''}`;
      }
      response += '.\n\n';
    }

    // Organize by status and priority
    const focusTasks = tasks.filter(t => t.isFocusOfDay && !t.completed);
    const overdueTasks = tasks.filter(
      t => !t.completed && t.dueDate && new Date(t.dueDate) < new Date()
    );
    const todayTasks = tasks.filter(
      t => !t.completed && t.dueDate && this.isToday(new Date(t.dueDate))
    );

    if (focusTasks.length > 0) {
      response += '🎯 Foco do dia:\n';
      focusTasks.forEach(task => {
        response += `  • ${task.title}\n`;
      });
      response += '\n';
    }

    if (overdueTasks.length > 0) {
      response += '⚠️ Atrasadas:\n';
      overdueTasks.slice(0, 3).forEach(task => {
        response += `  • ${task.title}`;
        if (task.dueDate) {
          response += ` (${this.formatRelativeDate(new Date(task.dueDate))})`;
        }
        response += '\n';
      });
      if (overdueTasks.length > 3) {
        response += `  ... e mais ${overdueTasks.length - 3}\n`;
      }
      response += '\n';
    }

    if (todayTasks.length > 0 && !focusTasks.some(t => todayTasks.includes(t))) {
      response += '📅 Para hoje:\n';
      todayTasks.slice(0, 3).forEach(task => {
        response += `  • ${task.title}\n`;
      });
      if (todayTasks.length > 3) {
        response += `  ... e mais ${todayTasks.length - 3}\n`;
      }
    }

    return response.trim();
  }

  /**
   * Generate friendly error messages
   */
  generateErrorResponse(error: any): string {
    let errorType: keyof typeof this.errorTemplates = 'general';

    if (error?.message?.includes('not found') || error?.message?.includes('não encontrado')) {
      errorType = 'notFound';
    } else if (error?.message?.includes('validation') || error?.message?.includes('required')) {
      errorType = 'validation';
    }

    const baseMessage = this.randomTemplate(this.errorTemplates[errorType]);

    if (error?.userMessage) {
      return `${baseMessage}\n\n${error.userMessage}`;
    }

    return baseMessage;
  }

  /**
   * Generate proactive suggestion response
   */
  generateSuggestionResponse(suggestions: SuggestionItem[]): string {
    if (!suggestions || suggestions.length === 0) {
      return 'Está tudo organizado por aqui! 👍';
    }

    let response = 'Algumas sugestões para você:\n\n';

    suggestions.forEach((suggestion, index) => {
      const emoji = ['💡', '✨', '🎯', '📌', '⭐'][index % 5];
      response += `${emoji} ${suggestion.text}\n`;
    });

    return response.trim();
  }

  /**
   * Generate confirmation request
   */
  generateConfirmationRequest(action: string): string {
    const confirmTemplates = {
      delete: [
        `Tem certeza que quer deletar "${action}"?`,
        `Confirma a exclusão de "${action}"?`,
        `Deletar "${action}"? Essa ação não pode ser desfeita.`
      ],
      complete: [
        `Marcar "${action}" como concluída?`,
        `Confirma a conclusão de "${action}"?`,
        `"${action}" está concluída?`
      ],
      modify: [
        `Confirma a alteração em "${action}"?`,
        `Aplicar mudanças em "${action}"?`,
        `Salvar as alterações em "${action}"?`
      ]
    };

    const actionType = action.toLowerCase().includes('deletar') || action.toLowerCase().includes('excluir')
      ? 'delete'
      : action.toLowerCase().includes('concluir') || action.toLowerCase().includes('completar')
      ? 'complete'
      : 'modify';

    return this.randomTemplate(confirmTemplates[actionType] || [
      `Confirma: ${action}?`,
      `Deseja continuar com: ${action}?`
    ]);
  }

  /**
   * Generate personalized greeting
   */
  generateGreeting(context?: Partial<UserContext>, tasks?: Task[]): string {
    const timeOfDay = context?.timeOfDay || this.getTimeOfDay();
    const greeting = this.randomTemplate(this.greetingTemplates[timeOfDay]);

    if (!tasks || tasks.length === 0) {
      return `${greeting} Sua lista está vazia. Quer adicionar uma tarefa?`;
    }

    const pending = tasks.filter(t => !t.completed).length;
    const focusTask = tasks.find(t => t.isFocusOfDay && !t.completed);
    const overdueTasks = tasks.filter(
      t => !t.completed && t.dueDate && new Date(t.dueDate) < new Date()
    );

    let message = greeting;

    if (context?.hasOverdueTasks || overdueTasks.length > 0) {
      message += ` Você tem ${overdueTasks.length} tarefa${overdueTasks.length > 1 ? 's' : ''} atrasada${overdueTasks.length > 1 ? 's' : ''}.`;
    } else if (focusTask) {
      message += ` Seu foco hoje: "${focusTask.title}"`;
    } else if (pending > 0) {
      message += ` Você tem ${pending} tarefa${pending > 1 ? 's' : ''} pendente${pending > 1 ? 's' : ''}.`;
    } else {
      message += ' Todas as tarefas concluídas! 🎉';
    }

    return message;
  }

  /**
   * Helper: Get random template
   */
  private randomTemplate(templates: string[]): string {
    return templates[Math.floor(Math.random() * templates.length)];
  }

  /**
   * Helper: Get time of day
   */
  private getTimeOfDay(): UserContext['timeOfDay'] {
    const hour = new Date().getHours();
    if (hour < 12) return 'morning';
    if (hour < 18) return 'afternoon';
    if (hour < 22) return 'evening';
    return 'night';
  }

  /**
   * Helper: Format date
   */
  private formatDate(date: Date): string {
    return date.toLocaleDateString('pt-BR', {
      day: 'numeric',
      month: 'short'
    });
  }

  /**
   * Helper: Format relative date
   */
  private formatRelativeDate(date: Date): string {
    const today = new Date();
    const diffTime = date.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'hoje';
    if (diffDays === -1) return 'ontem';
    if (diffDays === 1) return 'amanhã';
    if (diffDays < -1) return `${Math.abs(diffDays)} dias atrás`;
    return `em ${diffDays} dias`;
  }

  /**
   * Helper: Check if date is today
   */
  private isToday(date: Date): boolean {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  }
}

// Singleton instance
export const responseGenerator = new ResponseGenerator();
