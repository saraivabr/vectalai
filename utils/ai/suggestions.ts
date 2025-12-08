import { Task } from '../storage';

export interface Suggestion {
  id: string;
  type: 'task' | 'overdue' | 'productivity' | 'priority' | 'schedule' | 'workload';
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  actionable: boolean;
  taskId?: string;
  metadata?: Record<string, any>;
}

export interface UserContext {
  currentTime: Date;
  workingHours?: {
    start: number; // 0-23
    end: number; // 0-23
  };
  focusMode?: boolean;
  energyLevel?: 'high' | 'medium' | 'low';
}

export interface CompletionHistory {
  date: string;
  completedCount: number;
  totalCount: number;
  completedTaskIds: string[];
}

interface TaskScore {
  taskId: string;
  score: number;
  reasons: string[];
}

export class SuggestionEngine {
  private readonly OVERDUE_CHECK_HOURS = 24;
  private readonly MAX_SUGGESTIONS = 5;
  private readonly PRODUCTIVITY_HISTORY_DAYS = 7;

  /**
   * Calcula pontuação de prioridade para uma tarefa
   */
  private calculateTaskScore(task: Task, context: UserContext): TaskScore {
    let score = 0;
    const reasons: string[] = [];

    // Tarefa do dia (+50 pontos)
    if (task.isFocusOfDay) {
      score += 50;
      reasons.push('Foco do dia');
    }

    // Importância (+30/20/10 pontos)
    if (task.importance === 'High' || task.importance === 'Max') {
      score += 30;
      reasons.push('Alta importância');
    } else if (task.importance === 'Med') {
      score += 20;
      reasons.push('Média importância');
    } else {
      score += 10;
    }

    // Data de vencimento (até +40 pontos)
    if (task.dueDate) {
      const dueDate = new Date(task.dueDate);
      const now = context.currentTime;
      const hoursUntilDue = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60);

      if (hoursUntilDue < 0) {
        // Atrasada
        score += 40;
        reasons.push('Tarefa atrasada');
      } else if (hoursUntilDue < 24) {
        // Vence hoje
        score += 35;
        reasons.push('Vence hoje');
      } else if (hoursUntilDue < 48) {
        // Vence amanhã
        score += 25;
        reasons.push('Vence amanhã');
      } else if (hoursUntilDue < 168) {
        // Vence esta semana
        score += 15;
        reasons.push('Vence esta semana');
      }
    }

    // Checklist parcialmente completa (+15 pontos)
    if (task.checklist && task.checklist.length > 0) {
      const completedItems = task.checklist.filter(item => item.completed).length;
      const progress = completedItems / task.checklist.length;

      if (progress > 0 && progress < 1) {
        score += 15;
        reasons.push(`Checklist ${Math.round(progress * 100)}% completa`);
      }
    }

    // Horário de trabalho (+10 pontos se dentro do horário)
    if (context.workingHours) {
      const currentHour = context.currentTime.getHours();
      if (currentHour >= context.workingHours.start && currentHour < context.workingHours.end) {
        score += 10;
        reasons.push('Dentro do horário de trabalho');
      }
    }

    return { taskId: task.id, score, reasons };
  }

  /**
   * Sugere tarefas para trabalhar com base no contexto do usuário
   */
  getTaskSuggestions(tasks: Task[], context: UserContext): Suggestion[] {
    const incompleteTasks = tasks.filter(task => !task.completed);

    if (incompleteTasks.length === 0) {
      return [{
        id: 'no-tasks',
        type: 'productivity',
        title: 'Parabéns! Todas as tarefas concluídas',
        description: 'Você está em dia com suas tarefas. Que tal adicionar novos objetivos?',
        priority: 'low',
        actionable: false
      }];
    }

    // Calcula pontuação para cada tarefa
    const scoredTasks = incompleteTasks
      .map(task => ({
        task,
        score: this.calculateTaskScore(task, context)
      }))
      .sort((a, b) => b.score.score - a.score.score)
      .slice(0, this.MAX_SUGGESTIONS);

    const suggestions: Suggestion[] = [];
    const currentHour = context.currentTime.getHours();

    // Sugestões baseadas no período do dia
    if (currentHour >= 6 && currentHour < 12) {
      // Manhã - tarefas de alta energia
      const highPriorityTasks = scoredTasks.filter(st =>
        st.task.importance === 'High' || st.task.importance === 'Max' || st.task.isFocusOfDay
      );

      if (highPriorityTasks.length > 0) {
        const topTask = highPriorityTasks[0];
        suggestions.push({
          id: `morning-focus-${topTask.task.id}`,
          type: 'task',
          title: '🌅 Comece o dia com foco',
          description: `Recomendado: "${topTask.task.title}". ${topTask.score.reasons.join(', ')}.`,
          priority: 'high',
          actionable: true,
          taskId: topTask.task.id,
          metadata: { score: topTask.score.score, period: 'morning' }
        });
      }
    } else if (currentHour >= 12 && currentHour < 18) {
      // Tarde - manter produtividade
      const midPriorityTasks = scoredTasks.filter(st =>
        st.task.importance !== 'Low' && st.task.importance !== 'Min'
      );

      if (midPriorityTasks.length > 0) {
        const topTask = midPriorityTasks[0];
        suggestions.push({
          id: `afternoon-momentum-${topTask.task.id}`,
          type: 'task',
          title: '⚡ Mantenha o ritmo',
          description: `Continue produtivo com: "${topTask.task.title}". ${topTask.score.reasons.join(', ')}.`,
          priority: 'medium',
          actionable: true,
          taskId: topTask.task.id,
          metadata: { score: topTask.score.score, period: 'afternoon' }
        });
      }
    } else if (currentHour >= 18 && currentHour < 22) {
      // Noite - revisão e planejamento
      suggestions.push({
        id: 'evening-review',
        type: 'productivity',
        title: '🌙 Revisão do dia',
        description: 'Que tal revisar o que foi feito hoje e planejar amanhã?',
        priority: 'low',
        actionable: true,
        metadata: { period: 'evening' }
      });
    }

    // Adiciona top 3 tarefas sugeridas
    scoredTasks.slice(0, 3).forEach((st, index) => {
      if (index === 0 && suggestions.length === 0) {
        suggestions.push({
          id: `top-task-${st.task.id}`,
          type: 'task',
          title: '🎯 Tarefa prioritária',
          description: `"${st.task.title}". ${st.score.reasons.join(', ')}.`,
          priority: 'high',
          actionable: true,
          taskId: st.task.id,
          metadata: { score: st.score.score, rank: 1 }
        });
      } else {
        suggestions.push({
          id: `suggested-task-${st.task.id}`,
          type: 'task',
          title: `Sugestão #${index + 1}`,
          description: `"${st.task.title}". ${st.score.reasons.join(', ')}.`,
          priority: index === 0 ? 'high' : index === 1 ? 'medium' : 'low',
          actionable: true,
          taskId: st.task.id,
          metadata: { score: st.score.score, rank: index + 1 }
        });
      }
    });

    return suggestions.slice(0, this.MAX_SUGGESTIONS);
  }

  /**
   * Alerta sobre tarefas atrasadas
   */
  getOverdueSuggestions(tasks: Task[]): Suggestion[] {
    const now = new Date();
    const overdueTasks = tasks
      .filter(task => !task.completed && task.dueDate)
      .filter(task => {
        const dueDate = new Date(task.dueDate!);
        return dueDate < now;
      })
      .sort((a, b) => {
        const dateA = new Date(a.dueDate!);
        const dateB = new Date(b.dueDate!);
        return dateA.getTime() - dateB.getTime();
      });

    if (overdueTasks.length === 0) {
      return [];
    }

    const suggestions: Suggestion[] = [];

    // Alerta geral de tarefas atrasadas
    if (overdueTasks.length > 1) {
      suggestions.push({
        id: 'overdue-alert',
        type: 'overdue',
        title: `⚠️ ${overdueTasks.length} tarefas atrasadas`,
        description: `Você tem ${overdueTasks.length} tarefas que já passaram do prazo. Priorize-as para voltar aos trilhos.`,
        priority: 'high',
        actionable: true,
        metadata: { count: overdueTasks.length }
      });
    }

    // Destaca tarefas mais atrasadas
    overdueTasks.slice(0, 3).forEach(task => {
      const dueDate = new Date(task.dueDate!);
      const daysOverdue = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));

      suggestions.push({
        id: `overdue-${task.id}`,
        type: 'overdue',
        title: `🚨 Atrasada há ${daysOverdue} dia${daysOverdue !== 1 ? 's' : ''}`,
        description: `"${task.title}" estava prevista para ${dueDate.toLocaleDateString('pt-BR')}.`,
        priority: 'high',
        actionable: true,
        taskId: task.id,
        metadata: { daysOverdue }
      });
    });

    return suggestions;
  }

  /**
   * Dicas de produtividade personalizadas
   */
  getProductivityTips(tasks: Task[], completionHistory: CompletionHistory[]): Suggestion[] {
    const suggestions: Suggestion[] = [];

    // Análise de histórico
    if (completionHistory.length >= this.PRODUCTIVITY_HISTORY_DAYS) {
      const recentHistory = completionHistory.slice(-this.PRODUCTIVITY_HISTORY_DAYS);
      const avgCompletionRate = recentHistory.reduce((acc, h) =>
        acc + (h.totalCount > 0 ? h.completedCount / h.totalCount : 0), 0
      ) / recentHistory.length;

      // Taxa de conclusão baixa
      if (avgCompletionRate < 0.3) {
        suggestions.push({
          id: 'tip-completion-rate',
          type: 'productivity',
          title: '💡 Dica: Simplifique suas tarefas',
          description: `Sua taxa de conclusão está em ${Math.round(avgCompletionRate * 100)}%. Considere dividir tarefas grandes em etapas menores.`,
          priority: 'medium',
          actionable: false,
          metadata: { completionRate: avgCompletionRate }
        });
      }

      // Taxa de conclusão alta
      if (avgCompletionRate > 0.8) {
        suggestions.push({
          id: 'tip-high-achiever',
          type: 'productivity',
          title: '🌟 Excelente desempenho!',
          description: `Você está com ${Math.round(avgCompletionRate * 100)}% de taxa de conclusão. Continue assim!`,
          priority: 'low',
          actionable: false,
          metadata: { completionRate: avgCompletionRate }
        });
      }
    }

    // Análise de tarefas atuais
    const incompleteTasks = tasks.filter(t => !t.completed);
    const tasksWithChecklist = incompleteTasks.filter(t => t.checklist && t.checklist.length > 0);
    const tasksWithoutDueDate = incompleteTasks.filter(t => !t.dueDate);

    // Muitas tarefas sem prazo
    if (tasksWithoutDueDate.length > 5) {
      suggestions.push({
        id: 'tip-add-due-dates',
        type: 'productivity',
        title: '📅 Dica: Defina prazos',
        description: `${tasksWithoutDueDate.length} tarefas estão sem prazo definido. Adicionar datas ajuda a priorizar melhor.`,
        priority: 'medium',
        actionable: true,
        metadata: { count: tasksWithoutDueDate.length }
      });
    }

    // Incentivo para usar checklists
    if (incompleteTasks.length > 3 && tasksWithChecklist.length === 0) {
      suggestions.push({
        id: 'tip-use-checklists',
        type: 'productivity',
        title: '✅ Dica: Use checklists',
        description: 'Dividir tarefas complexas em checklists ajuda a acompanhar o progresso e manter o foco.',
        priority: 'low',
        actionable: false
      });
    }

    // Análise de sobrecarga
    const tasksThisWeek = incompleteTasks.filter(task => {
      if (!task.dueDate) return false;
      const dueDate = new Date(task.dueDate);
      const now = new Date();
      const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      return dueDate >= now && dueDate <= weekFromNow;
    });

    if (tasksThisWeek.length > 15) {
      suggestions.push({
        id: 'tip-workload-warning',
        type: 'productivity',
        title: '⚠️ Atenção: Sobrecarga detectada',
        description: `Você tem ${tasksThisWeek.length} tarefas para esta semana. Considere redistribuir ou delegar algumas.`,
        priority: 'high',
        actionable: true,
        metadata: { count: tasksThisWeek.length }
      });
    }

    // Padrões de procrastinação
    const oldTasks = incompleteTasks.filter(task => {
      if (!task.dueDate) return false;
      const dueDate = new Date(task.dueDate);
      const now = new Date();
      const daysOld = (now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24);
      return daysOld > 7;
    });

    if (oldTasks.length > 3) {
      suggestions.push({
        id: 'tip-procrastination',
        type: 'productivity',
        title: '🎯 Dica: Encare as tarefas antigas',
        description: `${oldTasks.length} tarefas estão pendentes há mais de uma semana. Reserve 30 minutos hoje para revisá-las.`,
        priority: 'medium',
        actionable: true,
        metadata: { count: oldTasks.length }
      });
    }

    return suggestions;
  }

  /**
   * Sugere ajustes de prioridade
   */
  getPrioritySuggestions(tasks: Task[]): Suggestion[] {
    const suggestions: Suggestion[] = [];
    const now = new Date();
    const incompleteTasks = tasks.filter(t => !t.completed);

    // Tarefas urgentes com baixa prioridade
    const urgentLowPriority = incompleteTasks.filter(task => {
      if (!task.dueDate || task.importance === 'High' || task.importance === 'Max') return false;
      const dueDate = new Date(task.dueDate);
      const hoursUntilDue = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60);
      return hoursUntilDue < 48 && hoursUntilDue > 0;
    });

    urgentLowPriority.forEach(task => {
      suggestions.push({
        id: `priority-upgrade-${task.id}`,
        type: 'priority',
        title: '⬆️ Aumentar prioridade sugerido',
        description: `"${task.title}" vence em breve mas está marcada como ${task.importance === 'Med' ? 'média' : 'baixa'} prioridade.`,
        priority: 'medium',
        actionable: true,
        taskId: task.id,
        metadata: { currentPriority: task.importance, suggestedPriority: 'high' }
      });
    });

    // Tarefas de alta prioridade sem prazo
    const highPriorityNoDueDate = incompleteTasks.filter(task =>
      task.importance === 'High' || task.importance === 'Max' && !task.dueDate
    );

    if (highPriorityNoDueDate.length > 0) {
      suggestions.push({
        id: 'priority-needs-deadline',
        type: 'priority',
        title: '📅 Tarefas importantes sem prazo',
        description: `${highPriorityNoDueDate.length} tarefa${highPriorityNoDueDate.length !== 1 ? 's' : ''} de alta prioridade ${highPriorityNoDueDate.length !== 1 ? 'estão' : 'está'} sem data de vencimento.`,
        priority: 'medium',
        actionable: true,
        metadata: { tasks: highPriorityNoDueDate.map(t => t.id) }
      });
    }

    // Tarefas antigas de baixa prioridade
    const oldLowPriority = incompleteTasks.filter(task => {
      if (task.importance !== 'Low' && task.importance !== 'Min' || !task.dueDate) return false;
      const dueDate = new Date(task.dueDate);
      const daysOld = (now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24);
      return daysOld > 14;
    });

    if (oldLowPriority.length > 3) {
      suggestions.push({
        id: 'priority-review-old',
        type: 'priority',
        title: '🔄 Revisar tarefas antigas',
        description: `${oldLowPriority.length} tarefas de baixa prioridade estão pendentes há mais de 2 semanas. Considere arquivar ou repriorizar.`,
        priority: 'low',
        actionable: true,
        metadata: { count: oldLowPriority.length }
      });
    }

    return suggestions;
  }

  /**
   * Sugere agendamento ótimo de tarefas
   */
  getScheduleSuggestions(tasks: Task[], workingHours?: { start: number; end: number }): Suggestion[] {
    const suggestions: Suggestion[] = [];
    const now = new Date();
    const incompleteTasks = tasks.filter(t => !t.completed);

    const defaultWorkingHours = workingHours || { start: 9, end: 18 };
    const dailyWorkHours = defaultWorkingHours.end - defaultWorkingHours.start;

    // Tarefas para hoje
    const tasksToday = incompleteTasks.filter(task => {
      if (!task.dueDate) return false;
      const dueDate = new Date(task.dueDate);
      return dueDate.toDateString() === now.toDateString();
    });

    // Distribuição do dia
    if (tasksToday.length > 0) {
      const highPriorityToday = tasksToday.filter(t => t.importance === 'High' || t.importance === 'Max').length;
      const mediumPriorityToday = tasksToday.filter(t => t.importance === 'Med').length;
      const lowPriorityToday = tasksToday.filter(t => t.importance === 'Low' || t.importance === 'Min').length;

      const currentHour = now.getHours();
      const hoursRemaining = Math.max(0, defaultWorkingHours.end - currentHour);

      if (tasksToday.length > hoursRemaining && hoursRemaining > 0) {
        suggestions.push({
          id: 'schedule-overload-today',
          type: 'schedule',
          title: '⏰ Agenda apertada hoje',
          description: `Você tem ${tasksToday.length} tarefas para hoje e ${hoursRemaining}h restantes. Foque nas ${highPriorityToday} de alta prioridade.`,
          priority: 'high',
          actionable: true,
          metadata: { tasksCount: tasksToday.length, hoursRemaining, highPriority: highPriorityToday }
        });
      }

      // Sugestão de blocos de tempo
      if (highPriorityToday > 0 && currentHour < 12) {
        suggestions.push({
          id: 'schedule-morning-block',
          type: 'schedule',
          title: '🌅 Bloco de manhã sugerido',
          description: `Reserve as próximas 2-3 horas para tarefas de alta prioridade, quando sua energia está no pico.`,
          priority: 'medium',
          actionable: false,
          metadata: { period: 'morning', recommendedDuration: 2.5 }
        });
      }
    }

    // Tarefas para esta semana
    const tasksThisWeek = incompleteTasks.filter(task => {
      if (!task.dueDate) return false;
      const dueDate = new Date(task.dueDate);
      const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      return dueDate >= now && dueDate <= weekFromNow;
    });

    const workDaysRemaining = Math.max(1, 5 - now.getDay());
    const tasksPerDay = tasksThisWeek.length / workDaysRemaining;

    if (tasksPerDay > dailyWorkHours * 0.8) {
      suggestions.push({
        id: 'schedule-week-overload',
        type: 'schedule',
        title: '📊 Semana intensa pela frente',
        description: `Média de ${Math.ceil(tasksPerDay)} tarefas/dia esta semana. Considere redistribuir ou estender prazos.`,
        priority: 'high',
        actionable: true,
        metadata: { tasksPerDay: tasksPerDay, workDaysRemaining }
      });
    }

    // Tarefas sem prazo - sugestão de agendamento
    const tasksNoDueDate = incompleteTasks.filter(t => !t.dueDate);
    if (tasksNoDueDate.length > 5) {
      suggestions.push({
        id: 'schedule-assign-dates',
        type: 'schedule',
        title: '📅 Organize tarefas sem prazo',
        description: `${tasksNoDueDate.length} tarefas estão sem data. Distribuí-las pela semana ajuda no planejamento.`,
        priority: 'medium',
        actionable: true,
        metadata: { count: tasksNoDueDate.length }
      });
    }

    // Sugestão de time blocking
    const highPriorityTasks = incompleteTasks.filter(t => t.importance === 'High' || t.importance === 'Max' && !t.isFocusOfDay);
    if (highPriorityTasks.length > 3) {
      suggestions.push({
        id: 'schedule-time-blocking',
        type: 'schedule',
        title: '🎯 Técnica: Time Blocking',
        description: 'Reserve blocos específicos de tempo para cada tarefa de alta prioridade. Isso aumenta o foco e reduz distrações.',
        priority: 'low',
        actionable: false,
        metadata: { technique: 'time-blocking' }
      });
    }

    // Balanceamento semanal
    const daysOfWeek = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const tasksByDay: { [key: number]: Task[] } = {};

    tasksThisWeek.forEach(task => {
      if (!task.dueDate) return;
      const day = new Date(task.dueDate).getDay();
      if (!tasksByDay[day]) tasksByDay[day] = [];
      tasksByDay[day].push(task);
    });

    const busiestDay = Object.entries(tasksByDay)
      .sort((a, b) => b[1].length - a[1].length)[0];

    if (busiestDay && busiestDay[1].length > dailyWorkHours) {
      suggestions.push({
        id: 'schedule-rebalance-week',
        type: 'schedule',
        title: '⚖️ Rebalancear semana',
        description: `${daysOfWeek[parseInt(busiestDay[0])]} tem ${busiestDay[1].length} tarefas. Redistribua para outros dias.`,
        priority: 'medium',
        actionable: true,
        metadata: { day: daysOfWeek[parseInt(busiestDay[0])], count: busiestDay[1].length }
      });
    }

    return suggestions;
  }

  /**
   * Sugestões de balanceamento de carga de trabalho
   */
  getWorkloadSuggestions(tasks: Task[], completionHistory: CompletionHistory[]): Suggestion[] {
    const suggestions: Suggestion[] = [];
    const now = new Date();
    const incompleteTasks = tasks.filter(t => !t.completed);

    // Análise de carga total
    const totalTasks = incompleteTasks.length;
    const highPriorityCount = incompleteTasks.filter(t => t.importance === 'High' || t.importance === 'Max').length;
    const mediumPriorityCount = incompleteTasks.filter(t => t.importance === 'Med').length;
    const lowPriorityCount = incompleteTasks.filter(t => t.importance === 'Low' || t.importance === 'Min').length;

    // Sobrecarga detectada
    if (totalTasks > 30) {
      suggestions.push({
        id: 'workload-overload',
        type: 'workload',
        title: '🚨 Sobrecarga de tarefas',
        description: `${totalTasks} tarefas ativas é muito! Considere arquivar, delegar ou remover ${totalTasks - 20} tarefas.`,
        priority: 'high',
        actionable: true,
        metadata: { totalTasks, recommended: 20 }
      });
    }

    // Desbalanceamento de prioridades
    if (highPriorityCount > totalTasks * 0.5) {
      suggestions.push({
        id: 'workload-too-many-high',
        type: 'workload',
        title: '⚠️ Muitas tarefas de alta prioridade',
        description: `${highPriorityCount}/${totalTasks} tarefas são de alta prioridade. Revisar prioridades ajuda a focar no essencial.`,
        priority: 'medium',
        actionable: true,
        metadata: { highPriorityCount, percentage: Math.round((highPriorityCount / totalTasks) * 100) }
      });
    }

    // Muito poucas tarefas
    if (totalTasks < 3 && totalTasks > 0) {
      suggestions.push({
        id: 'workload-light',
        type: 'workload',
        title: '✨ Carga leve',
        description: 'Você tem poucas tarefas ativas. Ótimo momento para planejar projetos futuros ou fazer uma revisão.',
        priority: 'low',
        actionable: false,
        metadata: { totalTasks }
      });
    }

    // Análise de tendência (baseada no histórico)
    if (completionHistory.length >= 7) {
      const lastWeek = completionHistory.slice(-7);
      const avgNewTasks = lastWeek.reduce((acc, h) => acc + h.totalCount, 0) / 7;
      const avgCompletions = lastWeek.reduce((acc, h) => acc + h.completedCount, 0) / 7;

      if (avgNewTasks > avgCompletions * 1.5) {
        suggestions.push({
          id: 'workload-growing',
          type: 'workload',
          title: '📈 Backlog crescendo',
          description: `Você está adicionando ~${Math.round(avgNewTasks)} tarefas/dia mas completando apenas ~${Math.round(avgCompletions)}. Ajuste o ritmo.`,
          priority: 'high',
          actionable: true,
          metadata: { avgNewTasks, avgCompletions }
        });
      }

      if (avgCompletions > avgNewTasks * 1.5) {
        suggestions.push({
          id: 'workload-shrinking',
          type: 'workload',
          title: '📉 Excelente progresso!',
          description: `Você está completando mais tarefas do que adiciona. Continue assim para limpar o backlog!`,
          priority: 'low',
          actionable: false,
          metadata: { avgNewTasks, avgCompletions }
        });
      }
    }

    // Sugestão de batch processing
    if (lowPriorityCount > 10) {
      suggestions.push({
        id: 'workload-batch-low',
        type: 'workload',
        title: '📦 Sugestão: Batch Processing',
        description: `${lowPriorityCount} tarefas de baixa prioridade. Reserve um bloco de tempo para processar várias de uma vez.`,
        priority: 'low',
        actionable: false,
        metadata: { count: lowPriorityCount, technique: 'batch-processing' }
      });
    }

    // Distribuição de projetos
    const tasksByProject: { [key: string]: number } = {};
    incompleteTasks.forEach(task => {
      const projectId = task.projectId || 'sem-projeto';
      tasksByProject[projectId] = (tasksByProject[projectId] || 0) + 1;
    });

    const projectEntries = Object.entries(tasksByProject);
    if (projectEntries.length > 1) {
      const dominantProject = projectEntries.sort((a, b) => b[1] - a[1])[0];
      const dominantPercentage = (dominantProject[1] / totalTasks) * 100;

      if (dominantPercentage > 70) {
        suggestions.push({
          id: 'workload-project-focus',
          type: 'workload',
          title: '🎯 Foco em um projeto',
          description: `${Math.round(dominantPercentage)}% das tarefas são de um projeto. Considere dedicar tempo aos outros.`,
          priority: 'low',
          actionable: false,
          metadata: { percentage: dominantPercentage, projectId: dominantProject[0] }
        });
      }
    }

    return suggestions;
  }

  /**
   * Obtém todas as sugestões disponíveis
   */
  getAllSuggestions(
    tasks: Task[],
    userContext: UserContext,
    completionHistory: CompletionHistory[] = []
  ): Suggestion[] {
    const allSuggestions: Suggestion[] = [
      ...this.getTaskSuggestions(tasks, userContext),
      ...this.getOverdueSuggestions(tasks),
      ...this.getProductivityTips(tasks, completionHistory),
      ...this.getPrioritySuggestions(tasks),
      ...this.getScheduleSuggestions(tasks, userContext.workingHours),
      ...this.getWorkloadSuggestions(tasks, completionHistory)
    ];

    // Remove duplicatas e ordena por prioridade
    const uniqueSuggestions = Array.from(
      new Map(allSuggestions.map(s => [s.id, s])).values()
    );

    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return uniqueSuggestions.sort((a, b) =>
      priorityOrder[a.priority] - priorityOrder[b.priority]
    );
  }
}
