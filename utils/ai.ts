import {
  resilientFetch,
  getCircuitBreakerStatus,
  getRateLimiterStatus,
  resetCircuitBreaker,
  resetRateLimiter,
} from './ai/apiResilience';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

// Re-exportar funções de monitoramento e controle
export {
  getCircuitBreakerStatus,
  getRateLimiterStatus,
  resetCircuitBreaker,
  resetRateLimiter,
};

export const sendChatMessage = async (
  message: string,
  mode: 'chat' | 'agent',
  userData?: {
    tasks?: any[];
    projects?: any[];
    notes?: any[];
    ideas?: any[];
    userContext?: any;
  },
  modelId?: string,
  timeout?: number // Timeout configurável em ms (padrão: 30000)
): Promise<string> => {
  try {
    const requestBody: any = {
      messages: [{
        role: 'user',
        content: message
      }],
      mode: mode,
      ...(modelId && { model: modelId })
    };

    if (mode === 'chat' && userData) {
      let contextString = '';

      // Add user context first (personal preferences and working style)
      if (userData.userContext) {
        contextString += '\n\nUser Profile:';
        if (userData.userContext.name) {
          contextString += `\n- Name: ${userData.userContext.name}`;
        }
        if (userData.userContext.workingHours) {
          contextString += `\n- Working Hours: ${userData.userContext.workingHours}`;
        }
        if (userData.userContext.timezone) {
          contextString += `\n- Timezone: ${userData.userContext.timezone}`;
        }
        if (userData.userContext.preferences) {
          if (userData.userContext.preferences.workStyle) {
            contextString += `\n- Work Style: ${userData.userContext.preferences.workStyle}`;
          }
          if (userData.userContext.preferences.priorities) {
            contextString += `\n- Priorities: ${userData.userContext.preferences.priorities}`;
          }
          if (userData.userContext.preferences.communicationStyle) {
            contextString += `\n- Communication Style: ${userData.userContext.preferences.communicationStyle}`;
          }
        }
      }

      if (userData.tasks && userData.tasks.length > 0) {
        contextString += `\n\nUser's current tasks: ${JSON.stringify(userData.tasks)}`;
      }
      if (userData.projects && userData.projects.length > 0) {
        contextString += `\n\nUser's current projects: ${JSON.stringify(userData.projects)}`;
      }
      if (userData.notes && userData.notes.length > 0) {
        contextString += `\n\nUser's current notes: ${JSON.stringify(userData.notes)}`;
      }
      if (userData.ideas && userData.ideas.length > 0) {
        contextString += `\n\nUser's current ideas: ${JSON.stringify(userData.ideas)}`;
      }

      if (contextString) {
        requestBody.messages[0].content = `User's context:\n${contextString}\n\nUser's query: ${message}`;
      }
    }

    // Usar resilientFetch com retry, timeout, rate limiting e circuit breaker
    const response = await resilientFetch(
      '/api/chat',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      },
      timeout // Timeout customizável
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error || `Failed to get response from chat API (${response.status})`
      );
    }

    const data = await response.json();
    return data.response;
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
};

export const sendAgentMessage = async (
  message: string,
  context: string,
  mode: 'chat' | 'agent',
  modelId?: string,
  timeout?: number // Timeout configurável em ms (padrão: 30000)
): Promise<string> => {
  try {
    // Usar resilientFetch com retry, timeout, rate limiting e circuit breaker
    const response = await resilientFetch(
      '/api/chat',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [{
            role: 'user',
            content: `Context: ${context}\n\nUser: ${message}`
          }],
          mode: mode,
          ...(modelId && { model: modelId })
        }),
      },
      timeout // Timeout customizável
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error || `Failed to get response from chat API (${response.status})`
      );
    }

    const data = await response.json();
    return data.response;
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
}; 