import { Task, Project } from '../storage';

interface SearchResult {
  task: Task;
  score: number;
  matchReasons: string[];
}

interface SearchSuggestion {
  text: string;
  type: 'keyword' | 'date' | 'priority' | 'project' | 'status';
}

export class TaskSearch {
  private readonly PRIORITY_KEYWORDS = {
    high: ['urgente', 'importante', 'prioridade', 'crítico', 'emergência'],
    medium: ['médio', 'normal', 'moderado'],
    low: ['baixo', 'menor', 'simples'],
  };

  private readonly STATUS_KEYWORDS = {
    completed: ['concluída', 'concluído', 'feita', 'completa', 'finalizada', 'terminada'],
    pending: ['pendente', 'aberta', 'incompleta', 'não concluída', 'a fazer', 'fazer'],
  };

  private readonly DATE_KEYWORDS = {
    today: ['hoje', 'hj'],
    tomorrow: ['amanhã', 'amanha'],
    yesterday: ['ontem'],
    week: ['semana', 'esta semana', 'próxima semana'],
    month: ['mês', 'mes', 'este mês', 'próximo mês'],
    overdue: ['atrasada', 'atrasado', 'vencida', 'vencido'],
  };

  /**
   * Main search function - orchestrates all search strategies
   */
  search(query: string, tasks: Task[], projects?: Project[]): SearchResult[] {
    if (!query || query.trim().length === 0) {
      return tasks.map(task => ({
        task,
        score: 1,
        matchReasons: ['Todas as tarefas'],
      }));
    }

    const normalizedQuery = query.toLowerCase().trim();
    const results = new Map<string, SearchResult>();

    // 1. Date-based search
    const dateResults = this.searchByDate(normalizedQuery, tasks);
    this.mergeResults(results, dateResults);

    // 2. Priority-based search
    const priorityResults = this.searchByPriority(normalizedQuery, tasks);
    this.mergeResults(results, priorityResults);

    // 3. Status-based search
    const statusResults = this.searchByStatus(normalizedQuery, tasks);
    this.mergeResults(results, statusResults);

    // 4. Project-based search
    if (projects && projects.length > 0) {
      const projectResults = this.searchByProject(normalizedQuery, tasks, projects);
      this.mergeResults(results, projectResults);
    }

    // 5. Keyword search (title, description, checklist items)
    const keywordResults = this.searchByKeyword(normalizedQuery, tasks);
    this.mergeResults(results, keywordResults);

    // 6. Semantic search for complex queries
    const semanticResults = this.semanticSearch(normalizedQuery, tasks);
    this.mergeResults(results, semanticResults);

    // Convert to array and sort by score
    const sortedResults = Array.from(results.values()).sort((a, b) => b.score - a.score);

    return sortedResults;
  }

  /**
   * Text-based keyword search with fuzzy matching
   */
  searchByKeyword(keyword: string, tasks: Task[]): SearchResult[] {
    const results: SearchResult[] = [];
    const normalizedKeyword = keyword.toLowerCase();

    for (const task of tasks) {
      const matchReasons: string[] = [];
      let score = 0;

      // Exact match in title (highest priority)
      if (task.title.toLowerCase().includes(normalizedKeyword)) {
        score += 10;
        matchReasons.push('Corresponde ao título');
      }

      // Fuzzy match in title
      const fuzzyScore = this.fuzzyMatch(normalizedKeyword, task.title.toLowerCase());
      if (fuzzyScore > 0.7) {
        score += fuzzyScore * 5;
        matchReasons.push('Semelhante ao título');
      }

      // Match in checklist items
      if (task.checklist && task.checklist.length > 0) {
        const checklistMatch = task.checklist.some(item =>
          item.content.toLowerCase().includes(normalizedKeyword)
        );
        if (checklistMatch) {
          score += 3;
          matchReasons.push('Corresponde a item da checklist');
        }
      }

      // Match in comments
      if (task.comments && task.comments.length > 0) {
        const commentMatch = task.comments.some(comment =>
          comment.content.toLowerCase().includes(normalizedKeyword)
        );
        if (commentMatch) {
          score += 2;
          matchReasons.push('Corresponde a comentário');
        }
      }

      if (score > 0) {
        results.push({ task, score, matchReasons });
      }
    }

    return results;
  }

  /**
   * Date-based search - "tarefas de amanhã", "atrasadas", etc.
   */
  searchByDate(dateQuery: string, tasks: Task[]): SearchResult[] {
    const results: SearchResult[] = [];
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    for (const task of tasks) {
      if (!task.dueDate) continue;

      const dueDate = new Date(task.dueDate);
      dueDate.setHours(0, 0, 0, 0);

      const matchReasons: string[] = [];
      let score = 0;

      // Today
      if (this.matchesKeywords(dateQuery, this.DATE_KEYWORDS.today)) {
        if (dueDate.getTime() === now.getTime()) {
          score += 8;
          matchReasons.push('Tarefa de hoje');
        }
      }

      // Tomorrow
      if (this.matchesKeywords(dateQuery, this.DATE_KEYWORDS.tomorrow)) {
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        if (dueDate.getTime() === tomorrow.getTime()) {
          score += 8;
          matchReasons.push('Tarefa de amanhã');
        }
      }

      // Yesterday
      if (this.matchesKeywords(dateQuery, this.DATE_KEYWORDS.yesterday)) {
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        if (dueDate.getTime() === yesterday.getTime()) {
          score += 8;
          matchReasons.push('Tarefa de ontem');
        }
      }

      // This week
      if (this.matchesKeywords(dateQuery, this.DATE_KEYWORDS.week)) {
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);

        if (dueDate >= weekStart && dueDate <= weekEnd) {
          score += 6;
          matchReasons.push('Tarefa desta semana');
        }
      }

      // Overdue
      if (this.matchesKeywords(dateQuery, this.DATE_KEYWORDS.overdue)) {
        if (dueDate < now && !task.completed) {
          score += 9;
          matchReasons.push('Tarefa atrasada');
        }
      }

      if (score > 0) {
        results.push({ task, score, matchReasons });
      }
    }

    return results;
  }

  /**
   * Priority-based search - "tarefas urgentes", "importantes"
   */
  searchByPriority(priority: string, tasks: Task[]): SearchResult[] {
    const results: SearchResult[] = [];

    for (const task of tasks) {
      const matchReasons: string[] = [];
      let score = 0;

      // High priority
      if (this.matchesKeywords(priority, this.PRIORITY_KEYWORDS.high)) {
        if (task.importance === 'High' || task.importance === 'Max') {
          score += 7;
          matchReasons.push('Prioridade alta');
        }
      }

      // Medium priority
      if (this.matchesKeywords(priority, this.PRIORITY_KEYWORDS.medium)) {
        if (task.importance === 'Med') {
          score += 7;
          matchReasons.push('Prioridade média');
        }
      }

      // Low priority
      if (this.matchesKeywords(priority, this.PRIORITY_KEYWORDS.low)) {
        if (task.importance === 'Low' || task.importance === 'Min') {
          score += 7;
          matchReasons.push('Prioridade baixa');
        }
      }

      // Focus of day
      if (priority.includes('foco') || priority.includes('dia')) {
        if (task.isFocusOfDay) {
          score += 10;
          matchReasons.push('Foco do dia');
        }
      }

      if (score > 0) {
        results.push({ task, score, matchReasons });
      }
    }

    return results;
  }

  /**
   * Project-based search
   */
  searchByProject(projectName: string, tasks: Task[], projects: Project[]): SearchResult[] {
    const results: SearchResult[] = [];
    const normalizedProjectName = projectName.toLowerCase();

    // Find matching projects
    const matchingProjects = projects.filter(project => {
      const name = project.name.toLowerCase();
      return (
        name.includes(normalizedProjectName) ||
        this.fuzzyMatch(normalizedProjectName, name) > 0.7
      );
    });

    if (matchingProjects.length === 0) return results;

    const projectIds = matchingProjects.map(p => p.id);

    for (const task of tasks) {
      if (task.projectId && projectIds.includes(task.projectId)) {
        const project = matchingProjects.find(p => p.id === task.projectId);
        results.push({
          task,
          score: 7,
          matchReasons: [`Projeto: ${project?.name || 'Desconhecido'}`],
        });
      }
    }

    return results;
  }

  /**
   * Status-based search - completed/pending
   */
  searchByStatus(status: string, tasks: Task[]): SearchResult[] {
    const results: SearchResult[] = [];

    for (const task of tasks) {
      const matchReasons: string[] = [];
      let score = 0;

      // Completed
      if (this.matchesKeywords(status, this.STATUS_KEYWORDS.completed)) {
        if (task.completed) {
          score += 8;
          matchReasons.push('Tarefa concluída');
        }
      }

      // Pending
      if (this.matchesKeywords(status, this.STATUS_KEYWORDS.pending)) {
        if (!task.completed) {
          score += 8;
          matchReasons.push('Tarefa pendente');
        }
      }

      if (score > 0) {
        results.push({ task, score, matchReasons });
      }
    }

    return results;
  }

  /**
   * Semantic search using AI-powered analysis
   */
  semanticSearch(query: string, tasks: Task[]): SearchResult[] {
    const results: SearchResult[] = [];
    const normalizedQuery = query.toLowerCase();

    // Intent detection patterns
    const patterns = {
      needsAttention: ['precisa atenção', 'revisar', 'verificar', 'checar'],
      longTerm: ['longo prazo', 'futuro', 'próximo mês', 'próximos meses'],
      shortTerm: ['curto prazo', 'urgente', 'rápido', 'breve'],
      withChecklist: ['com checklist', 'com itens', 'com subtarefas'],
      withComments: ['com comentários', 'comentada', 'discutida'],
    };

    for (const task of tasks) {
      const matchReasons: string[] = [];
      let score = 0;

      // Tasks needing attention (not completed, overdue or high priority)
      if (this.matchesKeywords(normalizedQuery, patterns.needsAttention)) {
        if (!task.completed) {
          const now = new Date();
          const isOverdue = task.dueDate && new Date(task.dueDate) < now;
          const isHighPriority = task.importance === 'High' || task.importance === 'Max';

          if (isOverdue || isHighPriority) {
            score += 6;
            matchReasons.push('Precisa de atenção');
          }
        }
      }

      // Long-term tasks
      if (this.matchesKeywords(normalizedQuery, patterns.longTerm)) {
        if (task.dueDate) {
          const dueDate = new Date(task.dueDate);
          const weekFromNow = new Date();
          weekFromNow.setDate(weekFromNow.getDate() + 7);

          if (dueDate > weekFromNow) {
            score += 5;
            matchReasons.push('Longo prazo');
          }
        }
      }

      // Short-term tasks
      if (this.matchesKeywords(normalizedQuery, patterns.shortTerm)) {
        if (task.dueDate) {
          const dueDate = new Date(task.dueDate);
          const threeDaysFromNow = new Date();
          threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);

          if (dueDate <= threeDaysFromNow) {
            score += 5;
            matchReasons.push('Curto prazo');
          }
        }
      }

      // Tasks with checklist
      if (this.matchesKeywords(normalizedQuery, patterns.withChecklist)) {
        if (task.checklist && task.checklist.length > 0) {
          score += 4;
          matchReasons.push(`Com checklist (${task.checklist.length} itens)`);
        }
      }

      // Tasks with comments
      if (this.matchesKeywords(normalizedQuery, patterns.withComments)) {
        if (task.comments && task.comments.length > 0) {
          score += 4;
          matchReasons.push(`Com comentários (${task.comments.length})`);
        }
      }

      if (score > 0) {
        results.push({ task, score, matchReasons });
      }
    }

    return results;
  }

  /**
   * Fuzzy string matching for handling typos
   * Returns similarity score between 0 and 1
   */
  fuzzyMatch(query: string, text: string): number {
    const q = query.toLowerCase();
    const t = text.toLowerCase();

    // Exact match
    if (q === t) return 1;

    // Contains match
    if (t.includes(q)) return 0.9;

    // Levenshtein distance-based similarity
    const distance = this.levenshteinDistance(q, t);
    const maxLength = Math.max(q.length, t.length);
    const similarity = 1 - distance / maxLength;

    return similarity;
  }

  /**
   * Generate search suggestions based on available data
   */
  getSuggestions(tasks: Task[], projects?: Project[]): SearchSuggestion[] {
    const suggestions: SearchSuggestion[] = [];

    // Date suggestions
    suggestions.push(
      { text: 'tarefas de hoje', type: 'date' },
      { text: 'tarefas de amanhã', type: 'date' },
      { text: 'tarefas atrasadas', type: 'date' },
      { text: 'tarefas desta semana', type: 'date' }
    );

    // Priority suggestions
    suggestions.push(
      { text: 'tarefas urgentes', type: 'priority' },
      { text: 'tarefas importantes', type: 'priority' },
      { text: 'foco do dia', type: 'priority' }
    );

    // Status suggestions
    suggestions.push(
      { text: 'tarefas pendentes', type: 'status' },
      { text: 'tarefas concluídas', type: 'status' }
    );

    // Project suggestions
    if (projects && projects.length > 0) {
      const topProjects = projects.slice(0, 3);
      topProjects.forEach(project => {
        suggestions.push({
          text: `projeto ${project.name.toLowerCase()}`,
          type: 'project',
        });
      });
    }

    // Semantic suggestions
    suggestions.push(
      { text: 'tarefas com checklist', type: 'keyword' },
      { text: 'tarefas com comentários', type: 'keyword' },
      { text: 'tarefas de curto prazo', type: 'keyword' }
    );

    return suggestions;
  }

  // Helper methods

  private mergeResults(
    existingResults: Map<string, SearchResult>,
    newResults: SearchResult[]
  ): void {
    for (const result of newResults) {
      const existing = existingResults.get(result.task.id);
      if (existing) {
        existing.score += result.score;
        existing.matchReasons.push(...result.matchReasons);
      } else {
        existingResults.set(result.task.id, result);
      }
    }
  }

  private matchesKeywords(query: string, keywords: string[]): boolean {
    const normalizedQuery = query.toLowerCase();
    return keywords.some(keyword => normalizedQuery.includes(keyword.toLowerCase()));
  }

  private levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = [];

    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }

    return matrix[str2.length][str1.length];
  }
}

// Export singleton instance
export const taskSearch = new TaskSearch();
