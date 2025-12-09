import { useState } from 'react';

export interface Task {
  id: string;
  title: string;
  description: string;
  importance: 'low' | 'medium' | 'high';
  projectId?: string;
  status: 'todo' | 'in-progress' | 'done';
  dueDate?: string;
}

export function useTaskManager(initialTasks: Task[] = []) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);

  function createTask(task: Omit<Task, 'id'>) {
    const newTask = { ...task, id: Date.now().toString() };
    setTasks(prev => [...prev, newTask]);
    return newTask;
  }

  function updateTask(id: string, updates: Partial<Task>) {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  }

  function deleteTask(id: string) {
    setTasks(prev => prev.filter(t => t.id !== id));
  }

  function getTask(id: string) {
    return tasks.find(t => t.id === id);
  }

  // Intelligent auto-assign logic with Portuguese keyword detection
  function autoAssignTask(task: Omit<Task, 'id'>) {
    const enhancedTask = {
      ...task,
      importance: task.importance || detectPriority(task.title, task.description),
      dueDate: task.dueDate || inferDueDate(task.title, task.description),
      description: task.description || '',
      projectId: task.projectId || suggestProject(task.title, task.description),
    };

    return createTask(enhancedTask);
  }

  // Priority detection based on Portuguese keywords
  function detectPriority(title: string, description?: string): 'low' | 'medium' | 'high' {
    const text = `${title} ${description || ''}`.toLowerCase();

    // High priority keywords
    const highPriorityKeywords = [
      'urgente', 'crítico', 'emergência', 'emergencia', 'imediato',
      'prioridade máxima', 'prioridade maxima', 'asap', 'rápido',
      'rapido', 'hoje mesmo', 'agora'
    ];

    // Low priority keywords
    const lowPriorityKeywords = [
      'quando puder', 'baixa prioridade', 'sem pressa', 'eventualmente',
      'futuro', 'algum dia', 'talvez', 'opcional'
    ];

    // Medium priority keywords
    const mediumPriorityKeywords = [
      'importante', 'necessário', 'necessario', 'precisa', 'deve'
    ];

    for (const keyword of highPriorityKeywords) {
      if (text.includes(keyword)) return 'high';
    }

    for (const keyword of lowPriorityKeywords) {
      if (text.includes(keyword)) return 'low';
    }

    for (const keyword of mediumPriorityKeywords) {
      if (text.includes(keyword)) return 'medium';
    }

    // Default to medium if no keywords found
    return 'medium';
  }

  // Due date inference from Portuguese date expressions
  function inferDueDate(title: string, description?: string): string | undefined {
    const text = `${title} ${description || ''}`.toLowerCase();
    const now = new Date();

    // Today
    if (text.includes('hoje') || text.includes('hoje mesmo')) {
      return now.toISOString();
    }

    // Tomorrow
    if (text.includes('amanhã') || text.includes('amanha')) {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      return tomorrow.toISOString();
    }

    // This week
    if (text.includes('esta semana') || text.includes('essa semana')) {
      const endOfWeek = new Date(now);
      endOfWeek.setDate(endOfWeek.getDate() + (7 - endOfWeek.getDay()));
      return endOfWeek.toISOString();
    }

    // Next week
    if (text.includes('semana que vem') || text.includes('próxima semana') || text.includes('proxima semana')) {
      const nextWeek = new Date(now);
      nextWeek.setDate(nextWeek.getDate() + 7);
      return nextWeek.toISOString();
    }

    // This month
    if (text.includes('este mês') || text.includes('este mes') || text.includes('esse mês') || text.includes('esse mes')) {
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return endOfMonth.toISOString();
    }

    // Next month
    if (text.includes('mês que vem') || text.includes('mes que vem') || text.includes('próximo mês') || text.includes('proximo mes')) {
      const nextMonth = new Date(now);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      return nextMonth.toISOString();
    }

    // In X days (e.g., "em 3 dias", "daqui a 5 dias")
    const daysMatch = text.match(/(?:em|daqui a)\s+(\d+)\s+dias?/);
    if (daysMatch) {
      const days = parseInt(daysMatch[1], 10);
      const futureDate = new Date(now);
      futureDate.setDate(futureDate.getDate() + days);
      return futureDate.toISOString();
    }

    // In X weeks (e.g., "em 2 semanas", "daqui a 3 semanas")
    const weeksMatch = text.match(/(?:em|daqui a)\s+(\d+)\s+semanas?/);
    if (weeksMatch) {
      const weeks = parseInt(weeksMatch[1], 10);
      const futureDate = new Date(now);
      futureDate.setDate(futureDate.getDate() + (weeks * 7));
      return futureDate.toISOString();
    }

    // No date pattern found
    return undefined;
  }

  // Project suggestion based on task context
  function suggestProject(title: string, description?: string): string | undefined {
    const text = `${title} ${description || ''}`.toLowerCase();

    // Common project categories in Portuguese
    const projectKeywords: Record<string, string[]> = {
      'work': ['trabalho', 'reunião', 'reuniao', 'cliente', 'projeto', 'apresentação', 'apresentacao'],
      'personal': ['pessoal', 'casa', 'família', 'familia', 'saúde', 'saude'],
      'study': ['estudo', 'curso', 'aprender', 'estudar', 'faculdade', 'universidade'],
      'finance': ['financeiro', 'pagamento', 'conta', 'banco', 'dinheiro', 'pagar'],
      'health': ['médico', 'medico', 'saúde', 'saude', 'exercício', 'exercicio', 'academia'],
      'shopping': ['comprar', 'compra', 'mercado', 'shopping', 'loja'],
      'home': ['casa', 'limpar', 'arrumar', 'conserto', 'manutenção', 'manutencao'],
    };

    // Check for project keywords
    for (const [project, keywords] of Object.entries(projectKeywords)) {
      for (const keyword of keywords) {
        if (text.includes(keyword)) {
          return project;
        }
      }
    }

    // Return undefined if no project match found
    return undefined;
  }

  return { tasks, createTask, updateTask, deleteTask, getTask, autoAssignTask };
}
