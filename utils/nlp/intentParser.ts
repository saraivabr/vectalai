/**
 * Natural Language Intent Parser for Portuguese Task Management
 * Handles intent detection, entity extraction, and date/time parsing
 */

// ============================================================================
// Types & Interfaces
// ============================================================================

export type Intent =
  | 'create_task'
  | 'update_task'
  | 'delete_task'
  | 'list_tasks'
  | 'set_reminder'
  | 'mark_complete'
  | 'set_priority'
  | 'set_due_date'
  | 'search_tasks'
  | 'get_suggestions'
  | 'unknown';

export type Priority = 'Max' | 'High' | 'Medium' | 'Low';

export interface ParsedIntent {
  intent: Intent;
  confidence: number;
  originalText: string;
}

export interface ExtractedEntities {
  taskName?: string;
  dueDate?: Date;
  priority?: Priority;
  time?: Date;
  projectName?: string;
  searchQuery?: string;
  taskId?: string;
  tags?: string[];
}

export interface ParseResult {
  intent: Intent;
  entities: ExtractedEntities;
  confidence: number;
  originalText: string;
}

// ============================================================================
// Intent Detection Patterns
// ============================================================================

const INTENT_PATTERNS: Record<Intent, RegExp[]> = {
  create_task: [
    /^(criar|adicionar|nova?|registrar|incluir)\s+(tarefa|task)/i,
    /^(preciso|tenho que|devo)\s+/i,
    /^(lembr[ae]r?\s+de|não\s+esquecer)/i,
    /^anot[ae]r?\s+/i,
  ],
  update_task: [
    /^(alterar|modificar|mudar|editar|atualizar)\s+(tarefa|task)/i,
    /^(renomear|trocar\s+nome)/i,
    /^(mover\s+para|transferir\s+para)/i,
  ],
  delete_task: [
    /^(deletar|remover|excluir|apagar)\s+(tarefa|task)/i,
    /^(cancelar|descartar)\s+(tarefa|task)/i,
  ],
  list_tasks: [
    /^(listar|mostrar|exibir|ver)\s+(tarefas?|tasks?)/i,
    /^(quais|quantas)\s+(são\s+)?(as\s+)?(tarefas?|tasks?)/i,
    /^(tarefas?|tasks?)\s+(do\s+dia|de\s+hoje|pendentes?)/i,
    /^o\s+que\s+(tenho|preciso)\s+(que\s+)?fazer/i,
  ],
  set_reminder: [
    /^(lembr[ae]r|notificar|avisar)(-me)?\s+(em|às|daqui)/i,
    /^(criar|adicionar)\s+(lembrete|notificação)/i,
    /^(me\s+)?avisa\s+/i,
  ],
  mark_complete: [
    /^(concluir|completar|finalizar|terminar)\s+(tarefa|task)/i,
    /^(marcar\s+como\s+)?(concluíd[ao]|complet[ao]|feit[ao])/i,
    /^(tarefa|task)\s+(concluíd[ao]|pront[ao]|feit[ao])/i,
    /^fiz\s+/i,
  ],
  set_priority: [
    /^(definir|marcar|colocar|alterar)\s+(prioridade|importância)/i,
    /^(tornar|deixar)\s+(urgente|importante|prioritári[ao])/i,
    /^(prioridade|importância)\s+(alta|máxima|baixa|média)/i,
  ],
  set_due_date: [
    /^(definir|marcar|agendar|colocar)\s+(prazo|data|vencimento)/i,
    /^(para|entregar|fazer)\s+(amanhã|hoje|semana)/i,
    /^(deadline|prazo)\s+/i,
  ],
  search_tasks: [
    /^(buscar|procurar|encontrar|pesquisar)\s+(tarefa|task)/i,
    /^(onde|cadê|qual)\s+(está|fica)\s+(a\s+)?(tarefa|task)/i,
    /^(mostrar|ver)\s+tarefas?\s+(com|que|sobre)/i,
  ],
  get_suggestions: [
    /^(sugerir|sugestões|recomendar|o\s+que\s+fazer)/i,
    /^(ajuda|me\s+ajude|não\s+sei)/i,
    /^(próxim[ao]|qual)\s+(tarefa|task)/i,
  ],
  unknown: [],
};

// ============================================================================
// Entity Extraction Patterns
// ============================================================================

const PRIORITY_PATTERNS: Record<Priority, RegExp[]> = {
  Max: [
    /\b(urgente|urgentíssim[ao]|crític[ao]|emergência|imediato)\b/i,
    /\b(prioridade\s+)?(máxima|altíssima)\b/i,
    /\b(muito\s+importante|super\s+importante)\b/i,
  ],
  High: [
    /\b(importante|prioritári[ao]|relevante)\b/i,
    /\b(prioridade\s+)?(alta|elevada)\b/i,
    /\b(preciso\s+fazer\s+logo)\b/i,
  ],
  Medium: [
    /\b(normal|média|moderada)\b/i,
    /\b(prioridade\s+)?(média|moderada|normal)\b/i,
  ],
  Low: [
    /\b(baixa|pouco\s+importante|secundári[ao])\b/i,
    /\b(prioridade\s+)?(baixa|reduzida|mínima)\b/i,
    /\b(quando\s+der|se\s+sobrar\s+tempo)\b/i,
  ],
};

const DATE_PATTERNS: Record<string, RegExp> = {
  today: /\b(hoje|hj)\b/i,
  tomorrow: /\b(amanhã|manhã)\b/i,
  dayAfterTomorrow: /\b(depois\s+de\s+amanhã|depoisdeamanhã)\b/i,
  thisWeek: /\b(esta\s+semana|essa\s+semana|nesta\s+semana)\b/i,
  nextWeek: /\b(próxima\s+semana|semana\s+que\s+vem)\b/i,
  thisMonth: /\b(este\s+mês|esse\s+mês|neste\s+mês)\b/i,
  nextMonth: /\b(próximo\s+mês|mês\s+que\s+vem)\b/i,
  monday: /\b(segunda(-feira)?|seg)\b/i,
  tuesday: /\b(terça(-feira)?|ter)\b/i,
  wednesday: /\b(quarta(-feira)?|qua)\b/i,
  thursday: /\b(quinta(-feira)?|qui)\b/i,
  friday: /\b(sexta(-feira)?|sex)\b/i,
  saturday: /\b(sábado|sab)\b/i,
  sunday: /\b(domingo|dom)\b/i,
};

const TIME_PATTERNS = {
  absolute: /\b(\d{1,2})[h:](\d{2})?\b/i,
  relative: /\b(daqui\s+a?|em)\s+(\d+)\s+(hora|horas|minuto|minutos|dia|dias)\b/i,
  period: /\b(manhã|tarde|noite|madrugada)\b/i,
};

// ============================================================================
// Core Functions
// ============================================================================

/**
 * Parse natural language input to detect intent
 */
export function parseIntent(text: string): ParsedIntent {
  const normalizedText = text.trim().toLowerCase();

  // Check each intent pattern
  for (const [intent, patterns] of Object.entries(INTENT_PATTERNS)) {
    if (intent === 'unknown') continue;

    for (const pattern of patterns) {
      if (pattern.test(normalizedText)) {
        const confidence = calculateConfidence(normalizedText, patterns);
        return {
          intent: intent as Intent,
          confidence,
          originalText: text,
        };
      }
    }
  }

  // Default to create_task if it looks like a task description
  if (normalizedText.length > 3 && !normalizedText.startsWith('?')) {
    return {
      intent: 'create_task',
      confidence: 0.5,
      originalText: text,
    };
  }

  return {
    intent: 'unknown',
    confidence: 0,
    originalText: text,
  };
}

/**
 * Extract entities from natural language text
 */
export function extractEntities(text: string, intent: Intent): ExtractedEntities {
  const entities: ExtractedEntities = {};

  // Extract task name
  entities.taskName = extractTaskName(text, intent);

  // Extract due date
  const dateResult = parseDate(text);
  if (dateResult) {
    entities.dueDate = dateResult;
  }

  // Extract priority
  const priority = parsePriority(text);
  if (priority) {
    entities.priority = priority;
  }

  // Extract time
  const time = parseTime(text);
  if (time) {
    entities.time = time;
  }

  // Extract project name
  entities.projectName = extractProjectName(text);

  // Extract search query for search intent
  if (intent === 'search_tasks') {
    entities.searchQuery = extractSearchQuery(text);
  }

  // Extract tags
  entities.tags = extractTags(text);

  return entities;
}

/**
 * Parse date expressions in Portuguese
 */
export function parseDate(text: string): Date | null {
  const normalizedText = text.toLowerCase();
  const now = new Date();

  // Check relative date patterns
  if (DATE_PATTERNS.today.test(normalizedText)) {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  if (DATE_PATTERNS.tomorrow.test(normalizedText)) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return new Date(tomorrow.getFullYear(), tomorrow.getMonth(), tomorrow.getDate());
  }

  if (DATE_PATTERNS.dayAfterTomorrow.test(normalizedText)) {
    const dayAfter = new Date(now);
    dayAfter.setDate(dayAfter.getDate() + 2);
    return new Date(dayAfter.getFullYear(), dayAfter.getMonth(), dayAfter.getDate());
  }

  // Check for specific weekdays
  const weekdayResult = parseWeekday(normalizedText);
  if (weekdayResult) {
    return weekdayResult;
  }

  // Check for "in X days/weeks" pattern
  const relativeDaysMatch = normalizedText.match(/\b(em|daqui\s+a?)\s+(\d+)\s+(dia|dias|semana|semanas|mês|meses)\b/i);
  if (relativeDaysMatch) {
    const amount = parseInt(relativeDaysMatch[2]);
    const unit = relativeDaysMatch[3];
    const result = new Date(now);

    if (unit.startsWith('dia')) {
      result.setDate(result.getDate() + amount);
    } else if (unit.startsWith('semana')) {
      result.setDate(result.getDate() + (amount * 7));
    } else if (unit.startsWith('mês') || unit.startsWith('mes')) {
      result.setMonth(result.getMonth() + amount);
    }

    return new Date(result.getFullYear(), result.getMonth(), result.getDate());
  }

  // Check for next week
  if (DATE_PATTERNS.nextWeek.test(normalizedText)) {
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);
    return new Date(nextWeek.getFullYear(), nextWeek.getMonth(), nextWeek.getDate());
  }

  // Check for next month
  if (DATE_PATTERNS.nextMonth.test(normalizedText)) {
    const nextMonth = new Date(now);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    nextMonth.setDate(1);
    return new Date(nextMonth.getFullYear(), nextMonth.getMonth(), nextMonth.getDate());
  }

  // Check for absolute date (DD/MM or DD/MM/YYYY)
  const absoluteDateMatch = normalizedText.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (absoluteDateMatch) {
    const day = parseInt(absoluteDateMatch[1]);
    const month = parseInt(absoluteDateMatch[2]) - 1; // 0-indexed
    let year = now.getFullYear();

    if (absoluteDateMatch[3]) {
      year = parseInt(absoluteDateMatch[3]);
      if (year < 100) {
        year += 2000;
      }
    }

    return new Date(year, month, day);
  }

  return null;
}

/**
 * Parse priority from text
 */
export function parsePriority(text: string): Priority | null {
  const normalizedText = text.toLowerCase();

  // Check each priority level
  for (const [priority, patterns] of Object.entries(PRIORITY_PATTERNS)) {
    for (const pattern of patterns) {
      if (pattern.test(normalizedText)) {
        return priority as Priority;
      }
    }
  }

  return null;
}

/**
 * Complete parsing with intent and entities
 */
export function parse(text: string): ParseResult {
  const intentResult = parseIntent(text);
  const entities = extractEntities(text, intentResult.intent);

  return {
    intent: intentResult.intent,
    entities,
    confidence: intentResult.confidence,
    originalText: text,
  };
}

// ============================================================================
// Helper Functions
// ============================================================================

function calculateConfidence(text: string, patterns: RegExp[]): number {
  let matchCount = 0;
  for (const pattern of patterns) {
    if (pattern.test(text)) {
      matchCount++;
    }
  }

  // Base confidence on number of matching patterns
  const baseConfidence = 0.7;
  const bonusConfidence = Math.min(0.3, matchCount * 0.1);

  return Math.min(1.0, baseConfidence + bonusConfidence);
}

function extractTaskName(text: string, intent: Intent): string | undefined {
  let cleanText = text.trim();

  // Remove intent keywords
  const intentKeywords = [
    /^(criar|adicionar|nova?|registrar|incluir)\s+(tarefa|task)[:\s]*/i,
    /^(preciso|tenho que|devo)\s+/i,
    /^(lembr[ae]r?\s+de|não\s+esquecer)\s+/i,
    /^anot[ae]r?\s+/i,
    /^(marcar|definir|colocar)\s+(como\s+)?/i,
  ];

  for (const pattern of intentKeywords) {
    cleanText = cleanText.replace(pattern, '');
  }

  // Remove date/time patterns
  cleanText = cleanText.replace(/\b(para|em|às|daqui\s+a?)\s+.*$/i, '');
  cleanText = cleanText.replace(/\b\d{1,2}[h:]\d{2}\b/g, '');
  cleanText = cleanText.replace(/\b(amanhã|hoje|segunda|terça|quarta|quinta|sexta|sábado|domingo)\b/gi, '');

  // Remove priority patterns
  cleanText = cleanText.replace(/\b(urgente|importante|prioritári[ao]|prioridade\s+(alta|baixa|média))\b/gi, '');

  // Remove project references
  cleanText = cleanText.replace(/\b(no\s+projeto|projeto)\s+[\w\s]+$/i, '');

  // Clean up
  cleanText = cleanText.replace(/\s+/g, ' ').trim();

  return cleanText.length > 0 ? cleanText : undefined;
}

function parseWeekday(text: string): Date | null {
  const now = new Date();
  const currentDay = now.getDay();

  const weekdayMap: Record<string, number> = {
    domingo: 0,
    segunda: 1,
    terça: 2,
    quarta: 3,
    quinta: 4,
    sexta: 5,
    sábado: 6,
  };

  for (const [name, targetDay] of Object.entries(weekdayMap)) {
    if (new RegExp(`\\b${name}`, 'i').test(text)) {
      const daysUntil = (targetDay - currentDay + 7) % 7 || 7;
      const result = new Date(now);
      result.setDate(result.getDate() + daysUntil);
      return new Date(result.getFullYear(), result.getMonth(), result.getDate());
    }
  }

  return null;
}

function parseTime(text: string): Date | null {
  const now = new Date();

  // Absolute time (14h30, 14:30)
  const absoluteMatch = text.match(TIME_PATTERNS.absolute);
  if (absoluteMatch) {
    const hour = parseInt(absoluteMatch[1]);
    const minute = absoluteMatch[2] ? parseInt(absoluteMatch[2]) : 0;
    const result = new Date(now);
    result.setHours(hour, minute, 0, 0);
    return result;
  }

  // Relative time (daqui 2 horas)
  const relativeMatch = text.match(TIME_PATTERNS.relative);
  if (relativeMatch) {
    const amount = parseInt(relativeMatch[2]);
    const unit = relativeMatch[3];
    const result = new Date(now);

    if (unit.startsWith('hora')) {
      result.setHours(result.getHours() + amount);
    } else if (unit.startsWith('minuto')) {
      result.setMinutes(result.getMinutes() + amount);
    } else if (unit.startsWith('dia')) {
      result.setDate(result.getDate() + amount);
    }

    return result;
  }

  // Period of day
  const periodMatch = text.match(TIME_PATTERNS.period);
  if (periodMatch) {
    const period = periodMatch[1].toLowerCase();
    const result = new Date(now);

    switch (period) {
      case 'manhã':
        result.setHours(9, 0, 0, 0);
        break;
      case 'tarde':
        result.setHours(14, 0, 0, 0);
        break;
      case 'noite':
        result.setHours(19, 0, 0, 0);
        break;
      case 'madrugada':
        result.setHours(2, 0, 0, 0);
        break;
    }

    return result;
  }

  return null;
}

function extractProjectName(text: string): string | undefined {
  const projectMatch = text.match(/\b(no\s+projeto|projeto)\s+([\w\s]+?)(?:\s+|$)/i);
  if (projectMatch) {
    return projectMatch[2].trim();
  }
  return undefined;
}

function extractSearchQuery(text: string): string | undefined {
  let cleanText = text.trim();

  // Remove search intent keywords
  cleanText = cleanText.replace(/^(buscar|procurar|encontrar|pesquisar)\s+(tarefa|task)[:\s]*/i, '');
  cleanText = cleanText.replace(/^(mostrar|ver)\s+tarefas?\s+(com|que|sobre)[:\s]*/i, '');

  cleanText = cleanText.trim();
  return cleanText.length > 0 ? cleanText : undefined;
}

function extractTags(text: string): string[] {
  const tags: string[] = [];
  const hashtagMatches = text.match(/#[\wÀ-ÿ]+/g);

  if (hashtagMatches) {
    tags.push(...hashtagMatches.map(tag => tag.slice(1)));
  }

  return tags;
}
