import { Task } from '../storage';

export interface AnalyticsPeriod {
  start: Date;
  end: Date;
}

export interface CompletionRateResult {
  rate: number;
  completed: number;
  total: number;
  trend: 'improving' | 'declining' | 'stable';
  previousRate?: number;
}

export interface ProductivityScore {
  score: number;
  breakdown: {
    completionRate: number;
    onTimeCompletion: number;
    habitConsistency: number;
    focusTaskCompletion: number;
  };
  trend: 'improving' | 'declining' | 'stable';
  previousScore?: number;
}

export interface TaskPattern {
  bestDays: { day: string; completionRate: number }[];
  bestHours: { hour: number; completionRate: number }[];
  averageCompletionTime: number;
  peakProductivityDay: string;
  peakProductivityHour: number;
}

export interface OverdueAnalysis {
  overdueCount: number;
  overduePercentage: number;
  averageDaysOverdue: number;
  mostOverdueProjects: { projectId: string; count: number }[];
  trend: 'improving' | 'declining' | 'stable';
}

export interface ProjectProgress {
  projectId: string;
  projectName: string;
  totalTasks: number;
  completedTasks: number;
  completionRate: number;
  overdueTasks: number;
  averageCompletionTime: number;
  status: 'on-track' | 'at-risk' | 'delayed';
}

export interface WeeklyReport {
  period: AnalyticsPeriod;
  tasksCompleted: number;
  tasksCreated: number;
  completionRate: number;
  productivityScore: number;
  topPerformingDay: string;
  insights: string[];
  comparisonWithPreviousWeek: {
    tasksCompletedChange: number;
    completionRateChange: number;
    productivityScoreChange: number;
  };
}

export interface BestTimeToWork {
  recommendedHours: number[];
  reasoning: string;
  confidenceScore: number;
  dataPoints: number;
}

interface Habit {
  id: string;
  title: string;
  completedDates: string[];
}

export class TaskAnalytics {
  private readonly DAYS_OF_WEEK = [
    'Domingo',
    'Segunda',
    'Terça',
    'Quarta',
    'Quinta',
    'Sexta',
    'Sábado'
  ];

  getCompletionRate(tasks: Task[], period: AnalyticsPeriod): CompletionRateResult {
    const periodTasks = this.filterTasksByPeriod(tasks, period);
    const completed = periodTasks.filter(t => t.completed).length;
    const total = periodTasks.length;
    const rate = total > 0 ? (completed / total) * 100 : 0;

    const previousPeriod = this.getPreviousPeriod(period);
    const previousTasks = this.filterTasksByPeriod(tasks, previousPeriod);
    const previousCompleted = previousTasks.filter(t => t.completed).length;
    const previousTotal = previousTasks.length;
    const previousRate = previousTotal > 0 ? (previousCompleted / previousTotal) * 100 : 0;

    const trend = this.calculateTrend(rate, previousRate, 5);

    return {
      rate: Math.round(rate * 10) / 10,
      completed,
      total,
      trend,
      previousRate: previousTotal > 0 ? Math.round(previousRate * 10) / 10 : undefined
    };
  }

  getProductivityScore(tasks: Task[], habits?: Habit[]): ProductivityScore {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const period: AnalyticsPeriod = { start: thirtyDaysAgo, end: now };

    const periodTasks = this.filterTasksByPeriod(tasks, period);
    const completedTasks = periodTasks.filter(t => t.completed);

    const completionRate = periodTasks.length > 0
      ? (completedTasks.length / periodTasks.length) * 100
      : 0;

    const tasksWithDueDate = completedTasks.filter(t => t.dueDate);
    // Since we don't have completedAt, assume completed tasks were on time if dueDate >= createdAt
    const onTimeCompleted = tasksWithDueDate.filter(t => {
      if (!t.dueDate) return false;
      return new Date(t.dueDate) >= new Date(t.createdAt);
    }).length;
    const onTimeCompletion = tasksWithDueDate.length > 0
      ? (onTimeCompleted / tasksWithDueDate.length) * 100
      : 0;

    let habitConsistency = 0;
    if (habits && habits.length > 0) {
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        return d.toISOString().split('T')[0];
      });

      const totalPossible = habits.length * 7;
      const totalCompleted = habits.reduce((sum, habit) => {
        return sum + habit.completedDates.filter(date => last7Days.includes(date)).length;
      }, 0);

      habitConsistency = totalPossible > 0 ? (totalCompleted / totalPossible) * 100 : 0;
    }

    const focusTasks = periodTasks.filter(t => t.isFocusOfDay);
    const focusCompleted = focusTasks.filter(t => t.completed).length;
    const focusTaskCompletion = focusTasks.length > 0
      ? (focusCompleted / focusTasks.length) * 100
      : 0;

    const score = (
      completionRate * 0.3 +
      onTimeCompletion * 0.3 +
      habitConsistency * 0.2 +
      focusTaskCompletion * 0.2
    );

    const previousPeriod = this.getPreviousPeriod(period);
    const previousScore = this.calculatePreviousProductivityScore(
      tasks,
      previousPeriod,
      habits
    );

    const trend = this.calculateTrend(score, previousScore, 5);

    return {
      score: Math.round(score * 10) / 10,
      breakdown: {
        completionRate: Math.round(completionRate * 10) / 10,
        onTimeCompletion: Math.round(onTimeCompletion * 10) / 10,
        habitConsistency: Math.round(habitConsistency * 10) / 10,
        focusTaskCompletion: Math.round(focusTaskCompletion * 10) / 10
      },
      trend,
      previousScore: Math.round(previousScore * 10) / 10
    };
  }

  getTaskPatterns(tasks: Task[]): TaskPattern {
    const completedTasks = tasks.filter(t => t.completed && t.createdAt);

    const dayStats = new Map<number, { completed: number; total: number }>();
    const hourStats = new Map<number, { completed: number; total: number }>();

    completedTasks.forEach(task => {
      const completedDate = new Date(task.createdAt!);
      const day = completedDate.getDay();
      const hour = completedDate.getHours();

      const dayData = dayStats.get(day) || { completed: 0, total: 0 };
      dayData.completed++;
      dayData.total++;
      dayStats.set(day, dayData);

      const hourData = hourStats.get(hour) || { completed: 0, total: 0 };
      hourData.completed++;
      hourData.total++;
      hourStats.set(hour, hourData);
    });

    const bestDays = Array.from(dayStats.entries())
      .map(([day, stats]) => ({
        day: this.DAYS_OF_WEEK[day],
        completionRate: stats.total > 0 ? (stats.completed / stats.total) * 100 : 0
      }))
      .sort((a, b) => b.completionRate - a.completionRate);

    const bestHours = Array.from(hourStats.entries())
      .map(([hour, stats]) => ({
        hour,
        completionRate: stats.total > 0 ? (stats.completed / stats.total) * 100 : 0
      }))
      .sort((a, b) => b.completionRate - a.completionRate);

    const completionTimes = completedTasks
      .filter(t => t.createdAt && t.createdAt)
      .map(t => {
        const created = new Date(t.createdAt!).getTime();
        const completed = new Date(t.createdAt!).getTime();
        return (completed - created) / (1000 * 60 * 60);
      });

    const averageCompletionTime = completionTimes.length > 0
      ? completionTimes.reduce((sum, time) => sum + time, 0) / completionTimes.length
      : 0;

    return {
      bestDays: bestDays.slice(0, 3),
      bestHours: bestHours.slice(0, 5),
      averageCompletionTime: Math.round(averageCompletionTime * 10) / 10,
      peakProductivityDay: bestDays[0]?.day || 'N/A',
      peakProductivityHour: bestHours[0]?.hour || 9
    };
  }

  getOverdueAnalysis(tasks: Task[]): OverdueAnalysis {
    const now = new Date();
    const activeTasks = tasks.filter(t => !t.completed);
    const overdueTasks = activeTasks.filter(t => {
      if (!t.dueDate) return false;
      return new Date(t.dueDate) < now;
    });

    const overdueCount = overdueTasks.length;
    const overduePercentage = activeTasks.length > 0
      ? (overdueCount / activeTasks.length) * 100
      : 0;

    const daysOverdue = overdueTasks.map(t => {
      const due = new Date(t.dueDate!).getTime();
      return (now.getTime() - due) / (1000 * 60 * 60 * 24);
    });

    const averageDaysOverdue = daysOverdue.length > 0
      ? daysOverdue.reduce((sum, days) => sum + days, 0) / daysOverdue.length
      : 0;

    const projectOverdueCount = new Map<string, number>();
    overdueTasks.forEach(task => {
      if (task.projectId) {
        projectOverdueCount.set(
          task.projectId,
          (projectOverdueCount.get(task.projectId) || 0) + 1
        );
      }
    });

    const mostOverdueProjects = Array.from(projectOverdueCount.entries())
      .map(([projectId, count]) => ({ projectId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    const previousOverdue = tasks.filter(t => {
      if (t.completed || !t.dueDate) return false;
      const due = new Date(t.dueDate);
      return due < thirtyDaysAgo && due >= sixtyDaysAgo;
    }).length;

    const previousActive = tasks.filter(t => {
      if (!t.createdAt) return true;
      const created = new Date(t.createdAt);
      return created < thirtyDaysAgo && created >= sixtyDaysAgo;
    }).length;

    const previousPercentage = previousActive > 0
      ? (previousOverdue / previousActive) * 100
      : 0;

    const trend = this.calculateTrend(
      100 - overduePercentage,
      100 - previousPercentage,
      5
    );

    return {
      overdueCount,
      overduePercentage: Math.round(overduePercentage * 10) / 10,
      averageDaysOverdue: Math.round(averageDaysOverdue * 10) / 10,
      mostOverdueProjects,
      trend
    };
  }

  getProjectProgress(tasks: Task[], projects: { id: string; name: string }[]): ProjectProgress[] {
    return projects.map(project => {
      const projectTasks = tasks.filter(t => t.projectId === project.id);
      const completedTasks = projectTasks.filter(t => t.completed);
      const totalTasks = projectTasks.length;
      const completionRate = totalTasks > 0
        ? (completedTasks.length / totalTasks) * 100
        : 0;

      const now = new Date();
      const overdueTasks = projectTasks.filter(t => {
        if (t.completed || !t.dueDate) return false;
        return new Date(t.dueDate) < now;
      }).length;

      const completionTimes = completedTasks
        .filter(t => t.createdAt && t.createdAt)
        .map(t => {
          const created = new Date(t.createdAt!).getTime();
          const completed = new Date(t.createdAt!).getTime();
          return (completed - created) / (1000 * 60 * 60);
        });

      const averageCompletionTime = completionTimes.length > 0
        ? completionTimes.reduce((sum, time) => sum + time, 0) / completionTimes.length
        : 0;

      let status: 'on-track' | 'at-risk' | 'delayed';
      if (overdueTasks > totalTasks * 0.2) {
        status = 'delayed';
      } else if (overdueTasks > 0 || completionRate < 50) {
        status = 'at-risk';
      } else {
        status = 'on-track';
      }

      return {
        projectId: project.id,
        projectName: project.name,
        totalTasks,
        completedTasks: completedTasks.length,
        completionRate: Math.round(completionRate * 10) / 10,
        overdueTasks,
        averageCompletionTime: Math.round(averageCompletionTime * 10) / 10,
        status
      };
    }).sort((a, b) => b.completionRate - a.completionRate);
  }

  getWeeklyReport(tasks: Task[]): WeeklyReport {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);

    const period: AnalyticsPeriod = { start: weekStart, end: weekEnd };

    const weekTasks = this.filterTasksByPeriod(tasks, period);
    const tasksCompleted = weekTasks.filter(t => t.completed).length;
    const tasksCreated = weekTasks.length;
    const completionRate = tasksCreated > 0
      ? (tasksCompleted / tasksCreated) * 100
      : 0;

    const productivityScore = this.getProductivityScore(tasks).score;

    const dayStats = new Map<string, number>();
    weekTasks.filter(t => t.completed && t.createdAt).forEach(task => {
      const day = new Date(task.createdAt!).getDay();
      const dayName = this.DAYS_OF_WEEK[day];
      dayStats.set(dayName, (dayStats.get(dayName) || 0) + 1);
    });

    const topPerformingDay = Array.from(dayStats.entries())
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

    const previousWeekStart = new Date(weekStart);
    previousWeekStart.setDate(weekStart.getDate() - 7);
    const previousWeekEnd = new Date(weekStart);
    const previousPeriod: AnalyticsPeriod = {
      start: previousWeekStart,
      end: previousWeekEnd
    };

    const previousWeekTasks = this.filterTasksByPeriod(tasks, previousPeriod);
    const previousCompleted = previousWeekTasks.filter(t => t.completed).length;
    const previousCreated = previousWeekTasks.length;
    const previousCompletionRate = previousCreated > 0
      ? (previousCompleted / previousCreated) * 100
      : 0;

    const insights: string[] = [];

    if (tasksCompleted > previousCompleted) {
      insights.push(`Completou ${tasksCompleted - previousCompleted} tarefas a mais que na semana passada`);
    } else if (tasksCompleted < previousCompleted) {
      insights.push(`Completou ${previousCompleted - tasksCompleted} tarefas a menos que na semana passada`);
    }

    if (completionRate >= 80) {
      insights.push('Excelente taxa de conclusão esta semana!');
    } else if (completionRate < 50) {
      insights.push('Taxa de conclusão abaixo do esperado - considere revisar suas prioridades');
    }

    const focusTasks = weekTasks.filter(t => t.isFocusOfDay);
    const focusCompleted = focusTasks.filter(t => t.completed).length;
    if (focusTasks.length > 0) {
      insights.push(`Completou ${focusCompleted} de ${focusTasks.length} tarefas foco`);
    }

    return {
      period,
      tasksCompleted,
      tasksCreated,
      completionRate: Math.round(completionRate * 10) / 10,
      productivityScore,
      topPerformingDay,
      insights,
      comparisonWithPreviousWeek: {
        tasksCompletedChange: tasksCompleted - previousCompleted,
        completionRateChange: Math.round((completionRate - previousCompletionRate) * 10) / 10,
        productivityScoreChange: 0
      }
    };
  }

  getBestTimeToWork(tasks: Task[]): BestTimeToWork {
    const completedTasks = tasks.filter(t => t.completed && t.createdAt);

    if (completedTasks.length < 10) {
      return {
        recommendedHours: [9, 10, 14, 15],
        reasoning: 'Dados insuficientes. Recomendação baseada em padrões gerais de produtividade.',
        confidenceScore: 0,
        dataPoints: completedTasks.length
      };
    }

    const hourStats = new Map<number, number>();
    completedTasks.forEach(task => {
      const hour = new Date(task.createdAt!).getHours();
      hourStats.set(hour, (hourStats.get(hour) || 0) + 1);
    });

    const hourScores = Array.from(hourStats.entries())
      .map(([hour, count]) => ({
        hour,
        count,
        score: count
      }))
      .sort((a, b) => b.score - a.score);

    const topHours = hourScores.slice(0, 4).map(h => h.hour).sort((a, b) => a - b);

    const totalTasks = completedTasks.length;
    const topHourTasks = hourScores.slice(0, 4).reduce((sum, h) => sum + h.count, 0);
    const confidenceScore = (topHourTasks / totalTasks) * 100;

    const morningTasks = completedTasks.filter(t => {
      const hour = new Date(t.createdAt!).getHours();
      return hour >= 6 && hour < 12;
    }).length;

    const afternoonTasks = completedTasks.filter(t => {
      const hour = new Date(t.createdAt!).getHours();
      return hour >= 12 && hour < 18;
    }).length;

    const eveningTasks = completedTasks.filter(t => {
      const hour = new Date(t.createdAt!).getHours();
      return hour >= 18 || hour < 6;
    }).length;

    let reasoning = 'Baseado em suas ';
    if (morningTasks > afternoonTasks && morningTasks > eveningTasks) {
      reasoning += `${completedTasks.length} tarefas concluídas, você é mais produtivo pela manhã.`;
    } else if (afternoonTasks > morningTasks && afternoonTasks > eveningTasks) {
      reasoning += `${completedTasks.length} tarefas concluídas, você é mais produtivo à tarde.`;
    } else {
      reasoning += `${completedTasks.length} tarefas concluídas, você é mais produtivo à noite.`;
    }

    return {
      recommendedHours: topHours,
      reasoning,
      confidenceScore: Math.round(confidenceScore * 10) / 10,
      dataPoints: completedTasks.length
    };
  }

  private filterTasksByPeriod(tasks: Task[], period: AnalyticsPeriod): Task[] {
    return tasks.filter(task => {
      const taskDate = task.createdAt
        ? new Date(task.createdAt)
        : new Date();

      return taskDate >= period.start && taskDate < period.end;
    });
  }

  private getPreviousPeriod(period: AnalyticsPeriod): AnalyticsPeriod {
    const duration = period.end.getTime() - period.start.getTime();
    return {
      start: new Date(period.start.getTime() - duration),
      end: new Date(period.start.getTime())
    };
  }

  private calculateTrend(
    current: number,
    previous: number,
    threshold: number
  ): 'improving' | 'declining' | 'stable' {
    const change = current - previous;
    if (Math.abs(change) < threshold) return 'stable';
    return change > 0 ? 'improving' : 'declining';
  }

  private calculatePreviousProductivityScore(
    tasks: Task[],
    period: AnalyticsPeriod,
    habits?: Habit[]
  ): number {
    const periodTasks = this.filterTasksByPeriod(tasks, period);
    const completedTasks = periodTasks.filter(t => t.completed);

    const completionRate = periodTasks.length > 0
      ? (completedTasks.length / periodTasks.length) * 100
      : 0;

    const tasksWithDueDate = completedTasks.filter(t => t.dueDate);
    // Since we don't have completedAt, assume completed tasks were on time if dueDate >= createdAt
    const onTimeCompleted = tasksWithDueDate.filter(t => {
      if (!t.dueDate) return false;
      return new Date(t.dueDate) >= new Date(t.createdAt);
    }).length;
    const onTimeCompletion = tasksWithDueDate.length > 0
      ? (onTimeCompleted / tasksWithDueDate.length) * 100
      : 0;

    let habitConsistency = 0;
    if (habits && habits.length > 0) {
      const periodDays = Math.ceil(
        (period.end.getTime() - period.start.getTime()) / (1000 * 60 * 60 * 24)
      );
      const periodDates = Array.from({ length: periodDays }, (_, i) => {
        const d = new Date(period.start);
        d.setDate(d.getDate() + i);
        return d.toISOString().split('T')[0];
      });

      const totalPossible = habits.length * periodDays;
      const totalCompleted = habits.reduce((sum, habit) => {
        return sum + habit.completedDates.filter(date => periodDates.includes(date)).length;
      }, 0);

      habitConsistency = totalPossible > 0 ? (totalCompleted / totalPossible) * 100 : 0;
    }

    const focusTasks = periodTasks.filter(t => t.isFocusOfDay);
    const focusCompleted = focusTasks.filter(t => t.completed).length;
    const focusTaskCompletion = focusTasks.length > 0
      ? (focusCompleted / focusTasks.length) * 100
      : 0;

    return (
      completionRate * 0.3 +
      onTimeCompletion * 0.3 +
      habitConsistency * 0.2 +
      focusTaskCompletion * 0.2
    );
  }
}

export const taskAnalytics = new TaskAnalytics();
