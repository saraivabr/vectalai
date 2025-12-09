import type { NextApiRequest, NextApiResponse } from 'next';
import { getEnhancedPrompt, TASK_ASSISTANT_PROMPT } from '../../utils/ai/systemPrompts';
import { Task } from '../../utils/storage';

// API Key (from environment variables)
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';

// API URLs
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Hardcoded model - GPT-4o-mini (fast, cheap, reliable)
const MODEL = 'openai/gpt-4o-mini';

interface APIResponse {
  id?: string;
  choices?: Array<{
    message?: {
      content?: string;
      role?: string;
    };
    finish_reason?: string;
  }>;
  error?: {
    code?: number;
    message: string;
  };
}

// Use the enhanced system prompt from systemPrompts.ts
// The SYSTEM_PROMPT is now dynamically generated with context

async function callOpenRouter(messages: any[]): Promise<string> {
  const response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      'HTTP-Referer': 'https://escreve.ai',
      'X-Title': 'escreve.ai',
    },
    body: JSON.stringify({
      model: MODEL,
      messages,
    }),
  });

  const data: APIResponse = await response.json();

  if (data.error) {
    throw new Error(data.error.message);
  }

  return data.choices?.[0]?.message?.content || 'Não consegui processar sua mensagem.';
}

async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { messages, userContext, tasks, habits } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Invalid messages format' });
  }

  try {
    // Build enhanced system prompt with full context
    const systemPrompt = getEnhancedPrompt(
      userContext ? {
        name: userContext.name,
        preferences: userContext.preferences,
        timezone: userContext.timezone,
      } : undefined,
      tasks as Task[] || [],
      habits || []
    );

    // Prepare messages with enhanced system prompt
    const processedMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map((msg: { role: string; content: string }) => ({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content,
      })),
    ];

    // Call OpenRouter API
    const responseMessage = await callOpenRouter(processedMessages);

    // Parse response for actions
    let actions: any[] = [];
    let suggestions: string[] = [];

    const jsonMatch = responseMessage.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[1]);

        // Transform actions from system prompt format to ActionExecutor format
        // System prompt format: { type: "create_task", data: { title, importance, ... } }
        // ActionExecutor format: { type: "create_task", title, importance, ... }
        if (parsed.actions && Array.isArray(parsed.actions)) {
          actions = parsed.actions.map((action: any) => {
            if (action.data && typeof action.data === 'object') {
              // Flatten data into action object
              const { data, ...rest } = action;
              const flattenedAction = { ...rest, ...data };

              // Transform importance from number to string format expected by ActionExecutor
              if (flattenedAction.type === 'create_task' && typeof flattenedAction.importance === 'number') {
                const importanceMap: Record<number, string> = {
                  1: 'Low',
                  2: 'Med',
                  3: 'High',
                  4: 'Max'
                };
                flattenedAction.importance = importanceMap[flattenedAction.importance] || 'Med';
              }

              return flattenedAction;
            }
            return action;
          });
        }

        suggestions = parsed.suggestions || [];
      } catch (e) {
        console.error('Failed to parse JSON from AI response:', e);
        // JSON parse failed, ignore
      }
    }

    // Clean response (remove JSON block for display)
    let cleanResponse = responseMessage.replace(/```json\s*[\s\S]*?\s*```/g, '').trim();

    return res.status(200).json({
      response: cleanResponse,
      actions,
      suggestions,
    });

  } catch (error: any) {
    console.error('API error:', error);
    return res.status(500).json({
      error: 'Erro ao processar mensagem',
      response: 'Desculpe, ocorreu um erro. Por favor, tente novamente.',
      actions: [],
      suggestions: [],
    });
  }
}

export default handler;
