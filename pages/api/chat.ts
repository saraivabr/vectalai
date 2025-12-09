import type { NextApiRequest, NextApiResponse } from 'next';
import { getEnhancedPrompt, TASK_ASSISTANT_PROMPT } from '../../utils/ai/systemPrompts';
import { Task } from '../../utils/storage';

// API Keys (from environment variables)
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';

// API URLs
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

// Default model (use Claude Haiku as default)
const DEFAULT_MODEL = 'anthropic/claude-3.5-haiku';

// Model mapping - supports both model IDs and names for backward compatibility
const MODEL_MAP: { [key: string]: { provider: 'openai' | 'openrouter'; model: string } } = {
  // Direct OpenRouter model IDs (from utils/models.ts)
  'anthropic/claude-3.5-haiku': { provider: 'openrouter', model: 'anthropic/claude-3.5-haiku' },
  'anthropic/claude-sonnet-4-20250514': { provider: 'openrouter', model: 'anthropic/claude-sonnet-4-20250514' },
  'anthropic/claude-opus-4-20250514': { provider: 'openrouter', model: 'anthropic/claude-opus-4-20250514' },

  // Legacy mappings for backward compatibility
  'gpt-4o': { provider: 'openai', model: 'gpt-4o' },
  'gpt-4o-mini': { provider: 'openai', model: 'gpt-4o-mini' },
  'gpt-4': { provider: 'openai', model: 'gpt-4' },
  'gpt-3.5-turbo': { provider: 'openai', model: 'gpt-3.5-turbo' },
  'haiku': { provider: 'openrouter', model: 'anthropic/claude-3.5-haiku' },
  'sonnet': { provider: 'openrouter', model: 'anthropic/claude-sonnet-4-20250514' },
  'opus': { provider: 'openrouter', model: 'anthropic/claude-opus-4-20250514' },
  'deepseek/deepseek-r1-0528': { provider: 'openrouter', model: 'deepseek/deepseek-r1-0528' },
};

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

async function callOpenAI(messages: any[], model: string): Promise<string> {
  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 1000,
    }),
  });

  const data: APIResponse = await response.json();

  if (data.error) {
    throw new Error(data.error.message);
  }

  return data.choices?.[0]?.message?.content || 'Não consegui processar sua mensagem.';
}

async function callOpenRouter(messages: any[], model: string): Promise<string> {
  const response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      'HTTP-Referer': 'https://escreve.ai',
      'X-Title': 'escreve.ai',
    },
    body: JSON.stringify({
      model,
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

  const { messages, model, userContext, tasks, habits } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Invalid messages format' });
  }

  try {
    // Determine provider and model
    const modelConfig = MODEL_MAP[model] || { provider: 'openai', model: DEFAULT_MODEL };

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

    // Call appropriate API
    let responseMessage: string;
    if (modelConfig.provider === 'openai') {
      responseMessage = await callOpenAI(processedMessages, modelConfig.model);
    } else {
      responseMessage = await callOpenRouter(processedMessages, modelConfig.model);
    }

    // Parse response for actions
    let actions: any[] = [];
    let suggestions: string[] = [];

    const jsonMatch = responseMessage.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[1]);
        actions = parsed.actions || [];
        suggestions = parsed.suggestions || [];
      } catch (e) {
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
