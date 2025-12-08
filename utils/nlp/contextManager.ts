/**
 * Conversation Context Manager
 * Manages conversation state, entity tracking, and reference resolution for AI assistant
 */

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  entities?: ExtractedEntity[];
}

export interface ExtractedEntity {
  type: 'task' | 'project' | 'date' | 'time' | 'person' | 'location' | 'priority' | 'status';
  value: string;
  normalized?: any;
  confidence?: number;
}

export interface ConversationContext {
  messages: Message[];
  entities: Record<string, ExtractedEntity[]>;
  lastIntent: string | null;
  currentTask: string | null;
  sessionData: Record<string, any>;
  conversationId: string;
  startedAt: number;
  lastUpdatedAt: number;
}

export interface ContextSummary {
  messageCount: number;
  duration: number;
  mainTopics: string[];
  recentEntities: Record<string, ExtractedEntity[]>;
  lastIntent: string | null;
}

export class ContextManager {
  private context: ConversationContext;
  private maxMessages: number;
  private entityRetentionTime: number;

  constructor(
    conversationId?: string,
    maxMessages: number = 20,
    entityRetentionTime: number = 30 * 60 * 1000 // 30 minutes
  ) {
    this.maxMessages = maxMessages;
    this.entityRetentionTime = entityRetentionTime;
    this.context = {
      messages: [],
      entities: {},
      lastIntent: null,
      currentTask: null,
      sessionData: {},
      conversationId: conversationId || this.generateConversationId(),
      startedAt: Date.now(),
      lastUpdatedAt: Date.now(),
    };
  }

  /**
   * Update context with new message and response
   */
  updateContext(
    userMessage: string,
    assistantResponse: string,
    entities: ExtractedEntity[] = [],
    intent?: string
  ): void {
    const timestamp = Date.now();

    // Add user message
    this.context.messages.push({
      role: 'user',
      content: userMessage,
      timestamp,
      entities,
    });

    // Add assistant response
    this.context.messages.push({
      role: 'assistant',
      content: assistantResponse,
      timestamp: timestamp + 1,
    });

    // Update entities
    this.updateEntities(entities, timestamp);

    // Update intent
    if (intent) {
      this.context.lastIntent = intent;
    }

    // Trim old messages if exceeding max
    if (this.context.messages.length > this.maxMessages) {
      this.context.messages = this.context.messages.slice(-this.maxMessages);
    }

    this.context.lastUpdatedAt = timestamp;

    // Clean up old entities
    this.cleanupOldEntities();
  }

  /**
   * Get relevant context for current message
   */
  getRelevantContext(currentMessage: string): {
    recentMessages: Message[];
    relevantEntities: Record<string, ExtractedEntity[]>;
    lastIntent: string | null;
    currentTask: string | null;
  } {
    const keywords = this.extractKeywords(currentMessage.toLowerCase());
    const recentMessages = this.context.messages.slice(-6);

    // Filter entities relevant to current message
    const relevantEntities: Record<string, ExtractedEntity[]> = {};

    for (const [entityType, entities] of Object.entries(this.context.entities)) {
      const filtered = entities.filter((entity) => {
        const entityValue = entity.value.toLowerCase();
        return keywords.some((keyword) => entityValue.includes(keyword));
      });

      if (filtered.length > 0) {
        relevantEntities[entityType] = filtered;
      }
    }

    // If no keyword matches, include most recent entities
    if (Object.keys(relevantEntities).length === 0) {
      for (const [entityType, entities] of Object.entries(this.context.entities)) {
        if (entities.length > 0) {
          relevantEntities[entityType] = entities.slice(-3);
        }
      }
    }

    return {
      recentMessages,
      relevantEntities,
      lastIntent: this.context.lastIntent,
      currentTask: this.context.currentTask,
    };
  }

  /**
   * Resolve references like "it", "that", "the same" in user message
   */
  resolveReferences(message: string, context?: ConversationContext): string {
    const ctx = context || this.context;
    let resolvedMessage = message;

    // Get last mentioned entities
    const lastTask = this.getLastEntityOfType('task');
    const lastProject = this.getLastEntityOfType('project');
    const lastDate = this.getLastEntityOfType('date');
    const lastPriority = this.getLastEntityOfType('priority');

    // Reference patterns
    const referencePatterns = [
      // Pronouns
      { pattern: /\b(it|that|this)\b/gi, entity: lastTask || lastProject },

      // Specific references
      { pattern: /\b(that task|this task|the task)\b/gi, entity: lastTask },
      { pattern: /\b(that project|this project|the project)\b/gi, entity: lastProject },
      { pattern: /\b(same time|same date|that time|that date)\b/gi, entity: lastDate },
      { pattern: /\b(same priority|that priority)\b/gi, entity: lastPriority },

      // Anaphoric references (Portuguese)
      { pattern: /\b(ela|ele|isso|isto|aquilo)\b/gi, entity: lastTask || lastProject },
      { pattern: /\b(essa tarefa|esta tarefa|a tarefa)\b/gi, entity: lastTask },
      { pattern: /\b(esse projeto|este projeto|o projeto)\b/gi, entity: lastProject },
      { pattern: /\b(mesma data|mesma hora|aquela data)\b/gi, entity: lastDate },
      { pattern: /\b(mesma prioridade|aquela prioridade)\b/gi, entity: lastPriority },
    ];

    // Resolve references
    for (const { pattern, entity } of referencePatterns) {
      if (entity && pattern.test(resolvedMessage)) {
        const replacement = `"${entity.value}"`;
        resolvedMessage = resolvedMessage.replace(pattern, replacement);
      }
    }

    // Resolve "the same" with context
    if (/\b(the same|o mesmo|a mesma)\b/gi.test(resolvedMessage)) {
      const lastUserMessage = this.getLastUserMessage();
      if (lastUserMessage && lastUserMessage.entities && lastUserMessage.entities.length > 0) {
        const lastEntity = lastUserMessage.entities[0];
        resolvedMessage = resolvedMessage.replace(
          /\b(the same|o mesmo|a mesma)\b/gi,
          `"${lastEntity.value}"`
        );
      }
    }

    return resolvedMessage;
  }

  /**
   * Clear conversation context
   */
  clearContext(): void {
    this.context.messages = [];
    this.context.entities = {};
    this.context.lastIntent = null;
    this.context.currentTask = null;
    this.context.lastUpdatedAt = Date.now();
  }

  /**
   * Summarize current context
   */
  summarizeContext(): ContextSummary {
    const duration = Date.now() - this.context.startedAt;
    const messageCount = this.context.messages.length;

    // Extract main topics from recent messages
    const mainTopics = this.extractMainTopics();

    // Get recent entities (last 5 of each type)
    const recentEntities: Record<string, ExtractedEntity[]> = {};
    for (const [entityType, entities] of Object.entries(this.context.entities)) {
      if (entities.length > 0) {
        recentEntities[entityType] = entities.slice(-5);
      }
    }

    return {
      messageCount,
      duration,
      mainTopics,
      recentEntities,
      lastIntent: this.context.lastIntent,
    };
  }

  /**
   * Get full context (for debugging or persistence)
   */
  getContext(): ConversationContext {
    return { ...this.context };
  }

  /**
   * Set session data
   */
  setSessionData(key: string, value: any): void {
    this.context.sessionData[key] = value;
  }

  /**
   * Get session data
   */
  getSessionData(key: string): any {
    return this.context.sessionData[key];
  }

  /**
   * Set current task being discussed
   */
  setCurrentTask(taskId: string | null): void {
    this.context.currentTask = taskId;
  }

  /**
   * Get current task
   */
  getCurrentTask(): string | null {
    return this.context.currentTask;
  }

  // Private helper methods

  private updateEntities(entities: ExtractedEntity[], timestamp: number): void {
    for (const entity of entities) {
      if (!this.context.entities[entity.type]) {
        this.context.entities[entity.type] = [];
      }

      // Add timestamp to entity
      const entityWithTimestamp = { ...entity, timestamp } as any;

      // Avoid duplicates
      const exists = this.context.entities[entity.type].some(
        (e) => e.value === entity.value
      );

      if (!exists) {
        this.context.entities[entity.type].push(entityWithTimestamp);
      }
    }
  }

  private cleanupOldEntities(): void {
    const now = Date.now();

    for (const entityType in this.context.entities) {
      this.context.entities[entityType] = this.context.entities[entityType].filter(
        (entity: any) => {
          if (!entity.timestamp) return true;
          return now - entity.timestamp < this.entityRetentionTime;
        }
      );
    }
  }

  private getLastEntityOfType(type: string): ExtractedEntity | null {
    const entities = this.context.entities[type];
    if (!entities || entities.length === 0) return null;
    return entities[entities.length - 1];
  }

  private getLastUserMessage(): Message | null {
    for (let i = this.context.messages.length - 1; i >= 0; i--) {
      if (this.context.messages[i].role === 'user') {
        return this.context.messages[i];
      }
    }
    return null;
  }

  private extractKeywords(text: string): string[] {
    // Remove common stop words
    const stopWords = new Set([
      'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
      'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'should',
      'could', 'can', 'may', 'might', 'must', 'shall', 'to', 'of', 'in',
      'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into', 'like',
      'o', 'a', 'os', 'as', 'um', 'uma', 'de', 'do', 'da', 'em', 'no',
      'na', 'por', 'para', 'com', 'sem', 'sob', 'sobre', 'e', 'ou',
    ]);

    return text
      .split(/\s+/)
      .filter((word) => word.length > 2 && !stopWords.has(word))
      .slice(0, 10);
  }

  private extractMainTopics(): string[] {
    const recentMessages = this.context.messages.slice(-10);
    const wordFrequency: Record<string, number> = {};

    for (const message of recentMessages) {
      const keywords = this.extractKeywords(message.content.toLowerCase());
      for (const keyword of keywords) {
        wordFrequency[keyword] = (wordFrequency[keyword] || 0) + 1;
      }
    }

    return Object.entries(wordFrequency)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([word]) => word);
  }

  private generateConversationId(): string {
    return `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Export context for persistence
   */
  exportContext(): string {
    return JSON.stringify(this.context);
  }

  /**
   * Import context from persistence
   */
  importContext(contextJson: string): void {
    try {
      const imported = JSON.parse(contextJson);
      this.context = {
        ...this.context,
        ...imported,
      };
    } catch (error) {
      console.error('Failed to import context:', error);
    }
  }
}

export default ContextManager;
