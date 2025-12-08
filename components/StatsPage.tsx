import React, { useState, useEffect } from 'react';
import { getUserStats, getTasks, getHabits, getProjects, Task, Habit, Project, UserStats } from '../utils/storage';
import { auth } from '../utils/firebase';
import {
  BarChart3, CheckCircle, Flame, Target, FolderKanban,
  TrendingUp, Calendar, Award, Clock, Zap
} from 'lucide-react';

const StatsPage: React.FC = () => {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('week');

  useEffect(() => {
    async function fetchData() {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const [statsData, tasksData, habitsData, projectsData] = await Promise.all([
        getUserStats(userId),
        getTasks(),
        getHabits(),
        getProjects()
      ]);

      setStats(statsData);
      setTasks(tasksData as Task[]);
      setHabits((habitsData as Habit[]).filter(h => !h.isArchived));
      setProjects(projectsData as Project[]);
    }
    fetchData();
  }, []);

  // Calculate statistics
  const completedTasks = tasks.filter(t => t.completed).length;
  const totalTasks = tasks.length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const overdueTasks = tasks.filter(t =>
    !t.completed && t.dueDate && new Date(t.dueDate) < new Date()
  ).length;

  const totalHabitStreak = habits.reduce((sum, h) => sum + (h.currentStreak || 0), 0);
  const avgHabitStreak = habits.length > 0 ? Math.round(totalHabitStreak / habits.length) : 0;

  // Tasks by priority
  const tasksByPriority = {
    Max: tasks.filter(t => t.importance === 'Max').length,
    High: tasks.filter(t => t.importance === 'High').length,
    Med: tasks.filter(t => t.importance === 'Med').length,
    Low: tasks.filter(t => t.importance === 'Low').length,
    Min: tasks.filter(t => t.importance === 'Min').length,
  };

  // Tasks completed this week
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const tasksCompletedThisWeek = tasks.filter(t =>
    t.completed && new Date(t.createdAt) >= weekAgo
  ).length;

  const statCards = [
    {
      title: 'Tarefas Concluídas',
      value: completedTasks,
      total: totalTasks,
      icon: CheckCircle,
      color: 'from-green-500 to-emerald-500',
      bgColor: 'from-green-500/20 to-emerald-500/20'
    },
    {
      title: 'Taxa de Conclusão',
      value: `${completionRate}%`,
      icon: TrendingUp,
      color: 'from-blue-500 to-cyan-500',
      bgColor: 'from-blue-500/20 to-cyan-500/20'
    },
    {
      title: 'Sequência Atual',
      value: stats?.dayStreak || 0,
      suffix: 'dias',
      icon: Flame,
      color: 'from-orange-500 to-amber-500',
      bgColor: 'from-orange-500/20 to-amber-500/20'
    },
    {
      title: 'Hábitos Ativos',
      value: habits.length,
      icon: Target,
      color: 'from-purple-500 to-pink-500',
      bgColor: 'from-purple-500/20 to-pink-500/20'
    },
    {
      title: 'Projetos',
      value: projects.length,
      icon: FolderKanban,
      color: 'from-indigo-500 to-violet-500',
      bgColor: 'from-indigo-500/20 to-violet-500/20'
    },
    {
      title: 'Tarefas Atrasadas',
      value: overdueTasks,
      icon: Clock,
      color: 'from-red-500 to-rose-500',
      bgColor: 'from-red-500/20 to-rose-500/20'
    }
  ];

  return (
    <div className="flex flex-col h-full w-full mx-auto p-6 animate-fade-in bg-[#09090B] overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
            <BarChart3 size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-neutral-200">Estatísticas</h1>
            <p className="text-sm text-neutral-500">Seu progresso em números</p>
          </div>
        </div>

        <div className="flex items-center gap-2 p-1 rounded-lg bg-neutral-900/60 border border-neutral-800/60">
          {(['week', 'month', 'year'] as const).map(range => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-4 py-2 rounded-md text-sm transition-all ${
                timeRange === range
                  ? 'bg-neutral-800 text-white'
                  : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              {range === 'week' ? 'Semana' : range === 'month' ? 'Mês' : 'Ano'}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {statCards.map((card, index) => (
          <div
            key={card.title}
            className="p-5 rounded-xl bg-neutral-900/40 border border-neutral-800/60 hover:border-neutral-700/60 transition-all animate-slide-up"
            style={{ animationDelay: `${index * 0.05}s` }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.bgColor} flex items-center justify-center`}>
                <card.icon size={20} className="text-white" />
              </div>
              {card.total !== undefined && (
                <span className="text-xs text-neutral-500">de {card.total}</span>
              )}
            </div>
            <p className="text-sm text-neutral-500 mb-1">{card.title}</p>
            <div className="flex items-baseline gap-1">
              <span className={`text-3xl font-bold bg-gradient-to-r ${card.color} bg-clip-text text-transparent`}>
                {card.value}
              </span>
              {card.suffix && (
                <span className="text-sm text-neutral-500">{card.suffix}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Priority Distribution */}
      <div className="p-6 rounded-xl bg-neutral-900/40 border border-neutral-800/60 mb-8">
        <h3 className="text-lg font-semibold text-neutral-200 mb-4 flex items-center gap-2">
          <Zap size={18} className="text-yellow-500" />
          Distribuição por Prioridade
        </h3>
        <div className="space-y-3">
          {Object.entries(tasksByPriority).map(([priority, count]) => {
            const percentage = totalTasks > 0 ? (count / totalTasks) * 100 : 0;
            const colors: Record<string, string> = {
              Max: 'bg-red-500',
              High: 'bg-orange-500',
              Med: 'bg-yellow-500',
              Low: 'bg-blue-500',
              Min: 'bg-gray-500'
            };
            const labels: Record<string, string> = {
              Max: 'Máxima',
              High: 'Alta',
              Med: 'Média',
              Low: 'Baixa',
              Min: 'Mínima'
            };

            return (
              <div key={priority} className="flex items-center gap-3">
                <span className="w-16 text-sm text-neutral-400">{labels[priority]}</span>
                <div className="flex-1 h-2 bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${colors[priority]} transition-all duration-500`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="w-8 text-sm text-neutral-500 text-right">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Achievements */}
      <div className="p-6 rounded-xl bg-neutral-900/40 border border-neutral-800/60">
        <h3 className="text-lg font-semibold text-neutral-200 mb-4 flex items-center gap-2">
          <Award size={18} className="text-amber-500" />
          Conquistas
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { name: 'Primeira Tarefa', unlocked: completedTasks >= 1, icon: '🎯' },
            { name: '10 Tarefas', unlocked: completedTasks >= 10, icon: '🔥' },
            { name: '50 Tarefas', unlocked: completedTasks >= 50, icon: '⚡' },
            { name: '100 Tarefas', unlocked: completedTasks >= 100, icon: '🏆' },
            { name: '7 Dias Seguidos', unlocked: (stats?.dayStreak || 0) >= 7, icon: '📅' },
            { name: '30 Dias Seguidos', unlocked: (stats?.dayStreak || 0) >= 30, icon: '🌟' },
            { name: 'Primeiro Hábito', unlocked: habits.length >= 1, icon: '🎯' },
            { name: 'Organizador', unlocked: projects.length >= 3, icon: '📁' },
          ].map(achievement => (
            <div
              key={achievement.name}
              className={`p-4 rounded-xl border text-center transition-all ${
                achievement.unlocked
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : 'bg-neutral-800/30 border-neutral-800 opacity-50'
              }`}
            >
              <span className="text-2xl mb-2 block">{achievement.icon}</span>
              <p className={`text-sm font-medium ${achievement.unlocked ? 'text-amber-400' : 'text-neutral-500'}`}>
                {achievement.name}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StatsPage;
